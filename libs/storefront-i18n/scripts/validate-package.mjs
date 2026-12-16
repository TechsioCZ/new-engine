import { access, readFile } from "node:fs/promises"
import { resolve } from "node:path"

const packageRoot = resolve(import.meta.dirname, "..")
const packageJson = JSON.parse(
  await readFile(resolve(packageRoot, "package.json"), "utf-8")
)

if (packageJson.exports?.["."] !== null) {
  throw new Error(
    "The package root must remain unexported; use explicit subpaths."
  )
}

if (packageJson.publishConfig?.access !== "public") {
  throw new Error("publishConfig.access must be public.")
}

if (packageJson.license !== "MIT") {
  throw new Error("The package license must remain MIT.")
}

let checkedTargets = 0
for (const [subpath, conditions] of Object.entries(packageJson.exports)) {
  if (subpath === "." || subpath === "./package.json") {
    continue
  }

  for (const condition of ["types", "import", "require"]) {
    const target = conditions[condition]
    if (typeof target !== "string") {
      throw new Error(`${subpath} is missing its ${condition} target.`)
    }
    await access(resolve(packageRoot, target))
    checkedTargets += 1
  }
}

console.log(
  `Validated ${checkedTargets} ESM, CommonJS, and declaration targets for ${packageJson.name}@${packageJson.version}.`
)
