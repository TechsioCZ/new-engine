import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, it } from "node:test"

import { visualStories } from "../test/visual-completion.mjs"
import { buildStoryClosures } from "./visual-affected-stories.mjs"
import {
  ensureStorybookBuild,
  inputsHash,
  isBuildInput,
  storybookInputEntries,
} from "./visual-storybook-build.mjs"

const REAL_REPO = path.resolve(import.meta.dirname, "../../..")
const REAL_UI = path.join(REAL_REPO, "libs/ui")
const REAL_INDEX = path.join(REAL_UI, "storybook-static/index.json")
const REAL_SKIP = fs.existsSync(REAL_INDEX)
  ? false
  : "Storybook index.json not built"
const HEX16 = /^[0-9a-f]{16}$/
const ENTRY_ID = /^([0-9a-f]{40}|wt:[0-9a-f]{64}|deleted)$/
const BUILD_NOT_FOUND = /Storybook build not found/

/** @param {string} file */
function isFile(file) {
  return fs.existsSync(file) && fs.statSync(file).isFile()
}

/**
 * @param {Record<string, string>} files relative to a fresh temporary directory
 * @param {(dir: string) => void} body
 */
function withStorybookDir(files, body) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "visual-storybook-"))
  try {
    for (const [name, text] of Object.entries(files)) {
      fs.writeFileSync(path.join(dir, name), text)
    }
    body(dir)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

describe("inputsHash", () => {
  it("is 16 hex characters and does not depend on entry order", () => {
    const a = { path: "libs/ui/a.tsx", id: "1" }
    const b = { path: "libs/ui/b.tsx", id: "2" }
    const hash = inputsHash([a, b])
    assert.match(hash, HEX16)
    assert.equal(inputsHash([b, a]), hash)
  })

  it("changes with any path or id", () => {
    const hash = inputsHash([{ path: "libs/ui/a.tsx", id: "1" }])
    assert.notEqual(inputsHash([{ path: "libs/ui/a.tsx", id: "2" }]), hash)
    assert.notEqual(inputsHash([{ path: "libs/ui/b.tsx", id: "1" }]), hash)
  })

  it("frames path and id so that shifting the boundary changes the hash", () => {
    assert.notEqual(
      inputsHash([{ path: "a", id: "bc" }]),
      inputsHash([{ path: "ab", id: "c" }])
    )
  })
})

describe("isBuildInput", () => {
  it("keeps sources, config, tooling and root dependency files", () => {
    for (const file of [
      "libs/ui/src/atoms/button.tsx",
      "libs/ui/.storybook/preview.ts",
      "libs/ui/stories/atoms/button.stories.tsx",
      "libs/ui/skills/x/references/ux.md",
      "libs/ui/scripts/visual-storybook-build.mjs",
      ".github/workflows/ui-quality.yml",
      ".gitattributes",
      "pnpm-lock.yaml",
      "patches/x.patch",
    ]) {
      assert.equal(isBuildInput(file), true, file)
    }
  })

  it("keeps test helpers the bundler config imports and files Tailwind scans", () => {
    for (const file of [
      "libs/ui/test/visual-rsc-boundaries.mjs",
      "libs/ui/test/visual.spec.ts",
      "libs/ui/tests/anything.ts",
      "libs/ui/agent-plugin/plugin.json",
      "libs/ui/src/atoms/README.md",
    ]) {
      assert.equal(isBuildInput(file), true, file)
    }
  })

  it("drops only the committed baseline screenshots", () => {
    assert.equal(
      isBuildInput(
        "libs/ui/test/visual.spec.ts-snapshots/atoms-badge--playground-n1-mobile-light-linux.png"
      ),
      false
    )
  })
})

describe("storybookInputEntries (real tree)", () => {
  it("lists tracked build inputs only, without the baseline screenshots", () => {
    const entries = storybookInputEntries(REAL_REPO)
    const paths = entries.map((entry) => entry.path)
    assert.ok(paths.includes("libs/ui/package.json"))
    assert.ok(paths.includes("pnpm-lock.yaml"))
    assert.deepEqual(
      paths.filter((file) => !isBuildInput(file)),
      []
    )
    for (const entry of entries) {
      assert.match(entry.id, ENTRY_ID)
    }
  })
})

describe("ensureStorybookBuild without building", () => {
  it("uses an external build as it is", () => {
    withStorybookDir({ "iframe.html": "" }, (storybookDir) => {
      assert.equal(
        ensureStorybookBuild({
          uiRoot: REAL_UI,
          repoRoot: REAL_REPO,
          storybookDir,
          externalBuild: true,
          rebuild: undefined,
        }),
        "external"
      )
    })
  })

  it("keeps an existing build when PLAYWRIGHT_STORYBOOK_REBUILD is 0", () => {
    withStorybookDir({ "iframe.html": "" }, (storybookDir) => {
      assert.equal(
        ensureStorybookBuild({
          uiRoot: REAL_UI,
          repoRoot: REAL_REPO,
          storybookDir,
          externalBuild: false,
          rebuild: "0",
        }),
        "kept"
      )
    })
  })

  it("requires iframe.html after every action", () => {
    withStorybookDir({}, (storybookDir) => {
      assert.throws(
        () =>
          ensureStorybookBuild({
            uiRoot: REAL_UI,
            repoRoot: REAL_REPO,
            storybookDir,
            externalBuild: true,
            rebuild: undefined,
          }),
        BUILD_NOT_FOUND
      )
    })
  })

  it("reports a build as current when its marker matches the checked-out inputs", () => {
    const inputs = inputsHash(storybookInputEntries(REAL_REPO))
    withStorybookDir(
      { "iframe.html": "", ".visual-build.json": JSON.stringify({ inputs }) },
      (storybookDir) => {
        assert.equal(
          ensureStorybookBuild({
            uiRoot: REAL_UI,
            repoRoot: REAL_REPO,
            storybookDir,
            externalBuild: false,
            rebuild: undefined,
          }),
          "current"
        )
      }
    )
  })
})

/** Story files from the source tree, so these guards run without a Storybook build.
 * @param {string} dir
 * @returns {string[]} paths relative to libs/ui, "./"-prefixed like index.json importPath
 */
function storyFilesUnder(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      return storyFilesUnder(full)
    }
    return entry.name.endsWith(".stories.tsx")
      ? [`./${path.relative(REAL_UI, full).split(path.sep).join("/")}`]
      : []
  })
}

describe("Storybook build inputs cover the story closures (real tree)", () => {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(REAL_UI, "package.json"), "utf-8")
  )

  it("libs/ui declares no workspace dependency (classifyScope relies on it)", () => {
    const workspaceDependencies = Object.entries({
      ...pkg.dependencies,
      ...pkg.devDependencies,
      ...pkg.peerDependencies,
    }).filter(([, range]) => String(range).startsWith("workspace:"))
    assert.deepEqual(workspaceDependencies, [])
  })

  it(
    "the source-tree story list matches the built index",
    {
      skip: REAL_SKIP,
    },
    () => {
      const entries = JSON.parse(fs.readFileSync(REAL_INDEX, "utf-8")).entries
      const built = new Set(
        visualStories(entries).map((entry) => entry.importPath)
      )
      const onDisk = new Set(storyFilesUnder(path.join(REAL_UI, "stories")))
      assert.deepEqual(
        [...built].filter((file) => !onDisk.has(file)),
        []
      )
    }
  )

  it("every file a story or the preview imports is a build input inside libs/ui", () => {
    const storyFiles = storyFilesUnder(path.join(REAL_UI, "stories"))
    assert.ok(storyFiles.length > 0)
    const { closures } = buildStoryClosures({
      uiRoot: REAL_UI,
      storyFiles: [...storyFiles, "./.storybook/preview.ts"],
      readFile: (absPath) => fs.readFileSync(absPath, "utf-8"),
      exists: isFile,
      packageExports: pkg.exports ?? {},
    })
    assert.ok(closures.has(".storybook/preview.ts"))
    const files = new Set(
      [...closures.values()].flatMap((closure) => [...closure])
    )
    assert.ok(files.has("libs/ui/.storybook/preview.ts"))
    assert.deepEqual(
      [...files].filter((file) => !isBuildInput(file)),
      []
    )
    // classifyScope answers "none" for other workspace libraries because no
    // story reaches outside libs/ui; if that changes, update it first.
    assert.deepEqual(
      [...files].filter((file) => !file.startsWith("libs/ui/")),
      []
    )
  })
})
