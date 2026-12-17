---
name: breadcrumb-usage
description: >
  Use after component-usage-ux when an app needs @techsio/ui-kit Breadcrumb for
  page hierarchy navigation with Link/NextLink adapters, current page state,
  separators, ellipsis, icons, size, and underline variant.
metadata:
  component_version: "2.2.0"
  type: "core"
  library: "@techsio/ui-kit"
  library_version: "0.3.2"
  requires: "component-usage-ux framework-consumer-integration app-token-overrides ux-guidelines"
  resources: "references/ux.md ../../references/component-contracts.md ../../references/consumer_app_usage_rules.md"
  sources: ""
  contributor_sources: "libs/ui/src/molecules/breadcrumb.tsx libs/ui/src/internal/molecules/breadcrumb-switcher.tsx libs/ui/src/tokens/components/molecules/_breadcrumb.css libs/ui/stories/molecules/breadcrumb.stories.tsx libs/ui/src/molecules/breadcrumb.figma.ts"
  audience: "consumer"
---

> Portable scope: Use the installed package's exported types and bundled sibling skills. Repository source paths are optional contributor evidence, not consumer prerequisites; use the consuming app's own checks. Resolve ../../references/ paths from this skill's folder, not the app working directory.

# @techsio/ui-kit Breadcrumb Usage

Use Breadcrumb for location hierarchy, not for primary navigation tabs.

## UX/UI guidelines

House rules come from the `ux-guidelines` skill (writing, formatting, states,
where actions and feedback live). This section applies them to `Breadcrumb`.

**Use it when**

- Pages three or more levels deep in a hierarchy (catalog → category → product; admin → section → record).
- Record editors and detail pages, so users can return to the list they came from.
- Storefront category and product pages, where it also helps SEO.

**Use something else when**

| Need | Use instead |
| --- | --- |
| Switching peer views | Tabs |
| Progress through a task | Steps |
| Primary site navigation | Header / Sidebar + VerticalNavigation |
| Browser-history back | a `Back to list` Button in the page header |

**Do**

- Start at the root users recognise (`Home` or the section), end with the current page as plain text (not a link).
- Mirror the information architecture, not the click history.
- Truncate the middle on small screens, never the current page.
- Use the same labels as the navigation and page titles.

**Don't**

- Link the current page to itself.
- Use breadcrumbs on top-level pages where they only contain `Home`.
- Replace the page title with the last breadcrumb — keep both.

**Copy and states**

- Labels are page names in sentence case; separators come from the component, never typed characters.

**Behaviour (from the UX spec)**

- The trail follows the hierarchy, not the click history: the same record shows the same ancestors however the user reached it.
- Collapsed levels must stay reachable. `maxItems` (2 or more) and `Breadcrumb.Overflow` put them behind a "…" button; `maxItems={1}` shows only the current page, without one. `Breadcrumb.Ellipsis` is only a decorative glyph (`aria-hidden`); don't use it to hide levels.
- Pass a localised `aria-label` on the root (the default is `breadcrumb`).

**Figma → code**

| Figma | Code |
| --- | --- |
| `size=sm…lg` | same prop |
| — | `appearance="plain" \| "underline"` (not in Figma) |
| ellipsis glyph / hidden levels | `Breadcrumb.Overflow`, `maxItems` on `BreadcrumbTemplate` |
| — | `Breadcrumb.Switcher`, `Breadcrumb.Select`, `truncate` (not in Figma yet) |

Full UX page (anatomy, states, behaviour, edge cases): [references/ux.md](references/ux.md). The same page renders in Storybook as *Molecules/Breadcrumb → UX guidelines*.

## Setup

```tsx
import NextLink from "next/link"
import { Breadcrumb } from "@techsio/ui-kit/molecules/breadcrumb"

<Breadcrumb size="md">
  <Breadcrumb.List>
    <Breadcrumb.Item><Breadcrumb.Link as={NextLink} href="/">Home</Breadcrumb.Link></Breadcrumb.Item>
    <Breadcrumb.Separator />
    <Breadcrumb.Item><Breadcrumb.CurrentLink>Products</Breadcrumb.CurrentLink></Breadcrumb.Item>
  </Breadcrumb.List>
</Breadcrumb>
```

Supported props:

```text
Breadcrumb: size sm | md | lg, appearance plain | underline, truncate
Link: as, href, external, framework link props
CurrentLink: aria-current page
Select: label, items, value/defaultValue, onValueChange (a level switched in place)
Switcher: label, parent, child, collapsed, onOpenChange (two dependent levels behind one button)
Overflow: label, icon; children are the hidden Breadcrumb.Items
Separator/Ellipsis/Icon: token icon defaults with icon override props
```

## Core Patterns

### Use CurrentLink for the current page

The last breadcrumb should be `Breadcrumb.CurrentLink`, not a clickable link to
the same page.

### Use framework link adapters

In Next apps, pass `as={NextLink}` to `Breadcrumb.Link` instead of wrapping or
restyling anchors.

### Keep demos local without changing production links

Breadcrumb links are real anchors with real destinations. The molecule and
BreadcrumbTemplate Storybook stories prevent default link activation in their
demo decorator and log the destination; this also covers keyboard activation
and destinations edited in Controls. That suppression is documentation-only.
Do not copy it into application navigation or replace real routes with `#`.

Use BreadcrumbTemplate when an array of page data is enough; use the compound
Breadcrumb molecule when individual slots need custom content or styling.
The template's `maxItems` counts visible page items, not the "…" button: `0` shows all, `1` shows the last, and larger limits preserve the root
and the trailing pages. Keep the current page in that visible trailing segment.

### Switch two dependent levels

Use `Breadcrumb.Switcher` when the second level belongs to the first, such as
the tenant and its company. One button shows both names and opens a panel with
the parents on the left and a searchable list of children on the right.

```tsx
<Breadcrumb.Item>
  <Breadcrumb.Switcher
    label="Tenant and company"
    parent={{
      label: "Tenants",
      options: tenants, // { value, label, icon?, initials?, disabled? }
      value: tenantId,
      onValueChange: switchTenant,
      status: tenantPending ? "pending" : undefined,
      statusText: "Switching tenant…",
    }}
    child={{
      label: `Companies in ${tenantName}`,
      options: companies,
      value: companyId, // null = no company
      onValueChange: switchCompany,
      none: { label: "No company selected", onSelect: clearCompany },
      searchPlaceholder: "Find a company…",
      noMatchText: (query) => `No company matches “${query}”.`,
    }}
  />
</Breadcrumb.Item>
```

- It is controlled. Keep both values in the app; a new parent usually resets `child.value` to `null`.
- Any choice closes the panel. The callback runs only when the choice differs from the current value.
- `status` is `pending` (all options locked), `error` (the last switch failed, retry allowed) or `unavailable` (no options to show). Always pass `statusText`; it shows in the column and is announced even when the panel is closed.
- Leave out `none` when the app cannot work without a child.
- `collapsed` shows only the initials with a tooltip. On phones the parent name hides by itself.

### Switch one level in place

Use `Breadcrumb.Select` for a single independent level that is a context rather
than a page and has a short list. Its items take the optional `icon` and `description`
of Select. Restyle it through the `--*-breadcrumb-select-*` tokens.

```tsx
<Breadcrumb size="sm" truncate aria-label="Location">
  <Breadcrumb.List>
    <Breadcrumb.Item>
      <Breadcrumb.Select label="Company" items={companies} value={[company]} onValueChange={switchCompany} />
    </Breadcrumb.Item>
    <Breadcrumb.Separator>/</Breadcrumb.Separator>
    <Breadcrumb.Item><Breadcrumb.CurrentLink>Customers</Breadcrumb.CurrentLink></Breadcrumb.Item>
  </Breadcrumb.List>
</Breadcrumb>
```

### Collapse levels on small screens

Keep `Breadcrumb.Switcher` in the trail with `collapsed` and fold the page levels. Move the middle levels, `Breadcrumb.Select` included, into
`Breadcrumb.Overflow`. `truncate` keeps the trail on one line in an app header;
without it long labels wrap. The value of a `Breadcrumb.Select` always shortens.

Keep the `value` and `onValueChange` state of a `Breadcrumb.Select` above
`Breadcrumb.Overflow`. Its content unmounts when it closes, so a
`defaultValue` would come back on the next open.

### Use separators and ellipsis components

Let `Breadcrumb.Separator` and `Breadcrumb.Ellipsis` supply token icons and
ARIA behavior.

## Common Mistakes

### HIGH Native breadcrumb markup

Wrong:

```tsx
<nav><a href="/">Home</a> / <span>Products</span></nav>
```

Correct:

```tsx
<Breadcrumb><Breadcrumb.List>{/* items */}</Breadcrumb.List></Breadcrumb>
```

Source: libs/ui/src/molecules/breadcrumb.tsx

### HIGH Missing framework adapter

Wrong:

```tsx
<Breadcrumb.Link href="/products">Products</Breadcrumb.Link>
```

Correct in Next:

```tsx
<Breadcrumb.Link as={NextLink} href="/products">Products</Breadcrumb.Link>
```

Source: libs/ui/src/atoms/link.tsx

### MEDIUM Inline separator or text styling

Wrong:

```tsx
<span className="mx-2 text-gray-400">/</span>
```

Correct:

```tsx
<Breadcrumb.Separator />
```

Source: libs/ui/src/tokens/components/molecules/_breadcrumb.css

## Validation Commands

```sh
rg -P -n "<nav[^>]*breadcrumb|/ <span|<Breadcrumb\\.Link(?![^>]*as=)" apps
rg -P -n "<Breadcrumb\\.Link(?![^>]*as=\\{?NextLink)" apps
rg -n "<Breadcrumb[^>]*className=.*(gap-|text-|px-|py-)" apps
```

## Wave 2 contracts

An explicit isCurrent item terminates the location path: descendant entries after it are not rendered. This happens before maxItems collapse, keeping exactly one current-page marker visible instead of silently making a descendant current. maxItems counts page entries; the overflow button is additional. Canonical sizes are sm/md/lg (default md).

BreadcrumbTemplate sets ancestor links to size="current" so the inherited breadcrumb size matches the current-page text at sm, md and lg. Its link adapter must forward className for this inheritance to apply.

## Inherited typography and long labels

Breadcrumb.Link defaults to size="current", inheriting the trail's sm/md/lg
typography. Explicit Link size overrides (including template linkProps.size)
remain supported. Roots/lists are width-bounded and labels wrap anywhere when
needed for long product codes; link and current-page labels are shortened only with `truncate`. `Breadcrumb.Select` values always shorten.
