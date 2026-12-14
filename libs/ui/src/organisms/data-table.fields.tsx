/**
 * DataTable field registry — column-type driven filter and editor controls.
 *
 * A column declares `meta.type` (`string | int | number | boolean | enum |
 * multiEnum | date | dateRange | custom`) and DataTable renders the matching
 * ui-kit control in both the header filter row and the inline row editor, all
 * at `size={size}`. Anything non-standard uses the per-column escape hatches
 * `meta.renderFilter` / `meta.renderEditor`, or the table-wide
 * `filterRenderers` / `editorRenderers` overrides.
 *
 * The kit has no date-picker component yet, so date fields use the native
 * `Input type="date"` / `datetime-local`; swapping in a real picker later only
 * touches this file.
 */
import type { RowData } from "@tanstack/react-table"
import { createContext, useContext } from "react"
import type { ReactNode } from "react"

import { ActionIcon } from "../atoms/action-icon"
import { Input } from "../atoms/input"
import { NumericInput } from "../atoms/numeric-input"
import { enUiMessages } from "../messages/ui-messages"
import type { DataTableMessages } from "../messages/ui-messages"
import { Combobox } from "../molecules/combobox"
import { Menu } from "../molecules/menu"
import { Select } from "../molecules/select"
import type { SelectItem } from "../molecules/select"
import { Switch } from "../molecules/switch"
import type { Column, DataTableFilterOperator, Row } from "./data-table.helpers"

export type DataTableColumnType =
  | "string"
  | "int"
  | "number"
  | "boolean"
  | "enum"
  | "multiEnum"
  | "date"
  | "datetime"
  | "time"
  | "dateRange"
  | "custom"

/** Control size scale shared by the table and every nested form control. */
export type DataTableControlSize = "sm" | "md" | "lg"

export type DataTableOption = { label: string; value: string }

/* ── Filter value shapes (per column type) ───────────────────────────────── */

export type TextFilterValue = { operator?: string; value?: string }
export type NumberFilterValue = {
  operator?: string
  value?: string
  to?: string
}
export type BooleanFilterValue = { value?: boolean }
export type EnumFilterValue = { values?: string[] }
export type DateRangeFilterValue = { from?: string; to?: string }

export type DataTableFilterValue =
  | TextFilterValue
  | NumberFilterValue
  | BooleanFilterValue
  | EnumFilterValue
  | DateRangeFilterValue

/* ── Render contexts (public — consumers implement these for custom types) ── */

export type DataTableFilterContext<T extends RowData = RowData> = {
  column: Column<T, unknown>
  /** The table's own `translations.operatorLabels`, keyed by operator; the full set is in `messages`. */
  operatorLabels?: Partial<Record<string, string>>
  /** Localised control text. DataTable passes the merged catalog; English without it. */
  messages?: DataTableMessages
  type: DataTableColumnType
  value: DataTableFilterValue | undefined
  setValue: (value: DataTableFilterValue | undefined) => void
  /** True while an inline edit locks the table's filter controls. */
  disabled: boolean
  size: DataTableControlSize
  options: DataTableOption[]
}

export type DataTableEditorContext<T extends RowData = RowData> = {
  row: Row<T>
  /** Id of the element rendering `error`, for `aria-describedby`. */
  errorId?: string
  column: Column<T, unknown>
  type: DataTableColumnType
  value: unknown
  setValue: (value: unknown) => void
  disabled: boolean
  size: DataTableControlSize
  options: DataTableOption[]
  /** Validation message for this field, if the last commit attempt failed. */
  error?: string
  /** Localised control text. DataTable passes the merged catalog; English without it. */
  messages?: DataTableMessages
  /** Commit the whole row (e.g. on Enter). */
  commit: () => void
  /** Discard the row draft (e.g. on Escape). */
  cancel: () => void
}

export type DataTableFilterRenderer<T extends RowData = RowData> = (
  ctx: DataTableFilterContext<T>
) => ReactNode
export type DataTableEditorRenderer<T extends RowData = RowData> = (
  ctx: DataTableEditorContext<T>
) => ReactNode

/* ── Shared helpers ──────────────────────────────────────────────────────── */

/** Treats `null`, `undefined` and `""` alike — shared with the conditional filter. */
export const isBlank = (v: unknown) => v == null || v === ""

/**
 * The operators a text column offers, in menu order. This is the single list:
 * the typed filter row renders it, the conditional (operator-based) filter
 * imports it through `data-table.helpers`, and `matchText` below handles every
 * entry. Adding one here without a branch in `matchText` makes that operator
 * fall through to "contains".
 */
export const TEXT_FILTER_OPERATORS: {
  label: string
  value: DataTableFilterOperator
}[] = [
  { label: "Contains", value: "contains" },
  { label: "Does not contain", value: "notContains" },
  { label: "Equals", value: "equals" },
  { label: "Does not equal", value: "notEquals" },
  { label: "Starts with", value: "startsWith" },
  { label: "Ends with", value: "endsWith" },
  { label: "Is empty", value: "empty" },
  { label: "Is not empty", value: "notEmpty" },
]

/** Same contract as `TEXT_FILTER_OPERATORS`, for numeric columns. */
export const NUMBER_FILTER_OPERATORS: {
  label: string
  value: DataTableFilterOperator
}[] = [
  { label: "=", value: "equals" },
  { label: "≠", value: "notEquals" },
  { label: ">", value: "gt" },
  { label: "≥", value: "gte" },
  { label: "<", value: "lt" },
  { label: "≤", value: "lte" },
  { label: "Between", value: "between" },
  { label: "Is empty", value: "empty" },
  { label: "Is not empty", value: "notEmpty" },
]

const TEXT_OPS: DataTableOption[] = TEXT_FILTER_OPERATORS

/** Number operators named by the catalog's `numberOperatorLabels` (symbols in English). */
function numberOperatorOptions(
  labels: Partial<Record<string, string>>
): DataTableOption[] {
  return NUMBER_FILTER_OPERATORS.map((o) => ({
    ...o,
    label: labels[o.value] ?? o.label,
  }))
}

const booleanFilterItems = (t: DataTableMessages): SelectItem[] => [
  { label: t.filterAllLabel, value: "" },
  { label: t.booleanTrueLabel, value: "true" },
  { label: t.booleanFalseLabel, value: "false" },
]

const HHMM_RE = /^(\d{1,2}):(\d{2})/

const toSelectItems = (options: DataTableOption[]): SelectItem[] =>
  options.map((o) => ({ label: o.label, value: o.value }))

/** Human-readable column name for generated aria-labels: string header, else id. */
export function columnLabel<T extends RowData>(column: Column<T, unknown>) {
  const header = column.columnDef.header
  return typeof header === "string" && header ? header : column.id
}

/** Single-value Select used for operators / enums / booleans. */
/**
 * The single-value `Select` every DataTable control uses — filter dropdowns,
 * the inline editor and the footer's page-size picker. `value: undefined`
 * leaves it uncontrolled; `invalid` is what the editor uses to show a failed
 * field.
 */
/**
 * `Select`'s trigger sizes to its selected label, so a filter or editor whose
 * value changes shape between options (`"All"` vs. `"Administrator"`) resizes
 * its own table cell on every change — which reflows the column, and with it
 * the whole table.
 *
 * `ch` is defined as the width of the font's `"0"` glyph, not an average
 * character — proportional fonts render `"W"` two to three times wider than
 * `"i"`, so a same-length label can legitimately need more room than the
 * `ch` count alone predicts. Measured against this control's own font
 * (`Admin`/`Editor`/`Viewer` at the `sm` size), the actual chrome — icon,
 * gaps, padding, border — plus that per-glyph variance came out to roughly
 * double a naive "length + a little slack" estimate; `+ 7` is that margin
 * with headroom, not `+ 4`.
 */
function selectMinWidthCh(items: SelectItem[], placeholder?: string): string {
  const longest = items.reduce(
    (max, item) => Math.max(max, String(item.label ?? item.value).length),
    placeholder?.length ?? 0
  )
  return `${longest + 7}ch`
}

/**
 * The `table-layout` of the table a field renders in. Under `"fixed"` the
 * declared column widths are exact and content cannot reflow a column, so the
 * width reservation above is unnecessary — and harmful, because a reservation
 * wider than the column overflows into its neighbour. Fields outside a table
 * (the page-size select) see the default `"auto"`.
 */
export const FieldTableLayoutContext = createContext<"auto" | "fixed">("auto")

export function FieldSelect({
  items,
  value,
  ariaLabel,
  placeholder,
  disabled,
  readOnly,
  size = "sm",
  invalid,
  error,
  errorId,
  onChange,
}: {
  items: SelectItem[]
  value?: string
  ariaLabel?: string
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
  size?: DataTableControlSize
  invalid?: boolean
  error?: string
  errorId?: string
  onChange: (value: string) => void
}) {
  const tableLayout = useContext(FieldTableLayoutContext)
  return (
    <div
      className={tableLayout === "fixed" ? "w-full min-w-0" : undefined}
      style={
        tableLayout === "fixed"
          ? undefined
          : { minWidth: selectMinWidthCh(items, placeholder) }
      }
    >
      <Select
        disabled={disabled}
        items={items}
        onValueChange={(d) => onChange(d.value[0] ?? "")}
        readOnly={readOnly}
        size={size}
        validateStatus={invalid ? "error" : "default"}
        value={value === undefined ? undefined : [value]}
      >
        <Select.Control>
          {/*
           * The name goes on the trigger, not on `Select`: the root
           * destructures a closed prop list with no rest spread, so an
           * `aria-label` there is silently dropped (hyphenated JSX
           * attributes skip TS excess-property checks, so nothing flags
           * it). `Select.Trigger` spreads rest props onto the focusable
           * button, which is what assistive tech actually reads.
           */}
          <Select.Trigger aria-label={ariaLabel}>
            <Select.ValueText placeholder={placeholder} />
          </Select.Trigger>
        </Select.Control>
        {error ? (
          <Select.StatusText id={errorId} status="error">
            {error}
          </Select.StatusText>
        ) : null}
        <Select.Positioner>
          {/*
           * The listbox takes the same name as the trigger. Zag's content
           * points `aria-labelledby` at a label this field never renders, so
           * the dangling reference falls through to `aria-label`.
           */}
          <Select.Content aria-label={ariaLabel}>
            {items.map((item) => (
              <Select.Item item={item} key={item.value}>
                <Select.ItemText />
                <Select.ItemIndicator />
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Positioner>
      </Select>
    </div>
  )
}

/**
 * Operator picker for the filter row. An icon button rather than a full Select,
 * so the value control gets the width and the header stays compact.
 */
function FilterConditionMenu({
  operators,
  operatorLabels,
  value,
  onChange,
  disabled,
  size,
  columnName,
  messages,
}: {
  operators: DataTableOption[]
  operatorLabels?: Partial<Record<string, string>>
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  size: DataTableControlSize
  columnName: string
  messages: DataTableMessages
}) {
  const labelled = operators.map((o) => ({
    ...o,
    label: operatorLabels?.[o.value] ?? o.label,
  }))
  const active = labelled.find((o) => o.value === value)
  return (
    <Menu
      aria-label={messages.filterConditionLabel(columnName)}
      customTrigger={
        <ActionIcon
          aria-label={messages.filterConditionValueLabel({
            column: columnName,
            condition: active?.label ?? value,
          })}
          disabled={disabled}
          icon="icon-[mdi--filter-variant]"
          severity="neutral"
          size={size}
        />
      }
      items={labelled.map((o) => ({
        type: "radio" as const,
        value: o.value,
        label: o.label,
        name: `filter-operator-${columnName}`,
        checked: o.value === value,
      }))}
      onSelect={(d) => onChange(d.value)}
      size={size}
    />
  )
}

/* ── Default FILTER renderers, keyed by column type ──────────────────────── */

export const DEFAULT_FILTER_RENDERERS: Record<
  DataTableColumnType,
  DataTableFilterRenderer
> = {
  string: ({
    column,
    value,
    setValue,
    disabled,
    size,
    operatorLabels: ownOperatorLabels,
    messages: providedMessages,
  }) => {
    const messages = providedMessages ?? enUiMessages.dataTable
    // DataTable resolves the catalog and its own labels into `messages`; a hand-built context
    // without `messages` names conditions by `operatorLabels`, as before.
    const operatorLabels = providedMessages
      ? providedMessages.operatorLabels
      : ownOperatorLabels
    const v = (value ?? {}) as TextFilterValue
    const operator = v.operator ?? "contains"
    const activeLabel =
      operatorLabels?.[operator] ??
      TEXT_OPS.find((o) => o.value === operator)?.label
    const needsValue = operator !== "empty" && operator !== "notEmpty"
    return (
      <>
        <Input
          aria-label={messages.filterValueLabel(columnLabel(column))}
          className="flex-1"
          disabled={disabled || !needsValue}
          onChange={(e) => setValue({ ...v, operator, value: e.target.value })}
          placeholder={
            needsValue ? messages.filterValuePlaceholder : activeLabel
          }
          size={size}
          value={needsValue ? (v.value ?? "") : ""}
        />
        <FilterConditionMenu
          columnName={columnLabel(column)}
          disabled={disabled}
          messages={messages}
          onChange={(op) => setValue({ ...v, operator: op })}
          operatorLabels={operatorLabels}
          operators={TEXT_OPS}
          size={size}
          value={operator}
        />
      </>
    )
  },

  int: (ctx) => DEFAULT_FILTER_RENDERERS.number(ctx),

  number: ({
    column,
    value,
    setValue,
    disabled,
    size,
    operatorLabels,
    messages: providedMessages,
  }) => {
    const messages = providedMessages ?? enUiMessages.dataTable
    const v = (value ?? {}) as NumberFilterValue
    const operator = v.operator ?? "equals"
    /* `empty` / `notEmpty` test the cell, not a typed number. Leaving the input
     * live would show a constraint that `matchNumber` ignores — the string
     * filter has always gated it this way. */
    const needsValue = operator !== "empty" && operator !== "notEmpty"
    // DataTable resolves number labels into `messages`; its `operatorLabels` name text
    // conditions. A hand-built context without `messages` keeps naming numbers by `operatorLabels`.
    const numberOps = numberOperatorOptions(
      providedMessages
        ? providedMessages.numberOperatorLabels
        : { ...messages.numberOperatorLabels, ...operatorLabels }
    )
    const activeLabel = numberOps.find((o) => o.value === operator)?.label
    let valuePlaceholder = activeLabel
    if (needsValue) {
      valuePlaceholder =
        operator === "between"
          ? messages.filterFromPlaceholder
          : messages.filterValuePlaceholder
    }
    return (
      <>
        <Input
          aria-label={messages.filterValueLabel(columnLabel(column))}
          className="flex-1"
          disabled={disabled || !needsValue}
          onChange={(e) => setValue({ ...v, operator, value: e.target.value })}
          placeholder={valuePlaceholder}
          size={size}
          type={needsValue ? "number" : "text"}
          value={needsValue ? (v.value ?? "") : ""}
        />
        {operator === "between" && (
          <Input
            aria-label={messages.filterUpperBoundLabel(columnLabel(column))}
            className="flex-1"
            disabled={disabled}
            onChange={(e) => setValue({ ...v, operator, to: e.target.value })}
            placeholder={messages.filterToPlaceholder}
            size={size}
            type="number"
            value={v.to ?? ""}
          />
        )}
        <FilterConditionMenu
          columnName={columnLabel(column)}
          disabled={disabled}
          messages={messages}
          // Leaving `between` drops the upper bound: `matchNumber` ignores it
          // for every other operator, so keeping it would only resurface a
          // stale "To" value if the user came back to `between`.
          onChange={(op) =>
            setValue(
              op === "between"
                ? { ...v, operator: op }
                : { operator: op, value: v.value }
            )
          }
          operators={numberOps}
          size={size}
          value={operator}
        />
      </>
    )
  },

  boolean: ({
    column,
    value,
    setValue,
    disabled,
    size,
    messages = enUiMessages.dataTable,
  }) => {
    const v = (value ?? {}) as BooleanFilterValue
    const current = v.value === undefined ? "" : String(v.value)
    return (
      <FieldSelect
        ariaLabel={messages.filterLabel(columnLabel(column))}
        disabled={disabled}
        items={booleanFilterItems(messages)}
        onChange={(next) =>
          setValue(next === "" ? undefined : { value: next === "true" })
        }
        placeholder={messages.filterAllLabel}
        size={size}
        value={current}
      />
    )
  },

  enum: ({
    column,
    value,
    setValue,
    disabled,
    options,
    size,
    messages = enUiMessages.dataTable,
  }) => {
    const v = (value ?? {}) as EnumFilterValue
    const current = v.values?.[0] ?? ""
    return (
      <FieldSelect
        ariaLabel={messages.filterLabel(columnLabel(column))}
        disabled={disabled}
        items={[
          { label: messages.filterAllLabel, value: "" },
          ...toSelectItems(options),
        ]}
        onChange={(next) => setValue(next ? { values: [next] } : undefined)}
        placeholder={messages.filterAllLabel}
        size={size}
        value={current}
      />
    )
  },

  multiEnum: ({
    column,
    value,
    setValue,
    disabled,
    options,
    size,
    messages = enUiMessages.dataTable,
  }) => {
    const v = (value ?? {}) as EnumFilterValue
    return (
      <Combobox
        disabled={disabled}
        // `options` passed straight through, not re-mapped: `Combobox`
        // mirrors `items` into state and resets it on identity change, so a
        // fresh array each render snapped the dropdown back to the unfiltered
        // list on any unrelated re-render while the user was mid-typing.
        // `DataTableOption` already satisfies `ComboboxItem`.
        items={options}
        multiple
        onChange={(next) => {
          const arr = Array.isArray(next) ? next : [next].filter(Boolean)
          setValue(arr.length ? { values: arr as string[] } : undefined)
        }}
        placeholder={messages.filterLabel(columnLabel(column))}
        size={size}
        value={v.values ?? []}
      />
    )
  },

  date: ({
    column,
    value,
    setValue,
    disabled,
    size,
    messages = enUiMessages.dataTable,
  }) => {
    const v = (value ?? {}) as DateRangeFilterValue
    return (
      <Input
        aria-label={messages.filterLabel(columnLabel(column))}
        disabled={disabled}
        onChange={(e) =>
          setValue(
            e.target.value
              ? { from: e.target.value, to: e.target.value }
              : undefined
          )
        }
        size={size}
        type="date"
        value={v.from ?? ""}
      />
    )
  },

  // Sets only `from`, so a single picked instant filters "at or after" rather
  // than an exact match — a datetime-local value has minute precision while the
  // cell usually carries seconds, and an equality filter would match nothing.
  datetime: ({
    column,
    value,
    setValue,
    disabled,
    size,
    messages = enUiMessages.dataTable,
  }) => {
    const v = (value ?? {}) as DateRangeFilterValue
    return (
      <Input
        aria-label={messages.filterLabel(columnLabel(column))}
        disabled={disabled}
        onChange={(e) =>
          setValue(e.target.value ? { from: e.target.value } : undefined)
        }
        size={size}
        type="datetime-local"
        value={v.from ?? ""}
      />
    )
  },

  // Time-only: compared as minutes-since-midnight, so it filters a "start/end"
  // window independently of any date part.
  time: ({
    column,
    value,
    setValue,
    disabled,
    size,
    messages = enUiMessages.dataTable,
  }) => {
    const v = (value ?? {}) as DateRangeFilterValue
    const patch = (next: DateRangeFilterValue) =>
      setValue(next.from || next.to ? next : undefined)
    return (
      <>
        <Input
          aria-label={messages.filterFromLabel(columnLabel(column))}
          disabled={disabled}
          onChange={(e) => patch({ ...v, from: e.target.value })}
          size={size}
          type="time"
          value={v.from ?? ""}
        />
        <Input
          aria-label={messages.filterToLabel(columnLabel(column))}
          disabled={disabled}
          onChange={(e) => patch({ ...v, to: e.target.value })}
          size={size}
          type="time"
          value={v.to ?? ""}
        />
      </>
    )
  },

  dateRange: ({
    column,
    value,
    setValue,
    disabled,
    size,
    messages = enUiMessages.dataTable,
  }) => {
    const v = (value ?? {}) as DateRangeFilterValue
    const patch = (next: DateRangeFilterValue) =>
      setValue(next.from || next.to ? next : undefined)
    return (
      <>
        <Input
          aria-label={messages.filterFromLabel(columnLabel(column))}
          disabled={disabled}
          onChange={(e) => patch({ ...v, from: e.target.value })}
          size={size}
          type="date"
          value={v.from ?? ""}
        />
        <Input
          aria-label={messages.filterToLabel(columnLabel(column))}
          disabled={disabled}
          // Guard the classic from > to mistake at the control level.
          min={v.from || undefined}
          onChange={(e) => patch({ ...v, to: e.target.value })}
          size={size}
          type="date"
          value={v.to ?? ""}
        />
      </>
    )
  },

  // Non-standard columns must supply meta.renderFilter; rendering nothing keeps
  // the filter row aligned instead of guessing a control.
  custom: () => null,
}

/* ── Default EDITOR renderers, keyed by column type ──────────────────────── */

const editorKeyHandlers = (commit: () => void, cancel: () => void) => ({
  onKeyDown: (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault()
      commit()
    } else if (e.key === "Escape") {
      e.preventDefault()
      cancel()
    }
  },
})

/**
 * The `date`, `datetime` and `time` editors are the same native-`Input`
 * control differing only in its `type`, so they share one factory — a fix to
 * the keyboard handling or ARIA wiring lands on all three instead of two of
 * them plus whichever was forgotten.
 */
function dateLikeEditor(
  inputType: "date" | "datetime-local" | "time"
): DataTableEditorRenderer {
  return ({
    column,
    value,
    setValue,
    disabled,
    error,
    commit,
    cancel,
    size,
    errorId,
    messages = enUiMessages.dataTable,
  }) => (
    <Input
      aria-describedby={error ? errorId : undefined}
      aria-errormessage={error ? errorId : undefined}
      aria-invalid={error ? true : undefined}
      aria-label={messages.editCellLabel(columnLabel(column))}
      disabled={disabled}
      onChange={(e) => setValue(e.target.value)}
      size={size}
      type={inputType}
      value={(value as string) ?? ""}
      {...editorKeyHandlers(commit, cancel)}
    />
  )
}

export const DEFAULT_EDITOR_RENDERERS: Record<
  DataTableColumnType,
  DataTableEditorRenderer
> = {
  string: ({
    column,
    value,
    setValue,
    disabled,
    error,
    commit,
    cancel,
    size,
    errorId,
    messages = enUiMessages.dataTable,
  }) => (
    <Input
      aria-describedby={error ? errorId : undefined}
      aria-errormessage={error ? errorId : undefined}
      aria-invalid={error ? true : undefined}
      aria-label={messages.editCellLabel(columnLabel(column))}
      disabled={disabled}
      onChange={(e) => setValue(e.target.value)}
      size={size}
      value={(value as string) ?? ""}
      {...editorKeyHandlers(commit, cancel)}
    />
  ),

  int: (ctx) => DEFAULT_EDITOR_RENDERERS.number(ctx),

  number: ({
    column,
    value,
    setValue,
    disabled,
    commit,
    cancel,
    size,
    error,
    errorId,
    messages = enUiMessages.dataTable,
  }) => (
    /*
     * `NumericInput` is a compound component whose root renders only its
     * children — self-closing it produces an empty div with no field to type
     * into. The label/validation wiring belongs on `.Input` (which spreads
     * rest props onto the real `<input>`); `describedBy` and `invalid` are
     * the root's own props and reach the input through context.
     */
    <NumericInput
      describedBy={error ? errorId : undefined}
      disabled={disabled}
      invalid={!!error}
      // Clearing the field emits `valueAsNumber: NaN`. Storing that would
      // render the literal text "NaN" in the input, and slip past `required`
      // (NaN is neither null nor ""), handing the consumer NaN on commit.
      // An empty numeric field means "no value".
      onChange={(next) => setValue(Number.isNaN(next) ? undefined : next)}
      size={size}
      value={
        typeof value === "number" && !Number.isNaN(value) ? value : undefined
      }
      /*
       * Commit/cancel keys live on the root, not on `.Input`. `.Input`
       * renders `<Input {...api.getInputProps()} {...props} />` — props
       * last — so an `onKeyDown` there replaces Zag's outright, silently
       * killing ArrowUp/ArrowDown stepping and Home/End. The root has no
       * keydown of its own, and keydown bubbles, so Zag's input handler
       * runs first and Enter/Escape still reach this one.
       */
      {...editorKeyHandlers(commit, cancel)}
    >
      <NumericInput.Control>
        <NumericInput.Input
          aria-errormessage={error ? errorId : undefined}
          aria-invalid={error ? true : undefined}
          aria-label={messages.editCellLabel(columnLabel(column))}
        />
        <NumericInput.TriggerContainer>
          <NumericInput.IncrementTrigger />
          <NumericInput.DecrementTrigger />
        </NumericInput.TriggerContainer>
      </NumericInput.Control>
    </NumericInput>
  ),

  // Choice widgets own their feedback so each message is associated through
  // the widget's supported compound/hidden-input API, not a wrapper div.
  boolean: ({
    column,
    value,
    setValue,
    disabled,
    error,
    size,
    messages = enUiMessages.dataTable,
  }) => (
    <Switch
      checked={Boolean(value)}
      disabled={disabled}
      helpText={error}
      onCheckedChange={setValue}
      size={size}
      validateStatus={error ? "error" : "default"}
    >
      <span className="sr-only">
        {messages.editCellLabel(columnLabel(column))}
      </span>
    </Switch>
  ),

  enum: ({
    column,
    value,
    setValue,
    disabled,
    options,
    error,
    errorId,
    size,
    messages = enUiMessages.dataTable,
  }) => (
    <FieldSelect
      ariaLabel={messages.editCellLabel(columnLabel(column))}
      disabled={disabled}
      error={error}
      errorId={errorId}
      invalid={!!error}
      items={toSelectItems(options)}
      onChange={setValue}
      size={size}
      value={(value as string) ?? ""}
    />
  ),

  multiEnum: ({
    column,
    value,
    setValue,
    disabled,
    options,
    error,
    size,
    messages = enUiMessages.dataTable,
  }) => (
    <Combobox
      aria-label={messages.editCellLabel(columnLabel(column))}
      disabled={disabled}
      helpText={error}
      // See the multiEnum filter above: re-mapping breaks `Combobox`'s
      // filtered-list state on every unrelated re-render.
      items={options}
      multiple
      onChange={(next) => setValue(Array.isArray(next) ? next : [next])}
      placeholder={messages.editCellLabel(columnLabel(column))}
      size={size}
      validateStatus={error ? "error" : "default"}
      value={(value as string[]) ?? []}
    />
  ),

  date: dateLikeEditor("date"),

  datetime: dateLikeEditor("datetime-local"),

  time: dateLikeEditor("time"),

  dateRange: ({
    column,
    value,
    setValue,
    disabled,
    error,
    errorId,
    commit,
    cancel,
    size,
    messages = enUiMessages.dataTable,
  }) => {
    const v = (value ?? {}) as { from?: string; to?: string }
    return (
      <>
        <Input
          aria-describedby={error ? errorId : undefined}
          aria-errormessage={error ? errorId : undefined}
          aria-invalid={error ? true : undefined}
          aria-label={messages.editCellFromLabel(columnLabel(column))}
          disabled={disabled}
          onChange={(e) => setValue({ ...v, from: e.target.value })}
          size={size}
          type="date"
          value={v.from ?? ""}
          {...editorKeyHandlers(commit, cancel)}
        />
        <Input
          aria-describedby={error ? errorId : undefined}
          aria-errormessage={error ? errorId : undefined}
          aria-invalid={error ? true : undefined}
          aria-label={messages.editCellToLabel(columnLabel(column))}
          disabled={disabled}
          min={v.from || undefined}
          onChange={(e) => setValue({ ...v, to: e.target.value })}
          size={size}
          type="date"
          value={v.to ?? ""}
          {...editorKeyHandlers(commit, cancel)}
        />
      </>
    )
  },

  custom: () => null,
}

/* ── Type-aware filter function ──────────────────────────────────────────── */

function matchText(cell: unknown, f: TextFilterValue) {
  const operator = f.operator ?? "contains"
  if (operator === "empty") {
    return isBlank(cell)
  }
  if (operator === "notEmpty") {
    return !isBlank(cell)
  }
  if (isBlank(f.value)) {
    return true
  }
  const text = String(cell ?? "").toLowerCase()
  const q = String(f.value).toLowerCase()
  switch (operator) {
    case "equals": {
      return text === q
    }
    case "notEquals": {
      return text !== q
    }
    case "notContains": {
      return !text.includes(q)
    }
    case "startsWith": {
      return text.startsWith(q)
    }
    case "endsWith": {
      return text.endsWith(q)
    }
    default: {
      return text.includes(q)
    }
  }
}

/** The `between` arm of `matchNumber`, split out to keep either half legible. */
/**
 * Exported so `evaluateCondition` (data-table.helpers.ts) can share this
 * exact bounds logic for its own `between` operator instead of keeping a
 * second hand-copied implementation that could silently diverge from this
 * one on an edge case (e.g. inclusive/exclusive bounds).
 */
export function matchBetween(
  n: number,
  cellHasNoNumber: boolean,
  f: NumberFilterValue
) {
  let lo = Number(f.value)
  let hi = Number(f.to)
  const hasLo = !(isBlank(f.value) || Number.isNaN(lo))
  const hasHi = !(isBlank(f.to) || Number.isNaN(hi))
  if (!(hasLo || hasHi)) {
    return true
  }
  if (cellHasNoNumber) {
    return false
  }
  // Both bounds typed but in the wrong order (e.g. "From" edited after "To"
  // without clearing it first) would otherwise reject every value: nothing is
  // both >= 100 and <= 10. Read as an unordered interval instead of a
  // silently-empty table.
  if (hasLo && hasHi && lo > hi) {
    ;[lo, hi] = [hi, lo]
  }
  if (hasLo && n < lo) {
    return false
  }
  return !(hasHi && n > hi)
}

function matchNumber(cell: unknown, f: NumberFilterValue) {
  const operator = f.operator ?? "equals"
  // Blankness is a property of the cell, not of the filter value, so these two
  // are answered before the "no value typed yet" short-circuit below.
  if (operator === "empty") {
    return isBlank(cell)
  }
  if (operator === "notEmpty") {
    return !isBlank(cell)
  }
  const n = Number(cell)
  /* `Number(null)` and `Number("")` are both 0, so without this a blank cell
   * would satisfy `equals 0`, `lt 5`, `lte 0` and friends. A cell with no
   * number in it satisfies no numeric comparison — but only once the filter is
   * actually constraining something, which is why each branch below returns
   * early when no bound has been typed yet. */
  const cellHasNoNumber = isBlank(cell) || Number.isNaN(n)

  if (operator === "between") {
    return matchBetween(n, cellHasNoNumber, f)
  }
  if (isBlank(f.value)) {
    return true
  }
  const target = Number(f.value)
  if (Number.isNaN(target)) {
    return true
  }
  // A cell with no number in it satisfies no *positive* numeric comparison,
  // but it does satisfy a negative one: a blank cell is trivially "not 5", and
  // dropping it made `≠` hide rows that plainly do not equal the target. The
  // text matcher already reads this way — `notContains` keeps blank cells — so
  // excluding them here made the same filter behave oppositely on a string and
  // a number column.
  if (operator === "notEquals") {
    return cellHasNoNumber || n !== target
  }
  if (cellHasNoNumber) {
    return false
  }
  switch (operator) {
    case "gt": {
      return n > target
    }
    case "gte": {
      return n >= target
    }
    case "lt": {
      return n < target
    }
    case "lte": {
      return n <= target
    }
    default: {
      return n === target
    }
  }
}

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/

/**
 * Parse to a timestamp, reading a bare `YYYY-MM-DD` as *local* midnight.
 *
 * ECMAScript parses a date-only string as UTC but a zoneless date-time
 * (`2024-01-01T20:00:00`) as local, so comparing the two directly mixes
 * frames of reference. West of UTC that silently excluded rows from the day
 * they belong to: in UTC-5, a cell at 20:00 on Jan 1 resolves to Jan 2
 * 01:00Z and falls outside a "Jan 1" filter's UTC window. Appending a time
 * puts both sides on the same local clock.
 */
const time = (v: unknown) => {
  const raw = String(v)
  const t = new Date(DATE_ONLY_RE.test(raw) ? `${raw}T00:00:00` : raw).getTime()
  return Number.isNaN(t) ? undefined : t
}

/**
 * An inclusive upper bound as a timestamp.
 *
 * A date-*only* bound ("2024-06-01") means the whole of that day, so it runs
 * to 23:59:59.999. A bound that carries a time ("2024-06-01T20:00") means
 * that instant and must not be widened — extending it unconditionally turned
 * a `datetime` filter into a rolling ~24-hour window.
 */
const endOfBound = (v: unknown): number | undefined => {
  const t = time(v)
  if (t === undefined) {
    return
  }
  if (!DATE_ONLY_RE.test(String(v))) {
    return t
  }
  const nextMidnight = new Date(t)
  nextMidnight.setDate(nextMidnight.getDate() + 1)
  return nextMidnight.getTime() - 1
}

/** True when the cell's own {from,to} interval overlaps the filter interval. */
function matchRangeOverlap(
  cell: { from?: unknown; to?: unknown },
  f: DateRangeFilterValue
) {
  const cellFrom = time(cell.from) ?? Number.NEGATIVE_INFINITY
  const cellTo = cell.to
    ? (endOfBound(cell.to) ?? Number.POSITIVE_INFINITY)
    : Number.POSITIVE_INFINITY
  const filterFrom = f.from
    ? (time(f.from) ?? Number.NEGATIVE_INFINITY)
    : Number.NEGATIVE_INFINITY
  const filterTo = f.to
    ? (endOfBound(f.to) ?? Number.POSITIVE_INFINITY)
    : Number.POSITIVE_INFINITY
  return cellFrom <= filterTo && cellTo >= filterFrom
}

function matchDateRange(cell: unknown, f: DateRangeFilterValue) {
  // Clearing a date input leaves `{ from: "" }` behind rather than dropping the
  // filter value, so "is anything constrained?" has to be asked before "is the
  // cell blank?" — otherwise an empty filter still hides every row with no
  // date. Same rule `matchNumber` follows.
  if (isBlank(f.from) && isBlank(f.to)) {
    return true
  }
  if (isBlank(cell)) {
    return false
  }
  // A dateRange column stores {from,to} per cell — compare interval overlap.
  if (typeof cell === "object" && ("from" in cell || "to" in cell)) {
    return matchRangeOverlap(cell as { from?: unknown; to?: unknown }, f)
  }
  // Via `time`, so a date-only bound is read as local midnight and lands in
  // the same frame of reference as a zoneless cell timestamp.
  const t = time(cell)
  if (t === undefined) {
    return false
  }
  return withinDateBounds(t, f)
}

/**
 * Inclusive `[from, to]` test for a single timestamp. `to` extends to the end
 * of its day so a single-day range matches that whole day.
 */
function withinDateBounds(t: number, f: DateRangeFilterValue): boolean {
  const from = f.from ? time(f.from) : undefined
  if (from !== undefined && t < from) {
    return false
  }
  const to = f.to ? endOfBound(f.to) : undefined
  return !(to !== undefined && t > to)
}

/** Minutes since midnight from "HH:mm", an ISO datetime, or a Date. */
function toMinutes(value: unknown): number | undefined {
  if (isBlank(value)) {
    return
  }
  const s = String(value)
  const hhmm = s.match(HHMM_RE)
  if (hhmm) {
    return Number(hhmm[1]) * 60 + Number(hhmm[2])
  }
  const d = new Date(s)
  return Number.isNaN(d.getTime())
    ? undefined
    : d.getHours() * 60 + d.getMinutes()
}

function matchTime(cell: unknown, f: DateRangeFilterValue) {
  const from = toMinutes(f.from)
  const to = toMinutes(f.to)
  // No bound set means no constraint — see `matchDateRange`.
  if (from === undefined && to === undefined) {
    return true
  }
  const t = toMinutes(cell)
  if (t === undefined) {
    return false
  }
  // An inverted window (22:00 → 06:00) is read as crossing midnight.
  if (from !== undefined && to !== undefined && from > to) {
    return t >= from || t <= to
  }
  if (from !== undefined && t < from) {
    return false
  }
  if (to !== undefined && t > to) {
    return false
  }
  return true
}

/**
 * Filter function that dispatches on the column's declared `meta.type`.
 * Reached through `filterFn: "typed"`, which `applyColumnDefaults` puts on
 * every column that does not name its own.
 */
/**
 * Coerce a bare filter value into the object shape the matchers expect.
 *
 * DataTable's own controls always write objects, but `filterFn: "typed"` is
 * applied to every column that does not name one — so a consumer using the
 * plain TanStack API (`column.setFilterValue("Ada")`, or a controlled
 * `columnFilters={[{ id, value: "Ada" }]}`) reached a matcher that read
 * `.operator`/`.value` off a string, found `undefined`, and returned `true`
 * for every row. The filter was stored and looked active while matching
 * everything — a silent no-op rather than an error.
 *
 * Every type is coerced — an earlier version exempted the date/time types on
 * the grounds that a single value is ambiguous, but "leave it alone" is not
 * an escape from the problem: `matchDateRange`/`matchTime` read only
 * `from`/`to`, so an untouched string still reads as "no bounds" and matches
 * every row. A lone value is therefore read as a closed range on itself,
 * which those matchers already handle exactly right: for a date that is the
 * whole of that day (the `to` bound extends to end-of-day), and for a time
 * that single minute.
 */
function normalizeFilterValue(
  type: DataTableColumnType,
  filterValue: DataTableFilterValue
): DataTableFilterValue {
  // Arrays first: `typeof [] === "object"`, so bailing out on that check
  // let `setFilterValue(["react"])` through untouched, the matcher read
  // `values` as undefined, and every row matched — reproducing the exact
  // silent no-op this function exists to prevent. An array is an
  // unambiguous `values` list for the enum types.
  if (Array.isArray(filterValue)) {
    return { values: filterValue.map(String) }
  }
  if (typeof filterValue === "object") {
    return filterValue
  }
  if (type === "enum" || type === "multiEnum") {
    return { values: [String(filterValue)] }
  }
  if (type === "boolean") {
    // Parsed, not coerced: every non-empty string is truthy, so `Boolean()`
    // turned `setFilterValue("false")` — the natural shape from a <select>,
    // a URL query param or restored state — into a filter for `true`,
    // showing exactly the rows the user asked to exclude.
    return { value: filterValue === true || filterValue === "true" }
  }
  if (
    type === "date" ||
    type === "datetime" ||
    type === "dateRange" ||
    type === "time"
  ) {
    // A closed range on the single value — see the note above.
    const bound = String(filterValue)
    return { from: bound, to: bound }
  }
  return { value: String(filterValue) }
}

export function typedFilterMatch(
  type: DataTableColumnType,
  cell: unknown,
  rawFilterValue: DataTableFilterValue
): boolean {
  if (rawFilterValue == null) {
    return true
  }
  const filterValue = normalizeFilterValue(type, rawFilterValue)
  switch (type) {
    case "boolean": {
      const f = filterValue as BooleanFilterValue
      return f.value === undefined ? true : Boolean(cell) === f.value
    }
    case "enum": {
      const f = filterValue as EnumFilterValue
      return f.values?.length ? f.values.includes(String(cell)) : true
    }
    case "multiEnum": {
      const f = filterValue as EnumFilterValue
      if (!f.values?.length) {
        return true
      }
      const arr = Array.isArray(cell) ? cell.map(String) : [String(cell)]
      return f.values.some((v) => arr.includes(v))
    }
    case "int":
    case "number": {
      return matchNumber(cell, filterValue as NumberFilterValue)
    }
    case "time": {
      return matchTime(cell, filterValue as DateRangeFilterValue)
    }
    case "date":
    case "datetime":
    case "dateRange": {
      return matchDateRange(cell, filterValue as DateRangeFilterValue)
    }
    case "custom": {
      // A `"custom"` column supplies its own `renderFilter`, so the shape of
      // its filter value is whatever that control writes — the operator-based
      // `{ operator, value, to }` object in `CustomFilterTemplate`, or
      // anything else a consumer invents. `matchNumber` already parses that
      // shape correctly regardless of which operators it uses it for; routing
      // here instead of falling to `matchText` (which read the object as a
      // literal string and matched almost nothing) is a reasonable default,
      // but a `"custom"` column with a genuinely different value shape still
      // needs its own `filterFn`.
      return matchNumber(cell, filterValue as NumberFilterValue)
    }
    default: {
      return matchText(cell, filterValue as TextFilterValue)
    }
  }
}
