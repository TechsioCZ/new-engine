---
name: select-usage
description: >
  Use after component-usage-ux when an app needs @techsio/ui-kit Select for
  non-search selection with Zag.js collection behavior, hidden form select,
  trigger, value text, clear trigger, item groups, item indicators, validation
  status, size, and multiple mode.
metadata:
  component_version: "1.7.0"
  type: "core"
  library: "@techsio/ui-kit"
  library_version: "0.3.2"
  requires: "component-usage-ux zag-compound-components app-token-overrides ux-guidelines"
  resources: "references/ux.md ../../references/component-contracts.md ../../references/consumer_app_usage_rules.md"
  sources: "https://zagjs.com/components/react/select"
  contributor_sources: "libs/ui/src/molecules/select.tsx libs/ui/src/tokens/components/molecules/_select.css libs/ui/stories/molecules/select.stories.tsx libs/ui/src/molecules/select.figma.ts"
  audience: "consumer"
---

> Portable scope: Use the installed package's exported types and bundled sibling skills. Repository source paths are optional contributor evidence, not consumer prerequisites; use the consuming app's own checks. Resolve ../../references/ paths from this skill's folder, not the app working directory.

# @techsio/ui-kit Select Usage

Use Select for choosing from known options. Use Combobox when the user needs
search/filter text input.

## UX/UI guidelines

House rules come from the `ux-guidelines` skill (writing, formatting, states,
where actions and feedback live). This section applies them to `Select`.

**Use it when**

- One (or several) values from a known list of about 6–15 options: status, category, country with few entries, sort order.

**Use something else when**

| Need | Use instead |
| --- | --- |
| 2–5 options that fit on screen | RadioGroup |
| Long list needing search | Combobox |
| Hierarchical values | CascadeSelect |
| Commands | Menu |
| Colour swatches | ColorSelect |

**Do**

- Label with the noun; placeholder `Select a <noun>` only when there is no sensible default.
- Order options predictably (logical order, else alphabetical); keep `Other` last.
- Show disabled options only when the reason is visible (e.g. `Out of stock`).

**Don't**

- Use a Select for yes/no.
- Trigger navigation or actions on change. The exception is a context switch that says so: an app switch (`card` trigger) or a breadcrumb level (`Breadcrumb.Select`).

**Copy and states**

- Options in sentence case, parallel grammar; the same option names as the status vocabulary.

**Behaviour (from the UX spec)**

- Opening the list and moving through options never commits; closing without choosing keeps the previous value.
- Clearing a required Select leaves a missing value that validation reports, never an "empty" option that looks chosen.
- Select prunes values missing from `items`. To show a saved value as unavailable, keep that item in `items` as `disabled`, say why in the helper text and block submitting until it is resolved — don't silently drop or replace it.
- With remote options, show waiting, no matches and error separately, and discard responses older than the latest query.
- Don't use `size="xs"` for app form fields; sm/md/lg are canonical.

**Figma → code**

| Figma | Code |
| --- | --- |
| `size=xs…lg` | `size` |
| `state=error` / `success` / `warning` | `validateStatus` |
| `state=disabled` | `disabled` |
| `state=readonly` | `readOnly` |
| `required=true` | `required` |

Full UX page (anatomy, states, behaviour, edge cases): [references/ux.md](references/ux.md). The same page renders in Storybook as *Molecules/Select → UX guidelines*.

## Setup

```tsx
<Select items={items} name="country">
  <Select.Label>Country</Select.Label>
  <Select.Control>
    <Select.Trigger><Select.ValueText placeholder="Choose country" /></Select.Trigger>
    <Select.ClearTrigger />
  </Select.Control>
  <Select.Positioner><Select.Content>{items.map((item) => <Select.Item item={item} key={item.value}><Select.ItemText /><Select.ItemIndicator /></Select.Item>)}</Select.Content></Select.Positioner>
</Select>
```

Supported props:

```text
items: { label, value, disabled, displayValue, icon, description, href, target, rel }[]
size: xs | sm | md | lg
validateStatus: default | error | success | warning
value/defaultValue: string[]
multiple, disabled, required, readOnly, closeOnSelect, loopFocus
name, form, onValueChange, onOpenChange, onHighlightChange
navigate: (details: { node: HTMLAnchorElement; href: string; value: string }) => void
```

## Core Patterns

### Keep Select anatomy intact

Use Label, Control, Trigger, ValueText, Positioner, Content, Item, ItemText,
and ItemIndicator.

### Use array values

Zag Select values are arrays, including single-select values.

### Use StatusText part for help/error

Use `Select.StatusText` with `validateStatus`, not external paragraphs.

### Show icons and descriptions

Set the optional `icon` and `description` on items. `Select.Item` without
children renders both, and so does `SelectTemplate`. `Select.ValueIcon` shows
the selected icon in the trigger. The icon sits on a chip tinted from its own
text colour, so one class such as `className="text-tag-purple"` recolours it.

### Build an app or workspace switch

```tsx
<Select items={apps} value={[app.value]} onValueChange={({ value }) => open(value[0])} navigate={navigate}>
  <Select.Label className="sr-only">Application</Select.Label>
  <Select.Control>
    <Select.Trigger appearance="card" collapsed={railCollapsed} tooltip={app.label}>
      <Select.ValueIcon />
      <Select.ValueText caption="Application" />
    </Select.Trigger>
  </Select.Control>
  <Select.Positioner>
    <Select.Content appearance="subtle" columns={2} footer={<LinkButton href="/apps">Manage applications</LinkButton>}>
      {/* Select.ItemGroup per section */}
    </Select.Content>
  </Select.Positioner>
</Select>
```

Give every app a destination with `href` so the option renders as a native anchor: middle-click, Ctrl/Cmd-click and the context menu then open it in a new tab. The browser follows the href on a normal activation; pass `navigate` with `{ node, href, value }` to send primary clicks and Enter through your router instead. Modified clicks and Enter shortcuts keep their native browser behavior. A disabled option drops its href.

- `Select.Trigger appearance`: `outline` (default, the form field), `ghost` (inline, no frame) or `card`. Form fields always use `outline`; the other two show no validation.
- `collapsed` leaves only the icon of a `card` trigger. The name and value stay available to assistive technology; pass `tooltip` so sighted users can read it too.
- `footer` sits outside the listbox. Tab reaches it, and choosing a link or button in it closes the popup. Never put links or buttons inside options; use the item's `href` for navigation options.
- `Select.Content appearance`: `solid` (default) or `subtle`. Use `subtle` for an app switch whose options have coloured icons.
- `columns={2}` applies from the `sm` breakpoint. Arrow keys follow the option order, not the columns.

## Common Mistakes

### HIGH Native select

Wrong:

```tsx
<select><option value="CZ">Czechia</option></select>
```

Correct:

```tsx
import { SelectTemplate } from "@techsio/ui-kit/templates/select"

<SelectTemplate label="Country" items={[{ label: "Czechia", value: "CZ" }]} />
```

Source: libs/ui/src/molecules/select.tsx

### HIGH String value

Wrong:

```tsx
<Select value="CZ" items={items} />
```

Correct:

```tsx
import { useState } from "react"
import { SelectTemplate } from "@techsio/ui-kit/templates/select"

function CountryField() {
  const [value, setValue] = useState<string[]>(["CZ"])
  return <SelectTemplate label="Country" items={[{ label: "Czechia", value: "CZ" }]}
    value={value} onValueChange={({ value }) => setValue(value)} />
}
```

Source: https://zagjs.com/components/react/select

### HIGH Inline trigger styling

Wrong:

```tsx
<Select.Trigger className="border-red-500 bg-white" />
```

Correct:

```tsx
import { SelectTemplate } from "@techsio/ui-kit/templates/select"

<SelectTemplate label="Country" items={[{ label: "Czechia", value: "CZ" }]}
  validateStatus="error" helpText="Choose a delivery country before continuing." />
```

Source: libs/ui/src/tokens/components/molecules/_select.css

## Validation Commands

```sh
rg -P -n "<select\\b|<Select\\b(?!\\.)[^>]*value=\"|<Select\\.Trigger[^>]*className=.*(border-|bg-|p-|text-)" apps
rg -U -P -n "<Select\\b(?!\\.)(?![\\s\\S]{0,700}<Select\\.Item)" apps
rg -P -n "<Select\\b(?!\\.)[^>]*validateStatus=\"(danger|invalid)\"" apps
```

## Field contracts

`Select` itself is the root; there is no `Select.Root`. All supported Zag props
(including `open`, `defaultOpen`, `dir`, `positioning` and `ids`) are forwarded.
Trigger event handlers are composed with Zag's handlers. Typeahead searches the
visible string label; provide `displayValue` for a rich ReactNode label.
`ValueText` honors both static children and render functions, and otherwise
shows every selected label separated by commas. The hidden select submits values,
not labels.

Use `Select.StatusText` for help and validation. Each mounted message gets its
own stable ID; the trigger merges caller descriptions with every mounted message
and links error messages with `aria-errormessage`. State icons remain enabled.

`readOnly` keeps the trigger focusable, its text selectable and its form value
intact. It suppresses opening (including `open`/`defaultOpen`), clear and chevron
affordances and all selection changes. Disabled takes precedence. Canonical sizes
are sm/md/lg (default md); xs remains a compatibility alias, not a canonical size.

`SelectTemplate` also accepts `helpText` and `triggerProps` for accessible naming
and caller descriptions. Its `valueText` supports a static summary or render
function. Visual/API changes need a Figma-sync handoff once this pass stabilizes.

## Authoritative collection updates

`items` is the complete authoritative collection, not a filtered page. Removing
values prunes the effective selection without choosing a replacement, shows the
placeholder when empty, and updates native submission/required validity together.
Uncontrolled fields update themselves and emit `onValueChange` once; controlled
fields emit the same correction request and safely render/submit the available
subset until their owner applies it. Keep the full collection while loading if
selections must survive a partial fetch. Renames/reordering refresh labels;
becoming disabled retains an existing selection and its submission. Removed or
disabled highlights clear. The native single-select has an explicit empty option.
Trigger, Content and Item callbacks run consumer-first; `preventDefault()` cancels
the machine action, while observational callbacks leave keyboard behavior intact.

## Silent native form reset

Native form reset calls no value-change callbacks and dispatches no native
`input` or `change` events. Uncontrolled controls silently restore their default;
controlled controls keep the latest parent value and re-sync visible text, native
value and FormData. Handle the form's `onReset` to intentionally change parent
state. Canceled resets change nothing. React's value tracker is re-synced after
restoration, so the next identical user edit notifies exactly once. Reset does
not move focus.

Triggers share the growing control geometry, matching Button, Input and
Combobox outer heights at every size.
