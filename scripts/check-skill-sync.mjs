#!/usr/bin/env node
// Pre-commit gate: keep every opted-in UI component 1:1 with its usage skill's version, and require
// a Storybook changelog entry (plus a version bump when the component's code changes).
//
// A component opts in by carrying `@componentVersion vX.Y.Z` and `@skill <name>` in its file header.
// Components without those tags are skipped, so the convention can roll out one component at a time.
//
// For each opted-in component in the commit:
//   - the paired skill `libs/ui/skills/<name>/SKILL.md` must declare `metadata.component_version: X.Y.Z`
//   - the component `@componentVersion` must equal that `component_version`      (the 1:1 tie)
//   - the changelog story must contain a `### <Component> vX.Y.Z` entry for that version
//   - if the component's code changed vs the merge-base but the version did not, fail
//     (both sides go through the repo oxfmt config first, so formatting-only changes don't count)
//
// Reads staged content from the git index, so it validates exactly what is being committed.

import { execFileSync } from "node:child_process"
import { existsSync, readdirSync } from "node:fs"
import { posix } from "node:path"

import { format } from "oxfmt"

import {
  AUTHORED_SKILLS,
  toPortableSkill,
} from "../libs/ui/agent-plugin/scripts/lib/skill-frontmatter.mjs"

const SKILLS_DIR = "libs/ui/skills"
// The plugin bundle is generated from SKILLS_DIR by sync-skills.mjs. It is committed, so a stale
// copy would ship wrong version metadata to plugin consumers — check it too.
const PLUGIN_SKILLS_DIR = "libs/ui/agent-plugin/skills"
const SYNC_CMD = "node libs/ui/agent-plugin/scripts/sync-skills.mjs"
const COMPONENT_DIRS = ["atoms", "molecules", "organisms", "templates"].map(
  (d) => `libs/ui/src/${d}`
)
const CHANGELOG = "libs/ui/stories/changelog/changelog.stories.tsx"
const COMPONENT_RE =
  /^libs\/ui\/src\/(atoms|molecules|organisms|templates)\/[^/]+\.tsx$/
const VERSION_RE = /@componentVersion\s+v?(\d+\.\d+\.\d+)/
const SKILL_TAG_RE = /@skill\s+([a-z0-9-]+)/
const COMPONENT_TAG_RE = /@component\s+([A-Za-z0-9]+)/
// `component_version` lives under `metadata:` (indented); a legacy top-level key still matches.
const SKILL_VERSION_RE =
  /^\s*component_version:\s*["']?v?(\d+\.\d+\.\d+)["']?\s*$/m
const META_TAG_RE = /@componentVersion|@skill\b|@component\b/

const git = (args) => {
  try {
    return execFileSync("git", args, {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim()
  } catch {
    return ""
  }
}

// Staged content of a path, read STRICTLY from the index — this gate asserts the state of the
// commit being made, so an unstaged working-tree edit (file modified but not `git add`ed, or
// deleted from the index) must read as absent rather than silently validating content that will
// not be committed. `git show :<path>` returns "" for a path missing from the index.
const readStaged = (path) => git(["show", `:${path}`])

// `git()` trims output, so compare trimmed generated content too.
const portable = (src) => {
  try {
    return toPortableSkill(`${src}\n`).trim()
  } catch {
    return null
  }
}

const baselineRef = () => {
  const candidates = ["origin/master", "master", "origin/main", "main"]
  // Also honour the remote's actual default branch, so a repo whose default is neither master nor
  // main doesn't silently skip the bump check below (baselineRef() returning "" disables it).
  const remoteHead = git([
    "symbolic-ref",
    "--short",
    "refs/remotes/origin/HEAD",
  ])
  if (remoteHead) {
    candidates.push(remoteHead)
  }
  for (const base of candidates) {
    const mb = git(["merge-base", "HEAD", base])
    if (mb) {
      return mb
    }
  }
  return ""
}

const pascalFromFile = (file) =>
  posix
    .basename(file, ".tsx")
    .split("-")
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join("")

// Drop the metadata tag lines so a pure version/skill bump is not itself seen as a code change.
const stripMeta = (src) =>
  src
    .split("\n")
    .filter((l) => !META_TAG_RE.test(l))
    .join("\n")

// Include deletions (D): removing a component's SKILL.md, its generated bundle copy, or the
// changelog must still pull the component into the check set so the missing-artifact checks fire —
// otherwise the commit passes while the component points at a now-missing sync artifact.
// A formatter swap or upgrade rewrites whitespace, import order and class order without changing
// behaviour. Normalize both sides through the repo's oxfmt config so only real edits need a bump.
let formatOptions
const normalizeFormat = async (file, src) => {
  if (!formatOptions) {
    const { default: config } = await import("../oxfmt.config.mts")
    const { ignorePatterns: _ignored, ...options } = config
    formatOptions = options
  }
  const { code, errors } = await format(file, src, formatOptions)
  return errors.length > 0 ? src : code
}

const staged = git(["diff", "--cached", "--name-only", "--diff-filter=ACMRD"])
  .split("\n")
  .filter(Boolean)
const stagedSet = new Set(staged)

// Code Connect templates are *.figma.ts, which COMPONENT_RE already rejects.
const isComponentPath = (f) => COMPONENT_RE.test(f)

// Every opted-in component in the tree, so a commit that touches only a skill or the changelog
// still resolves back to the components it affects instead of silently passing.
const optedInComponents = () => {
  const out = []
  for (const dir of COMPONENT_DIRS) {
    let entries = []
    try {
      entries = readdirSync(dir)
    } catch {
      continue
    }
    for (const entry of entries) {
      if (!entry.endsWith(".tsx")) {
        continue
      }
      const file = `${dir}/${entry}`
      const src = readStaged(file)
      if (VERSION_RE.test(src) && SKILL_TAG_RE.test(src)) {
        out.push(file)
      }
    }
  }
  return out
}

// Staged components, plus any opted-in component whose skill (source or bundle) is staged, plus
// every opted-in component when the changelog itself changed.
const toCheck = new Set(staged.filter(isComponentPath))
const changelogStaged = stagedSet.has(CHANGELOG)
for (const file of optedInComponents()) {
  const skillName = readStaged(file).match(SKILL_TAG_RE)?.[1]
  if (!skillName) {
    continue
  }
  const skillTouched =
    stagedSet.has(posix.join(SKILLS_DIR, skillName, "SKILL.md")) ||
    stagedSet.has(posix.join(PLUGIN_SKILLS_DIR, skillName, "SKILL.md"))
  if (skillTouched || changelogStaged) {
    toCheck.add(file)
  }
}

const errors = []
const base = baselineRef()

for (const file of toCheck) {
  const src = readStaged(file)
  const vMatch = src.match(VERSION_RE)
  const sMatch = src.match(SKILL_TAG_RE)

  if (!(vMatch || sMatch)) {
    continue // not opted in yet — skip
  }

  const label = file.replace(/^libs\/ui\/src\//, "")
  if (!(vMatch && sMatch)) {
    errors.push(
      `${label}: has one of @componentVersion/@skill but not both — add both to opt in.`
    )
    continue
  }

  const version = vMatch[1]
  const skillName = sMatch[1]
  const skillPath = posix.join(SKILLS_DIR, skillName, "SKILL.md")

  if (!existsSync(skillPath)) {
    errors.push(`${label}: @skill ${skillName} → ${skillPath} does not exist.`)
    continue
  }

  const skillVMatch = readStaged(skillPath).match(SKILL_VERSION_RE)
  if (!skillVMatch) {
    errors.push(
      `${skillPath}: missing \`metadata.component_version\` (must equal ${label} @componentVersion v${version}).`
    )
  } else if (skillVMatch[1] !== version) {
    errors.push(
      `${label}: component v${version} ≠ ${skillName} component_version v${skillVMatch[1]} — must match 1:1.`
    )
  }

  // The committed plugin bundle is generated from the source skill by sync-skills.mjs, which
  // rewrites only the frontmatter into the portable Agent Skills form (toPortableSkill). Comparing
  // only `component_version` would let changed source guidance ship with a stale bundle that
  // happens to carry the same version — check the whole generated file, which subsumes it.
  const bundledPath = posix.join(PLUGIN_SKILLS_DIR, skillName, "SKILL.md")
  if (!existsSync(bundledPath)) {
    errors.push(
      `${bundledPath} missing — run \`${SYNC_CMD}\` to bundle ${skillName}.`
    )
  } else if (readStaged(bundledPath) !== portable(readStaged(skillPath))) {
    errors.push(
      `${bundledPath}: out of sync with ${skillPath} (content differs) — run \`${SYNC_CMD}\`.`
    )
  }

  const componentName = src.match(COMPONENT_TAG_RE)?.[1] || pascalFromFile(file)
  const changelog = readStaged(CHANGELOG)
  const entryRe = new RegExp(
    `^###\\s+${componentName}\\s+v${version.replaceAll(".", "\\.")}\\s*$`,
    "im"
  )
  if (!changelog) {
    errors.push(
      `${CHANGELOG} not found — add a \`### ${componentName} v${version}\` entry.`
    )
  } else if (!entryRe.test(changelog)) {
    errors.push(
      `${CHANGELOG}: missing \`### ${componentName} v${version}\` — document this version's change.`
    )
  }

  // Bump check: code changed vs the baseline but the version is unchanged.
  if (base) {
    const baseSrc = git(["show", `${base}:${file}`])
    const baseV = baseSrc.match(VERSION_RE)?.[1]
    if (
      baseSrc &&
      baseV &&
      baseV === version &&
      stripMeta(baseSrc) !== stripMeta(src) &&
      stripMeta(await normalizeFormat(file, baseSrc)) !==
        stripMeta(await normalizeFormat(file, src))
    ) {
      errors.push(
        `${label}: code changed but @componentVersion is still v${version} — bump it (and its skill + changelog).`
      )
    }
  }
}

// Every skill — paired with a component or not (ux-guidelines, component-usage-ux, …) — must ship
// an up-to-date bundle copy. Compare the staged source tree of each touched skill with its staged
// bundle: same file list, SKILL.md through toPortableSkill, every other file verbatim.
const SKILL_PATH_RE = new RegExp(
  `^(?:${SKILLS_DIR}|${PLUGIN_SKILLS_DIR})/([a-z0-9-]+)/`
)
const indexFiles = (dir) =>
  git(["ls-files", "--cached", "--", dir])
    .split("\n")
    .filter(Boolean)
    .map((f) => f.slice(dir.length + 1))
    .sort()
const touchedSkills = new Set(
  staged
    .map((f) => f.match(SKILL_PATH_RE)?.[1])
    .filter((name) => name && name !== "_artifacts")
)
for (const name of touchedSkills) {
  const sourceDir = posix.join(SKILLS_DIR, name)
  const bundleDir = posix.join(PLUGIN_SKILLS_DIR, name)
  const sourceFiles = indexFiles(sourceDir)
  if (sourceFiles.length === 0) {
    // Plugin-authored workflow skills live only in the bundle; a removed source skill must take
    // its bundle copy with it.
    if (!AUTHORED_SKILLS.has(name) && indexFiles(bundleDir).length > 0) {
      errors.push(
        `${bundleDir}: source skill was removed — run \`${SYNC_CMD}\` to drop the bundle copy.`
      )
    }
    continue
  }
  const bundleFiles = indexFiles(bundleDir)
  const inSync =
    sourceFiles.join("\n") === bundleFiles.join("\n") &&
    sourceFiles.every((file) => {
      const source = readStaged(posix.join(sourceDir, file))
      const expected = file === "SKILL.md" ? portable(source) : source
      return readStaged(posix.join(bundleDir, file)) === expected
    })
  if (!inSync) {
    const message = `${bundleDir}: out of sync with ${sourceDir} — run \`${SYNC_CMD}\`.`
    if (!errors.some((e) => e.startsWith(`${bundleDir}/SKILL.md`))) {
      errors.push(message)
    }
  }
}

if (errors.length) {
  process.stderr.write("\n✖ skill-sync: component ↔ skill version mismatch\n\n")
  for (const e of errors) {
    process.stderr.write(`  • ${e}\n`)
  }
  process.stderr.write(
    "\nUpdate the component, its libs/ui/skills/<name>/SKILL.md, and the changelog story together, then re-stage.\n\n"
  )
  process.exit(1)
}

process.exit(0)
