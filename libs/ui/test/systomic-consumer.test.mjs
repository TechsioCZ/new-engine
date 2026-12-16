/**
 * Runs the published systomic preset in a mock app against the packed kit, so
 * a build that drops the `@systomic-*` comments from the `.d.ts`, or a preset
 * that stops loading, fails here. `lint:systomic` only reads the kit's source.
 */
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  mkdir,
  mkdtemp,
  readdir,
  realpath,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { after, before, test } from "node:test"

const uiRoot = path.resolve(import.meta.dirname, "..")
const workspaceModules = path.resolve(uiRoot, "../../node_modules")

const IMPORTS = `
import { Input } from "@techsio/ui-kit/atoms/input"
import { Accordion } from "@techsio/ui-kit/molecules/accordion"
import { Dialog } from "@techsio/ui-kit/molecules/dialog"
import { Tabs } from "@techsio/ui-kit/molecules/tabs"
`
const TABS_LIST = `<Tabs.List><Tabs.Trigger value="a">A</Tabs.Trigger></Tabs.List>`
const TABS_CONTENT = `<Tabs.Content value="a">A</Tabs.Content>`
const ACCORDION_HEADER = "<Accordion.Header>Q</Accordion.Header>"

let root

const run = (command, args, cwd) => {
  const result = spawnSync(command, args, { cwd, encoding: "utf-8" })
  assert.equal(result.status, 0, result.stderr || result.stdout)
}

before(async () => {
  root = await mkdtemp(
    path.join(process.env.OWNED_TEMP_DIR ?? os.tmpdir(), "ui-systomic-")
  )
  const packageDir = path.join(root, "node_modules/@techsio/ui-kit")
  await mkdir(packageDir, { recursive: true })
  run("npm", ["pack", "--ignore-scripts", "--pack-destination", root], uiRoot)
  const tarballs = (await readdir(root)).filter((name) => name.endsWith(".tgz"))
  assert.equal(tarballs.length, 1)
  run(
    "tar",
    ["-xzf", tarballs[0], "--strip-components=1", "-C", packageDir],
    root
  )
  await symlink(
    await realpath(path.join(workspaceModules, "systomic")),
    path.join(root, "node_modules/systomic"),
    "dir"
  )
  await writeFile(path.join(root, "package.json"), '{"name":"mock-app"}')
  // The exact setup the README and the systomic-contracts skill document.
  await writeFile(
    path.join(root, ".oxlintrc.json"),
    JSON.stringify({
      extends: [
        "./node_modules/systomic/configs/recommended.json",
        "./node_modules/@techsio/ui-kit/systomic.json",
      ],
    })
  )
})

after(async () => {
  if (root) {
    await rm(root, { recursive: true, force: true })
  }
})

/** Lints one JSX expression and returns its systomic errors as "rule: message". */
const contractErrors = async (jsx) => {
  const file = path.join(root, "app.tsx")
  await writeFile(
    file,
    `${IMPORTS}\nexport const App = () => <section>${jsx}</section>\n`
  )
  const result = spawnSync(
    path.join(workspaceModules, ".bin/oxlint"),
    ["-c", ".oxlintrc.json", "-f", "json", "app.tsx"],
    { cwd: root, encoding: "utf-8" }
  )
  let report
  try {
    report = JSON.parse(result.stdout)
  } catch {
    assert.fail(`oxlint did not report JSON: ${result.stderr || result.stdout}`)
  }
  return report.diagnostics
    .filter(
      ({ code, severity }) =>
        severity === "error" && code?.startsWith("systomic(")
    )
    .map(({ code, message }) => `${code.slice(9, -1)}: ${message}`)
}

const rejected = [
  [
    "Input border class",
    `<Input className="border-red-500" />`,
    /^component-overrides: .*border-red-500/,
  ],
  [
    "Dialog without a name",
    "<Dialog open>x</Dialog>",
    /^required-parts: .*title/,
  ],
  [
    "Dialog sizing class",
    `<Dialog title="Edit" className="w-full">x</Dialog>`,
    /^component-overrides: .*w-full/,
  ],
  [
    "Dialog padding class",
    `<Dialog title="Edit" className="p-8">x</Dialog>`,
    /^component-overrides: .*p-8/,
  ],
  [
    "Accordion without content",
    `<Accordion><Accordion.Item value="a">${ACCORDION_HEADER}</Accordion.Item></Accordion>`,
    /^required-parts: .*Accordion\.Content/,
  ],
  [
    "Accordion.Content outside an item",
    "<Accordion.Content>A</Accordion.Content>",
    /^required-parent: .*Accordion\.Item/,
  ],
  [
    "Tabs without a list",
    `<Tabs defaultValue="a">${TABS_CONTENT}</Tabs>`,
    /^required-parts: .*Tabs\.List/,
  ],
  [
    "Tabs.Trigger outside a list",
    `<Tabs.Trigger value="a">A</Tabs.Trigger>`,
    /^required-parent: .*Tabs\.List/,
  ],
]

for (const [name, jsx, expected] of rejected) {
  test(`rejects: ${name}`, async () => {
    const errors = await contractErrors(jsx)
    assert.ok(
      errors.some((error) => expected.test(error)),
      `expected ${expected}, got ${JSON.stringify(errors)}`
    )
  })
}

const allowed = [
  ["Input placement class", `<Input className="mt-200" />`],
  ["Dialog with a title", `<Dialog open title="Edit">x</Dialog>`],
  ["Dialog with aria-label", `<Dialog open aria-label="Edit">x</Dialog>`],
  [
    "complete Accordion",
    `<Accordion><Accordion.Item value="a">${ACCORDION_HEADER}<Accordion.Content>A</Accordion.Content></Accordion.Item></Accordion>`,
  ],
  [
    "complete Tabs",
    `<Tabs defaultValue="a">${TABS_LIST}${TABS_CONTENT}</Tabs>`,
  ],
]

for (const [name, jsx] of allowed) {
  test(`allows: ${name}`, async () => {
    assert.deepEqual(await contractErrors(jsx), [])
  })
}
