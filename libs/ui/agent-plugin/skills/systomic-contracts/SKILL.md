---
name: systomic-contracts
description: >
  Use when setting up or fixing systomic lint in an app that uses
  @techsio/ui-kit: extending the `@techsio/ui-kit/systomic.json` oxlint preset,
  reading `component-overrides`, `required-parts` and `required-parent`
  findings on kit components, and fixing them with props instead of
  className overrides.
metadata:
  type: "framework"
  library: "@techsio/ui-kit"
  library_version: "0.3.2"
  requires: "component-usage-ux"
  sources: ""
  contributor_sources: "libs/ui/systomic.json libs/ui/oxlint.systomic.json libs/ui/src/atoms/input.tsx libs/ui/src/molecules/dialog.tsx libs/ui/src/molecules/accordion.tsx libs/ui/src/molecules/tabs.tsx"
  resources: "../../references/component-contracts.md ../../references/consumer_app_usage_rules.md"
  audience: "contributor"
---

> Portable scope: Source-authoring steps and monorepo commands require an explicit kit source checkout. In an installed consumer app, route to ../component-usage-ux/SKILL.md instead; do not run contributor commands or require repository artifacts. Resolve ../../references/ paths from this skill's folder, not the app working directory.

This skill builds on `component-usage-ux`. Read it first for component
selection; this skill covers the lint that checks how kit components are used.

# systomic contracts for @techsio/ui-kit

[systomic](https://github.com/iduuck/systomic) is an oxlint plugin. Kit
components declare in JSDoc which classes a call site may pass and which parts
they need. The comments ship in the package's `.d.ts` files, so the lint reads
them from `node_modules` with no extra setup.

## Setup

Install the plugin next to the kit (it is an optional peer dependency):

```sh
pnpm add -D systomic@~0.5.0
```

Extend systomic's `recommended.json` first, then the kit preset. The first one
loads the plugin; the preset only sets rules and settings:

```jsonc
// .oxlintrc.json
{
  "extends": [
    "./node_modules/systomic/configs/recommended.json",
    "./node_modules/@techsio/ui-kit/systomic.json"
  ]
}
```

The preset:

- follows only `@techsio/*` packages (`settings.systomic.packages`), so icon
  sets and other libraries aren't parsed for annotations;
- lists the kit's overlays (Dialog, Drawer, Popover, Menu, SidePanel, Tour,
  UnsavedChangesDialog) for `no-conditional-overlay`;
- turns on `component-overrides`, `required-parts` and `required-parent` as
  errors;
- sets the kit's cursor policy (`interactive-cursor`: pointer on everything
  clickable) and motion limits (`animation-duration`: 300 / 200 / 150 ms).

## Contracts

| Component | Contract |
| --- | --- |
| `Input` | `className` takes no `border*`, `bg-*`, `text-*`, `px-*`, `py-*`. Border, fill and text come from `validateStatus` and `size`. |
| `Dialog` | Needs `title` or `aria-label`. `className` takes no sizing (`w-*`, `h-*`, `min-*`, `max-*`), padding, radius or `bg-*`; use `size`. |
| `Accordion` | Renders `Accordion.Item`, `Accordion.Header` and `Accordion.Content`. `className` takes no `bg-*`, `text-*`, `border*`, padding. |
| `Tabs` | Renders `Tabs.List`, `Tabs.Trigger` and `Tabs.Content`. `Tabs.List` provides the tablist semantics; it is not optional. |
| `Tabs.Trigger`, `Tabs.Indicator` | Inside `Tabs.List`. |
| `Accordion.Header`, `.Content`, `.Indicator`, `.Title`, `.Subtitle` | Inside `Accordion.Item`. |

Placement classes (margin, position, grid/flex child, `self-*`, display
toggles) are always allowed: they place the component, they don't restyle it.

## Fixing findings

### `component-overrides`: a class the component doesn't take

Use the prop that owns the look, or an app token override:

```tsx
// Wrong
<Input className="border-red-500" />
<Dialog className="w-[720px] p-8" title="Edit" />

// Right
<Input validateStatus="error" />
<Dialog size="lg" title="Edit" />
```

If no prop covers the case, override the component token in the app theme (see
`app-token-overrides`) instead of adding classes.

### `required-parts`: a missing part

Render the whole anatomy, as in the component's usage skill:

```tsx
<Tabs defaultValue="details">
  <Tabs.List>
    <Tabs.Trigger value="details">Details</Tabs.Trigger>
  </Tabs.List>
  <Tabs.Content value="details">…</Tabs.Content>
</Tabs>
```

Tabs without panels is navigation, not tabs: use a navigation component
instead (see `tabs-usage`).

### `required-parent`: a part outside its parent

Move the part inside the parent named in the message. Parts rendered by a
helper component count when the helper renders the parent, or when the part is
the helper's root element.

## Known gaps (systomic 0.5.0)

- Annotations are read from root components only. A compound member declared
  as `Tabs.Trigger = function …` can't carry its own contract, so member
  className rules (for example on `Tabs.Trigger`) aren't checked yet. The
  member parent rules live in the preset instead.
- `Button` has no className contract: `<Button unstyled>` is meant to take the
  app's own classes, and an annotation can't depend on a prop value.
- `Accordion.Item` → `Accordion` and `Tabs.Content` → `Tabs` aren't checked:
  a helper that returns `items.map(… <Accordion.Item />)` would be reported.
- Classes behind `tv()` slot calls aren't resolved (iduuck/systomic#52), which
  only affects the kit's own source, not app call sites.
