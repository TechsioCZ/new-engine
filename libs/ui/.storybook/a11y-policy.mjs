/** biome-ignore-all lint/suspicious/noMisplacedAssertion: Runtime validators and awaited node:test helpers intentionally assert outside test callbacks. */
import assert from "node:assert/strict"

export const calibrationLabels = [
  "Low contrast text (should fail APCA)",
  "High contrast text (should pass)",
  "Sub-fluent label (should fail size at gold/silver)",
]

export const calibrationIds = [
  "overview-apca-contrast-test--default",
  "overview-apca-contrast-test--silver",
  "overview-apca-contrast-test--bronze",
]

/**
 * Reported but not blocking. APCA gold and WCAG AAA enhanced contrast are
 * aspirational targets; non-text-contrast still flags icons of disabled
 * controls (exempt under WCAG 1.4.11) and visually hidden indicators.
 */
export const advisoryRules = [
  "apca-contrast",
  "color-contrast-enhanced",
  "non-text-contrast",
]

/**
 * @param {{id: string}[]} violations
 * @returns {string[]} blocking rule ids
 */
export function blockingViolations(violations) {
  return [
    ...new Set(
      violations
        .map((violation) => violation.id)
        .filter((id) => !advisoryRules.includes(id))
    ),
  ]
}

/** @param {string} brand @param {string} mode */
export function assertSupportedTheme(brand, mode) {
  assert.ok(
    ["business", "akros", "n1"].includes(brand),
    `Unknown brand: ${brand}`
  )
  assert.ok(mode === "light" || mode === "dark", `Unknown mode: ${mode}`)
  assert.ok(mode !== "dark", `${brand} has no dark mode`)
}

/** A theme-locked example has one actual contrast surface, not three.
 * @param {string[]} tags
 * @returns {string | undefined}
 */
export function a11yBrand(tags) {
  const declared = tags.filter((tag) => tag.startsWith("a11y-brand:"))
  assert.ok(
    declared.length <= 1,
    "A story cannot declare multiple accessibility brands"
  )
  const brand = declared[0]?.slice("a11y-brand:".length)
  if (brand !== undefined) assertSupportedTheme(brand, "light")
  return brand
}

/** Keep index planning and actual runtime parameters in agreement.
 * @param {string[]} tags
 * @param {unknown} brandLock
 */
export function assertA11yBrand(tags, brandLock) {
  assert.equal(
    a11yBrand(tags),
    brandLock ?? undefined,
    "Accessibility brand metadata must match the story's brandLock"
  )
}

/** Exact calibration contracts, never a blanket contrast-rule exclusion.
 * @param {string} id
 * @param {string[]} browserLabels
 * @param {{violations: {id: string, nodes: {html: string}[]}[]}} browserResults
 */
export function assertCalibration(id, browserLabels, browserResults) {
  // Playwright returns values created in another realm under Jest; strict deep
  // equality compares prototypes, so normalize them to local plain values.
  /** @type {string[]} */
  const fixtureLabels = JSON.parse(JSON.stringify(browserLabels))
  /** @type {typeof browserResults} */
  const results = JSON.parse(JSON.stringify(browserResults ?? null))
  assert.deepEqual(
    fixtureLabels.map((label) => label.trim()),
    calibrationLabels,
    "Calibration controls are missing or changed"
  )
  assert.ok(calibrationIds.includes(id), `Unknown calibration: ${id}`)
  const low = "Low contrast text (should fail APCA)"
  const small = "Sub-fluent label (should fail size at gold/silver)"
  const expected = {
    "color-contrast": [low],
    "color-contrast-enhanced": [small],
    "apca-contrast": id.endsWith("--bronze") ? [low] : [low, small],
  }
  assert.ok(
    Array.isArray(results?.violations),
    "Calibration scan results are missing"
  )
  const actual = Object.fromEntries(
    results.violations.map((violation) => [
      violation.id,
      violation.nodes
        .map((node) => {
          if (node.html.includes(low)) {
            return low
          }
          if (node.html.includes(small)) {
            return small
          }
          return node.html
        })
        .sort(),
    ])
  )
  assert.equal(
    Object.keys(actual).length,
    results.violations.length,
    "Duplicate calibration rules"
  )
  assert.deepEqual(
    actual,
    Object.fromEntries(
      Object.entries(expected).map(([rule, nodes]) => [rule, nodes.sort()])
    )
  )
}
