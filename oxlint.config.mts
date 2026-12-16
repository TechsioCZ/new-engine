import { defineConfig } from "oxlint"
import core from "ultracite/oxlint/core"
import react from "ultracite/oxlint/react"
import vitest from "ultracite/oxlint/vitest"

// Only these globs run under Vitest. `libs/ui/test/*.spec.ts` is Playwright and
// `*.test.mjs` / `*.node-test.mjs` run on `node:test`, so the Vitest preset
// must not reach them.
const VITEST_FILES = [
  "libs/*/tests/**/*.test.{ts,tsx}",
  "libs/ui/stories/pages/**/*.test.{ts,tsx}",
  "libs/ui/test/sidebar.ssr.bun.tsx",
]

export default defineConfig({
  // The repo holds libraries only (apps live elsewhere), so the Next.js preset
  // is not extended: `<img>` and `module` are legitimate in a UI kit.
  extends: [core, react],
  overrides: [
    {
      // Test doubles and fixtures: mock classes, plain-object throws, hostile
      // URLs and bare elements are the point of the test.
      files: [
        "**/tests/**",
        "**/test/**",
        "**/*.test.{ts,tsx,mjs}",
        "**/*.spec.ts",
        "**/*.node-test.mjs",
      ],
      rules: {
        "class-methods-use-this": "off",
        "max-classes-per-file": "off",
        "no-loop-func": "off",
        "no-script-url": "off",
        "no-throw-literal": "off",
        "typescript/no-non-null-assertion": "off",
        "react/display-name": "off",
        "react/button-has-type": "off",
        "jsx-a11y/anchor-has-content": "off",
        "unicorn/prefer-event-target": "off",
        // Contract tests evaluate repository-authored doc snippets.
        "no-new-func": "off",
      },
    },
    {
      // Playwright requires object destructuring for the fixtures argument.
      files: ["libs/ui/test/**/*.spec.ts"],
      rules: { "no-empty-pattern": "off" },
    },
    {
      // analytics ships public `interface`s and augments `Window`; Biome only
      // warned here. TanStack's ColumnMeta/TableMeta are module augmentation:
      // they must stay `interface` and repeat the upstream type parameters.
      files: [
        "libs/analytics/src/**",
        "libs/ui/src/organisms/data-table.helpers.ts",
      ],
      rules: {
        "typescript/consistent-type-definitions": "off",
        "no-unused-vars": ["error", { varsIgnorePattern: "^T[A-Z]" }],
      },
    },
    {
      // Biome exempted everything outside libs/ui from these; keep that.
      files: [
        "libs/analytics/**",
        "libs/storefront-*/**",
        "scripts/**",
        ".agents/**",
      ],
      rules: {
        "no-useless-return": "off",
        "no-negated-condition": "off",
        "unicorn/no-negated-condition": "off",
        "no-extra-boolean-cast": "off",
        "unicorn/prefer-optional-catch-binding": "off",
        "typescript/prefer-optional-chain": "off",
        "react-hooks/exhaustive-deps": "off",
      },
    },
    {
      // semantic-release fills in `${version}` itself.
      files: ["libs/ui/release.config.mjs"],
      rules: { "no-template-curly-in-string": "off" },
    },
    ...(vitest.overrides ?? []).map((override) => ({
      ...override,
      files: VITEST_FILES,
      rules: {
        ...override.rules,
        // Not enforced under Biome; adopt in a follow-up.
        "vitest/max-expects": "off",
        "vitest/require-mock-type-parameters": "off",
        "vitest/require-top-level-describe": "off",
        "vitest/prefer-strict-equal": "off",
        // `toBe(true)` is stricter than `toBeTruthy()`; keep the exact checks.
        "vitest/prefer-to-be-truthy": "off",
        "vitest/prefer-to-be-falsy": "off",
        "vitest/prefer-each": "off",
        "vitest/prefer-called-with": "off",
        // Flags implementations that read call state on every call.
        "vitest/prefer-mock-return-shorthand": "off",
        // `vi.mock(import("x"))` retypes `importOriginal` and breaks the
        // explicit generic the tests pass.
        "vitest/prefer-import-in-mock": "off",
        "vitest/no-conditional-expect": "warn",
        // `expect(value, message)` is Vitest's custom-message form.
        "vitest/valid-expect": ["error", { maxArgs: 2 }],
      },
    })),
  ],
  ignorePatterns: [
    "**/playwright-report/**",
    "**/migrations/**",
    "**/storybook-static/**",
    "**/*.stories.tsx",
    "**/.storybook/main.ts",
    "libs/ui/src/theme/built-in-brands.ts",
    "libs/ui/src/theme/foundation-tokens.ts",
    // Generated apps carry their own oxlint/oxfmt setup.
    "apps/**",
    "scripts/ultramodern-overlay/files/**",
  ],
  rules: {
    // ── Repo decisions carried over from biome.json ──────────────────────
    // Object keys follow meaning (variants, tokens, props), not the alphabet.
    "sort-keys": "off",
    "typescript/consistent-type-definitions": ["error", "type"],
    "no-plusplus": ["error", { allowForLoopAfterthoughts: true }],
    "prefer-destructuring": "off",
    "preserve-caught-error": "off",
    "no-await-in-loop": "off",
    // `== null` covers null and undefined in one check.
    eqeqeq: ["error", "always", { null: "ignore" }],
    "no-eq-null": "off",
    "react/no-array-index-key": "warn",
    "typescript/no-explicit-any": "warn",

    // ── Kit authoring conventions ────────────────────────────────────────
    // Components and helpers are function declarations; compound members are
    // `Root.Part = function RootPart()`, so the name intentionally differs
    // from the property.
    "func-style": "off",
    "react/function-component-definition": "off",
    "func-name-matching": "off",
    // Kit metadata tags read by the agent plugin and the docs build, and the
    // systomic consumer contracts (`@techsio/ui-kit/systomic.json`).
    "jsdoc/check-tag-names": [
      "error",
      {
        definedTags: [
          "changelog",
          "component",
          "componentVersion",
          "remarks",
          "skill",
          "stability",
          "systomic-allow",
          "systomic-disallow",
          "systomic-inside",
          "systomic-parts",
        ],
      },
    ],
    // TypeScript already reports real TDZ reads (TS2448); closures that read a
    // later `const` when they run are fine and common in effects and handlers.
    "no-use-before-define": "off",
    // Noop fallbacks (`useRef(() => {})`, cleanup stubs) are intentional.
    "no-empty-function": "warn",
    "no-empty": "warn",
    // `new Promise((resolve) => setTimeout(resolve, ms))` is the idiom.
    "no-promise-executor-return": "off",
    // These are rAF mocks and state updaters, not Node-style callbacks.
    "node/callback-return": "off",
    // `const [store] = useState(createStore)` keeps one stable instance.
    "react/hook-use-state": "off",
    // Handlers are forwarded from hooks (`focusTransfer.onBlurCapture`).
    "react/jsx-handler-names": "off",
    // `<>{children}</>` turns a ReactNode into a component's JSX return.
    "react/jsx-no-useless-fragment": ["error", { allowExpressions: true }],
    // Storybook and Zag render props are called, not mounted as components.
    "react/no-unstable-nested-components": ["error", { allowAsProps: true }],
    // Block-level function declarations are well defined in ES modules.
    "no-inner-declarations": "off",
    // Effects and handlers keep promise chains so the call site stays sync.
    "promise/prefer-await-to-then": "off",
    // `useId()` values contain `:`, which `querySelector` would need escaped.
    "unicorn/prefer-query-selector": "off",
    // Hashes read UTF-16 code units on purpose; changing them changes output.
    "unicorn/prefer-code-point": "off",
    // The JSON round-trip deliberately drops non-JSON values.
    "unicorn/prefer-structured-clone": "off",
    // `() => undefined` keeps a callback's return type; the fix drops it.
    "unicorn/no-useless-undefined": "off",
    // `void` as a generic argument (`useMutation<void, …>`) is valid, and the
    // rule's allow-option doesn't cover TanStack's generic positions.
    "typescript/no-invalid-void-type": "off",
    // hls.js ships `Hls` only as its default export at runtime.
    "import/no-named-as-default": "off",
    // `typeof import("x")` is the only way to type `importOriginal` and the
    // ambient compound declarations.
    "typescript/consistent-type-imports": [
      "error",
      { disallowTypeAnnotations: false },
    ],
    // Kit primitives clone and inspect children for `asChild`-style slots.
    "react/no-clone-element": "off",
    "react/no-react-children": "off",

    // ── Not enforced under Biome; large manual rewrites with no bug value ─
    // Adopt one at a time in follow-ups, each with its own clean-up PR.
    // Adding `u` changes escape semantics (`\-`, `\/` in classes), so no bulk fix.
    "require-unicode-regexp": "off",
    "prefer-named-capture-group": "off",
    // TypeScript signatures carry the contract; many tags only name the param.
    "jsdoc/require-param-description": "off",
    "jsdoc/require-returns-description": "off",
    "no-inline-comments": "off",
    "require-await": "off",
    "unicorn/no-await-expression-member": "off",
    "unicorn/consistent-function-scoping": "off",
    // Wrapping timer, event and callback APIs needs `new Promise`.
    "promise/avoid-new": "off",
    "promise/prefer-await-to-callbacks": "off",
    // False positives on CommonJS default exports (postcss, typescript).
    "import/no-named-as-default-member": "off",
    // `parseFloat("12px")` is 12, `Number("12px")` is NaN: not a safe swap.
    "unicorn/prefer-number-coercion": "off",
    // Sorting happens on fresh copies; `toSorted`/`toReversed` are ES2023 and
    // the kit ships to consumer browsers.
    "unicorn/no-array-sort": "off",
    "unicorn/no-array-reverse": "off",
    "unicorn/no-array-for-each": "off",
    "unicorn/no-array-reduce": "off",
    "unicorn/prefer-single-call": "off",
    "unicorn/no-immediate-mutation": "off",
    "unicorn/prefer-ternary": "off",
    "unicorn/import-style": "off",
    "unicorn/prefer-dom-node-dataset": "off",
    // Autofixes that change behaviour, so they stay off:
    // `textContent` is not `innerText`, and Playwright Locators look like nodes.
    "unicorn/prefer-dom-node-text-content": "off",
    // Changing a thrown class is a public API change for the libraries.
    "unicorn/prefer-type-error": "off",
    // Spreading a string into characters is flagged as useless.
    "unicorn/no-useless-spread": "off",

    // ── Reviewed exceptions exist; inline disables are not allowed ───────
    // These were `biome-ignore` comments with a written reason. Warnings keep
    // them visible without blocking; new code should still avoid them.
    complexity: "warn",
    "react-hooks/exhaustive-deps": "warn",
    "react/no-children-prop": "warn",
    "react/no-danger": "warn",
    "typescript/no-namespace": "warn",
    "typescript/unified-signatures": "warn",
    "no-bitwise": "warn",
    "jsx-a11y/prefer-tag-over-role": "warn",
    "jsx-a11y/no-noninteractive-tabindex": "warn",
    "jsx-a11y/no-noninteractive-element-interactions": "warn",
    "jsx-a11y/no-static-element-interactions": "warn",
    "jsx-a11y/role-supports-aria-props": "warn",
    "jsx-a11y/interactive-supports-focus": "warn",
    // Props spread the accessible content in, which the rule can't see.
    "jsx-a11y/heading-has-content": "warn",
    "jsx-a11y/control-has-associated-label": "warn",
    "oxc/no-barrel-file": "warn",
    // Ambient compound declarations stay writable (`Steps.Number = …`).
    "import/no-mutable-exports": "warn",
    // Button/ActionIcon forward a typed `type` prop that defaults to "button".
    "react/button-has-type": "warn",

    // ── React Compiler diagnostics (the kit doesn't compile with it) ─────
    "react/refs": "warn",
    "react/immutability": "warn",
    "react/set-state-in-effect": "warn",
    "react/preserve-manual-memoization": "warn",
    "react/exhaustive-effect-dependencies": "warn",
    "react/memo-dependencies": "warn",
    "react/no-deriving-state-in-effects": "warn",
    "react/incompatible-library": "warn",
    "react/todo": "off",
    // Perf hints: real, but each needs a hand-written memo.
    "react/jsx-no-constructed-context-values": "warn",
    "react/no-object-type-as-default-prop": "warn",
  },
})
