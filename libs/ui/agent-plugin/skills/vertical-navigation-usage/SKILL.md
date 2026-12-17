---
name: vertical-navigation-usage
description: >
  Use for nested page or category links with independently expandable and
  styled subgroups, standalone or inside Sidebar or Drawer.
metadata:
  component_version: "2.1.0"
  type: "core"
  library: "@techsio/ui-kit"
  library_version: "0.3.2"
  requires: "component-usage-ux app-token-overrides ux-guidelines"
  resources: "references/ux.md ../../references/component-contracts.md ../../references/consumer_app_usage_rules.md"
  sources: ""
  contributor_sources: "libs/ui/src/molecules/vertical-navigation.tsx libs/ui/src/tokens/components/molecules/_vertical-navigation.css libs/ui/stories/molecules/vertical-navigation.stories.tsx"
  audience: "consumer"
---

> Portable scope: Use the installed package's exported types and bundled sibling skills. Repository source paths are optional contributor evidence, not consumer prerequisites; use the consuming app's own checks. Resolve ../../references/ paths from this skill's folder, not the app working directory.

# VerticalNavigation

Use for site/category navigation: native links, lists and disclosure buttons.
Sidebar owns responsive layout; Drawer owns an overlay. Neither is required.
Use TreeView for a tree widget with arrow-key navigation and selection, or
CascadeSelect for a hierarchical form value.

## UX/UI guidelines

House rules come from the `ux-guidelines` skill (writing, formatting, states,
where actions and feedback live). This section applies them to `VerticalNavigation`.

**Use it when**

- Site or app navigation lists with groups and nested sections (admin sidebar content, category navigation).

**Use something else when**

| Need | Use instead |
| --- | --- |
| Tree widget with selection | TreeView |
| A hierarchical form value | CascadeSelect |
| Switching views within a page | Tabs |

**Do**

- Group destinations under short group labels; order by frequency, not alphabet.
- Mark the current page (`aria-current="page"`) and expand its parent.
- Keep icons consistent — all items or none in a group.

**Don't**

- Mix actions (`New product`) into navigation.
- Hide unavailable destinations silently — explain on the destination page instead.

**Copy and states**

- Nouns in sentence case; counts as Badges only for actionable queues (`Orders 3`).

**Behaviour (from the UX spec)**

- Keep three states apart: `current` (this page, `aria-current="page"`), `containsCurrent` (its ancestors) and an open branch (disclosure only). Opening a branch never changes the page.
- `appearance`, `severity`, `indent` and `showGuide` are visual only; never use them to mark the current page.
- Render a Separator only between groups that are present.

**Figma → code**

| Figma | Code |
| --- | --- |
| `size=sm\|md` | `size` (`lg` exists in code only) |
| Link `state=current` | `current` on `VerticalNavigation.Link` |
| Branch `state=currentPath` | `containsCurrent` on `VerticalNavigation.Branch` |
| Branch `open` | `open` / `defaultOpen` + `onOpenChange` |
| `state=disabled` | `disabled` on Link or Branch (Branch blocks only the disclosure) |

Full UX page (anatomy, states, behaviour, edge cases): [references/ux.md](references/ux.md). The same page renders in Storybook as *Molecules/VerticalNavigation → UX guidelines*.

## Anatomy

```tsx
import { VerticalNavigation } from "@techsio/ui-kit/molecules/vertical-navigation"

<VerticalNavigation aria-label="Product categories">
  <VerticalNavigation.List>
    <VerticalNavigation.Branch defaultOpen containsCurrent>
      <VerticalNavigation.Row>
        <VerticalNavigation.Link href="/fasteners">
          Fasteners
        </VerticalNavigation.Link>
        <VerticalNavigation.BranchTrigger aria-label="Toggle fasteners">
          <VerticalNavigation.BranchIndicator />
        </VerticalNavigation.BranchTrigger>
      </VerticalNavigation.Row>
      <VerticalNavigation.BranchContent appearance="subtle">
        <VerticalNavigation.List>
          <VerticalNavigation.Item>
            <VerticalNavigation.Link href="/fasteners/bolts" current>
              Bolts
            </VerticalNavigation.Link>
          </VerticalNavigation.Item>
        </VerticalNavigation.List>
      </VerticalNavigation.BranchContent>
    </VerticalNavigation.Branch>
  </VerticalNavigation.List>
</VerticalNavigation>
```

List renders ul; its direct children must be Item or Branch (li).
BranchContent holds a nested List. Row separates a navigable parent from its
disclosure button; do not put a link inside a button. Row shares one hover and
current-page background across both controls, while each keeps its own focus
ring and click action. Hovering the disclosure highlights its indicator only.
A category with no URL
can use a full-width BranchTrigger containing its label and BranchIndicator.

## State and routing

- Branch uses Zag Collapsible. Set either defaultOpen or controlled
  open/onOpenChange per branch. Controlled proposals do not change the UI
  until the parent accepts them.
- The router owns Link current (aria-current="page") and Branch
  containsCurrent (ancestor-path emphasis). These flags do not open branches.
- defaultOpen is initial state only. For route changes, update controlled
  open values along the new current path in the application.
- Link supports the library LinkButton as adapter for framework links.
  A disabled link suppresses activation and is removed from Tab order.
- Branch disabled disables disclosure, not a sibling parent link. Disable
  that Link explicitly when its destination is unavailable.
- There is no global selection store, automatic route matching, or special
  tree/menu keyboard model. Tab navigates links/buttons; Enter/Space toggles
  a focused disclosure.

## Independent subgroup styling

Root size is sm, md (default), or lg, with optional dir="rtl". Canonical control
heights, typography, padding and indicator tokens scale together. Use sm for dense
navigation and lg for prominent/touch-friendly navigation; section labels stay
subordinate and subgroup surfaces stay flat.
BranchContent and Group accept appearance: plain (default), subtle, solid.
With appearance="solid", severity="primary" (default) or severity="secondary" selects
the brand color for that surface. Plain and subtle stay neutral regardless of
variant. Variants do not inherit into nested groups or change current-link colors.
Prefer a few intentionally colored groups over assigning a color to every depth.
Tone belongs to the group surface, not the active page or nesting depth.
Current links also use underline and weight, so state is not color-only.

BranchContent indent defaults to true; showGuide defaults to false. Opt into
guide lines only where they help clarify the hierarchy. Root maxIndentDepth
defaults to 3: further levels retain semantic nesting without increasing
indentation. Set maxIndentDepth={7} to indent all levels of a deep catalog,
or indent=false for an individual content region. Seven levels
are demonstrated, but very deep catalogs may still benefit from search or
a separate drill-down experience.

Group/GroupLabel label top-level sections. Separator goes between groups,
outside List. Give the nav an accessible label and icon-only triggers a
specific aria-label.

Customize component tokens in the app theme rather than adding depth-specific
variants: --color-vertical-navigation-group-bg-subtle,
--color-vertical-navigation-group-bg-accent,
--color-vertical-navigation-group-fg-accent,
--color-vertical-navigation-group-bg-secondary,
--color-vertical-navigation-group-fg-secondary,
--color-vertical-navigation-item-bg-current,
--color-vertical-navigation-item-fg-current,
--spacing-vertical-navigation-indent. Override foreground/background pairs
together and verify contrast in each supported theme.

## Shell composition

Place Root inside Drawer.Body or Sidebar.Content. Navigation does not close a
Drawer on route activation; the app decides that policy.

### Icon rail

Pass `collapsed` from the Sidebar. Give every top-level link and branch trigger
an icon, a label and a `tooltip`:

```tsx
<Sidebar.Context>
  {(api) => (
    <VerticalNavigation
      aria-label="Sales"
      collapsed={api.isDesktop && !api.isExpanded("start")}
    >
      <VerticalNavigation.List>
        <VerticalNavigation.Branch>
          <VerticalNavigation.BranchTrigger tooltip="Deals">
            <VerticalNavigation.Icon icon="icon-[mdi--chart-timeline-variant]" />
            <VerticalNavigation.Label>Deals</VerticalNavigation.Label>
            <VerticalNavigation.BranchIndicator />
          </VerticalNavigation.BranchTrigger>
          <VerticalNavigation.BranchContent>{/* sublinks, Groups */}</VerticalNavigation.BranchContent>
        </VerticalNavigation.Branch>
      </VerticalNavigation.List>
    </VerticalNavigation>
  )}
</Sidebar.Context>
```

- Branches keep their open state when the rail expands again. Nested branches
  remount with the popover: give each one an `id`, or control `open`.
- Labels stay available to assistive technology. `Trailing` (counts) hides.
- Put counts in `Trailing` as `<Badge severity="neutral" size="sm">`; it draws there as a filled pill.
- A branch opens its content in a popover. Divide a long one with `Group`,
  `GroupLabel` and `Separator`. Choosing a link closes it.
- Destinations are links. For an in-app action use `as="button"` on Link.

Storybook includes Playground, Variants, Sizes, States, SevenLevels,
Controlled, WithinDrawer, WithinSidebar, RTL and AkrosCatalog.
Figma components exist for the root, group, group label, link, branch, branch
content and separator, each with a Code Connect file (`src/molecules/vertical-navigation*.figma.ts`).

## Wave 2 contracts

Exactly one Sizes story compares Small (sm), Medium (md), and Large (lg), in that order, with identical categories. Navigation size is distinct from Sidebar panel width.
