/**
 * The Dessn look still waiting for a decision: colours shared with other
 * screens, and the breadcrumb. Story-only; the spacings already come from Figma.
 */
const proposedTokens = {
  "--spacing-breadcrumb-md": "var(--dimension-8)",
  "--color-vertical-navigation-item-bg-current":
    "var(--color-bg-light-primary-base)",
  "--color-vertical-navigation-label-fg": "var(--color-fg-secondary)",
  "--color-breadcrumb-item": "var(--color-fg-secondary)",
  "--color-breadcrumb-item-current": "var(--color-fg-primary)",
  "--color-breadcrumb-separator": "var(--color-fill-highlight)",
  "--text-select-item-group-label-sm": "var(--text-xs)",
}

// Repeated :root outranks the brand selectors; popups render outside the shell and need it too.
const css = `:root:root:root{${Object.entries(proposedTokens)
  .map(([name, value]) => `${name}:${value}`)
  .join(";")}}`

export function DesignPreviewTokens() {
  return <style>{css}</style>
}
