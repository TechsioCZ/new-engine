import assert from "node:assert/strict"
import test from "node:test"

import { codeChanged } from "./skill-sync-diff.mjs"

const FILE = "libs/ui/src/atoms/example.tsx"
const BASE = `/**
 * @component Example
 * @componentVersion 1.0.0
 */
export function Example({ label }: { label: string }) {
  return <span className="text-sm">{label}</span>
}
`

test("formatting-only edits do not count as a code change", async () => {
  const reformatted = `/**
 * @component Example
 * @componentVersion 1.0.0
 */
export function Example({label}:{label:string}){
    return <span className='text-sm'>{label}</span>;
}
`
  assert.equal(await codeChanged(FILE, BASE, reformatted), false)
})

test("a metadata-only bump does not count as a code change", async () => {
  const bumped = BASE.replace("1.0.0", "1.0.1")
  assert.equal(await codeChanged(FILE, BASE, bumped), false)
})

test("a changed function body counts as a code change", async () => {
  const edited = BASE.replace("text-sm", "text-md")
  assert.equal(await codeChanged(FILE, BASE, edited), true)
})

test("a formatter error never waives the bump", async () => {
  // Unparseable source comes back unformatted, so it cannot match the formatted base.
  const broken = BASE.replace("return <span", "return <span <")
  assert.equal(await codeChanged(FILE, BASE, broken), true)
})
