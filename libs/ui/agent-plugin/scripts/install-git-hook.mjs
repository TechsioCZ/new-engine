#!/usr/bin/env node
import { execFileSync } from "node:child_process"
/**
 * SessionStart hook: install the plugin's `pre-push` git hook into the repo.
 *
 * The git hook is the real gate — git hands it the exact refs and SHAs being pushed, so unlike
 * an agent-side command-string parser it cannot be fooled by aliases, refspec forms, or config.
 *
 * ONLY in the ui-kit source repo. The plugin is installed globally, so sessions start in
 * arbitrary consumer repos; the gate only guards paths under `libs/ui/` (excluding the plugin
 * itself), so a repo without those sources gets nothing installed — and anything a previous
 * version of this installer left there is removed, restoring what it had moved aside.
 *
 * Collisions with existing hooks are RESOLVED, never won by force:
 *
 * - An untracked foreign `pre-push` (hand-written, `.git/hooks`) is moved aside to a
 *   `pre-push.pre-ui-kit[.N]` slot; the gate runs every moved-aside hook first, oldest first,
 *   and honours their exit codes.
 * - A hook TRACKED in the repo (a committed `.husky/pre-push`, lefthook output, a default
 *   hooks dir some other tool committed) is never renamed or overwritten — that would dirty
 *   the worktree. Instead `core.hooksPath` (repo-local config, untracked) is pointed at a
 *   shim directory inside `.git/` that forwards EVERY hook type to the original hooks dir
 *   and only adds the gate to `pre-push`, after the original hook has run and passed.
 */
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { dirname, isAbsolute, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import { isUiKitSourceRepo } from "./lib/is-ui-kit-source-repo.mjs"

const MARKER = "git pre-push hook — the REAL ui-kit quality gate"
const source = join(
  dirname(fileURLToPath(import.meta.url)),
  "git-hooks",
  "pre-push"
)

const git = (...args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim()
const note = (msg) => process.stderr.write(`ui-kit: ${msg}\n`)

/**
 * The session's project directory. Every harness passes it as `cwd` in the hook payload on
 * stdin; the process cwd is not reliable — GitHub Copilot runs plugin hooks from the plugin
 * root, so `git rev-parse` there would look at the plugin, not the user's repo.
 */
function sessionCwd() {
  if (process.stdin.isTTY) {
    return process.cwd() // run by hand, no payload
  }
  try {
    const payload = JSON.parse(readFileSync(0, "utf8") || "{}")
    if (typeof payload?.cwd === "string" && payload.cwd) {
      return payload.cwd
    }
  } catch {
    // no JSON payload — fall back to the process cwd
  }
  return process.cwd()
}

try {
  process.chdir(sessionCwd())
} catch {
  process.exit(0) // the session directory no longer exists — nothing to install
}

let gitDir
let topLevel
try {
  gitDir = git("rev-parse", "--absolute-git-dir")
  topLevel = git("rev-parse", "--show-toplevel")
} catch {
  process.exit(0) // not a git repo (or bare) — nothing to install
}

const shimDir = join(gitDir, "ui-kit-hooks")

// Respect a configured hooksPath (husky, lefthook, …) so we install where git actually looks.
// Git resolves a relative core.hooksPath against the worktree root, not our cwd — do the same.
let configuredHooksPath = ""
try {
  configuredHooksPath = git("config", "--get", "core.hooksPath")
} catch {
  // unset → default
}

let hooksDir = join(gitDir, "hooks")
if (configuredHooksPath) {
  hooksDir = isAbsolute(configuredHooksPath)
    ? configuredHooksPath
    : join(topLevel, configuredHooksPath)
}

const target = join(hooksDir, "pre-push")
const chainedBase = `${target}.pre-ui-kit`

/**
 * A hook tracked in the repo (a committed .husky/pre-push, lefthook output, …) belongs to the
 * repo's own tooling. Renaming it would dirty the worktree and hand the agent our copy to
 * commit by accident. `.git/hooks` is outside the worktree, so plain hooks are never tracked.
 */
function isTrackedInRepo(file) {
  // `git ls-files` matches pathspecs against the index; give it a worktree-relative path. An
  // absolute path is not portably accepted across git versions, so a committed hook could be
  // misread as untracked and then renamed — dirtying a tracked hooks dir instead of shimming it.
  // (A path outside the worktree resolves to `../…`, which ls-files rejects → correctly untracked.)
  const rel = relative(topLevel, file)
  try {
    execFileSync(
      "git",
      ["-C", topLevel, "ls-files", "--error-unmatch", "--", rel],
      {
        stdio: ["ignore", "ignore", "ignore"],
      }
    )
    return true
  } catch {
    return false
  }
}

/** Hooks moved aside by this installer over time, oldest first, plus the next free slot. */
function backupSlots() {
  const existing = []
  if (existsSync(chainedBase)) {
    existing.push(chainedBase)
  }
  let n = 1
  for (; existsSync(`${chainedBase}.${n}`); n++) {
    existing.push(`${chainedBase}.${n}`)
  }
  return {
    existing,
    next: existing.length ? `${chainedBase}.${n}` : chainedBase,
  }
}

/** Every hook name current git dispatches, so the shim forwards all of them. */
const GIT_HOOK_NAMES = [
  "applypatch-msg",
  "pre-applypatch",
  "post-applypatch",
  "pre-commit",
  "pre-merge-commit",
  "prepare-commit-msg",
  "commit-msg",
  "post-commit",
  "pre-rebase",
  "post-checkout",
  "post-merge",
  "pre-push",
  "pre-receive",
  "update",
  "proc-receive",
  "post-receive",
  "post-update",
  "reference-transaction",
  "push-to-checkout",
  "pre-auto-gc",
  "post-rewrite",
  "sendemail-validate",
  "fsmonitor-watchman",
  "p4-changelist",
  "p4-prepare-changelist",
  "p4-post-changelist",
  "p4-pre-submit",
  "post-index-change",
]

const FORWARDER = `#!/bin/sh
# ui-kit hooks shim — forwards to the same-named hook in the repo's original hooks directory.
dir=$(dirname "$0")
orig=$(cat "$dir/original-hooks-path" 2>/dev/null) || exit 0
case "$orig" in
  "") exit 0 ;;
  /*) ;;
  *) orig="$(git rev-parse --show-toplevel)/$orig" ;;
esac
hook="$orig/$(basename "$0")"
[ -x "$hook" ] && exec "$hook" "$@"
exit 0
`

/**
 * Resolve a collision with a TRACKED hooks dir without touching any tracked file: point
 * core.hooksPath (repo-local config — never part of the worktree) at a shim inside .git/ that
 * forwards every hook type to the original dir. The gate's pre-push reads
 * `original-hooks-path` and runs the original pre-push first, honouring its exit code.
 */
function installRedirect() {
  try {
    mkdirSync(shimDir, { recursive: true })
    writeFileSync(
      join(shimDir, "original-hooks-path"),
      `${configuredHooksPath}\n`
    )
    for (const name of GIT_HOOK_NAMES) {
      if (name === "pre-push") {
        continue
      }
      const file = join(shimDir, name)
      writeFileSync(file, FORWARDER)
      chmodSync(file, 0o755)
    }
    copyFileSync(source, join(shimDir, "pre-push"))
    chmodSync(join(shimDir, "pre-push"), 0o755)
    git("config", "core.hooksPath", shimDir)
    note(
      `"${target}" is tracked in the repo — left untouched. core.hooksPath now points at ` +
        `"${shimDir}", which forwards every hook to "${configuredHooksPath}" (originals run ` +
        "first) and adds the pre-push gate."
    )
  } catch (err) {
    note(
      `could not set up the hooks shim (${err.message}) — gate NOT installed.`
    )
  }
  process.exit(0)
}

/** Undo installRedirect: restore the original core.hooksPath and drop the shim. */
function removeRedirect() {
  let original = ""
  try {
    original = readFileSync(join(shimDir, "original-hooks-path"), "utf8").trim()
  } catch {
    // shim without the marker file — just unset
  }
  try {
    if (original) {
      git("config", "core.hooksPath", original)
    } else {
      execFileSync("git", ["config", "--unset", "core.hooksPath"], {
        stdio: "ignore",
      })
    }
  } catch (err) {
    // If the restore fails we must NOT delete the shim: core.hooksPath may still point at it, and
    // removing it would silently stop EVERY hook type (including the repo's own tracked hooks the
    // shim forwards to) from firing — the exact outcome the shim exists to prevent. Leave it all in
    // place; the next session start retries.
    note(
      `could not restore core.hooksPath (${err.message}) — leaving the shim in place.`
    )
    return
  }
  try {
    rmSync(shimDir, { recursive: true, force: true })
  } catch {
    // best effort — core.hooksPath is already restored, so a leftover shim dir is harmless
  }
  note(
    "removed the ui-kit hooks shim from this non-ui-kit repo; core.hooksPath restored to " +
      `"${original || "(unset)"}".`
  )
}

if (!isUiKitSourceRepo(topLevel)) {
  // Consumer repo — the gate has nothing to guard here. Also undo what an earlier version of
  // this installer may have done: remove our hook/shim and put any moved-aside original back.
  if (existsSync(shimDir) && resolve(hooksDir) === resolve(shimDir)) {
    removeRedirect()
    process.exit(0)
  }
  if (existsSync(target) && readFileSync(target, "utf8").includes(MARKER)) {
    const { existing } = backupSlots()
    try {
      if (existing.length) {
        const newest = existing.at(-1)
        renameSync(newest, target)
        note(
          `removed the ui-kit pre-push hook from this non-ui-kit repo and restored "${newest}".`
        )
      } else {
        rmSync(target)
        note("removed the ui-kit pre-push hook from this non-ui-kit repo.")
      }
    } catch (err) {
      note(`could not remove stale pre-push hook: ${err.message}`)
    }
  }
  process.exit(0)
}

if (existsSync(target)) {
  const current = readFileSync(target, "utf8")

  if (current.includes(MARKER)) {
    // Ours already — refresh it if the plugin shipped a newer version.
    if (current === readFileSync(source, "utf8")) {
      process.exit(0)
    }
  } else if (isTrackedInRepo(target)) {
    installRedirect() // never returns
  } else {
    // An untracked foreign hook (hand-written, husky's untracked output, …). Do NOT skip
    // installation — that would leave the gate unenforced in exactly the repos that already
    // care about hooks. Move it to the next free backup slot; the gate runs every moved-aside
    // hook first, oldest first, and honours their exit codes.
    const { next } = backupSlots()
    try {
      renameSync(target, next)
      chmodSync(next, 0o755)
      note(
        `existing pre-push hook preserved as "${next}" and chained — it runs first.`
      )
    } catch (err) {
      note(
        `could not preserve the existing pre-push hook (${err.message}) — leaving it ` +
          "untouched, gate NOT installed."
      )
      process.exit(0) // never destroy a hook we cannot back up
    }
  }
}

try {
  mkdirSync(hooksDir, { recursive: true })
  copyFileSync(source, target)
  chmodSync(target, 0o755)
} catch (err) {
  note(`could not install pre-push hook: ${err.message}`)
}

process.exit(0)
