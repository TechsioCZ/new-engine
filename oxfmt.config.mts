import { defineConfig } from "oxfmt"
import ultracite from "ultracite/oxfmt"

// Class sorting stays off for now. tailwind-variants merges classes with
// tailwind-merge, which keeps the last of two classes it thinks conflict, and it
// doesn't know the kit's token utilities (`text-rating-value` and
// `text-rating-fg-selected` both look like text colours to it). Reordering them
// would change which class survives. Re-enable once the merge config knows the
// kit's token groups.
const { sortTailwindcss: _sortTailwindcss, ...ultraciteFormat } = ultracite

export default defineConfig({
  ...ultraciteFormat,
  // House style: no semicolons (kept from the previous Biome setup).
  semi: false,
  ignorePatterns: [
    ...(ultraciteFormat.ignorePatterns ?? []),
    "**/playwright-report/**",
    "**/storybook-static/**",
    // Same scope Biome formatted: code, JSON and CSS. Markdown and YAML stay
    // hand-written (skills are synced byte-for-byte by check-skill-sync).
    "**/*.md",
    "**/*.mdx",
    "**/*.yml",
    "**/*.yaml",
    "**/*.har",
    // Biome never formatted stories either; keep them out of this migration.
    "**/*.stories.tsx",
    "**/.storybook/main.ts",
    // Figma variable exports are tool output; change them in Figma and re-export.
    "libs/ui/src/tokens/figma/**",
    "libs/ui/src/tokens/index.css",
    "libs/ui/src/theme/built-in-brands.ts",
    "libs/ui/src/theme/foundation-tokens.ts",
    // Generated apps carry their own oxlint/oxfmt setup.
    "apps/**",
    "scripts/ultramodern-overlay/files/**",
  ],
})
