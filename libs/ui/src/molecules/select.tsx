/**
 * Select — @techsio/ui-kit molecule.
 *
 * @component Select
 * @componentVersion v1.7.0
 * @skill select-usage
 * @changelog libs/ui/stories/changelog/changelog.stories.tsx
 *
 * Versioning is enforced at commit by scripts/check-skill-sync.mjs: @componentVersion must match
 * the select-usage skill's component_version and a changelog entry. Bump all three together.
 */
import { mergeProps, normalizeProps, useMachine } from "@zag-js/react"
import {
  connect as connectSelect,
  collection as createSelectCollection,
  machine as selectMachine,
} from "@zag-js/select"
import type { Props as ZagSelectProps } from "@zag-js/select"
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import type {
  ComponentPropsWithoutRef,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  Ref,
  RefObject,
} from "react"
import type { VariantProps } from "tailwind-variants"

import { ActionIcon } from "../atoms/action-icon"
import { Button } from "../atoms/button"
import { Icon } from "../atoms/icon"
import type { IconProps, IconType } from "../atoms/icon"
import { Label } from "../atoms/label"
import { StatusText as StatusTextComponent } from "../atoms/status-text"
import { Tooltip } from "../atoms/tooltip"
import {
  joinDescribedBy,
  useDescribedBy,
  useRegisterDescription,
} from "../internal/described-by"
import type { DescribedBy } from "../internal/described-by"
import { subscribeOwnerFormReset } from "../internal/form-control-lifecycle"
import { OverlayPortal as Portal } from "../internal/overlay-portal"
import { useEffectiveDisabled } from "../internal/use-effective-disabled"
import { definedEntries } from "../messages/ui-messages"
import { useUiMessages } from "../messages/ui-messages-provider"
import { useUIDefaults } from "../theme/ui-provider"
import { tv } from "../utils"

// Drops undefined entries so a prop left unset does not hide the catalog's translation.
// Zag dispatches a native change event from a watcher that runs after React
// commits, outside the synchronous reset callback. Remember the reset projection.
const selectResetValues = new WeakMap<object, string>()

// Wrapper-owned state and native projections share one cancellation-safe lifecycle.
const nativeSelectMachine: typeof selectMachine = {
  ...selectMachine,
  implementations: {
    ...selectMachine.implementations,
    actions: {
      ...selectMachine.implementations?.actions,
      dispatchChangeEvent(params) {
        const resetValue = selectResetValues.get(params.context)
        selectResetValues.delete(params.context)
        // Native form reset is silent; only user-driven values announce events.
        if (resetValue === params.context.get("value").toString()) {
          return
        }
        selectMachine.implementations?.actions?.dispatchChangeEvent?.(params)
      },
    },
    effects: {
      ...selectMachine.implementations?.effects,
      trackFormControlState() {
        /* Shared lifecycle below owns disabled and reset behavior. */
      },
    },
  },
}

export type SelectSize = "xs" | "sm" | "md" | "lg"

// The icon-control scale only has sm/md/lg; the Select `xs` size shares `sm`.
const toControlSize = (size: SelectSize): "sm" | "md" | "lg" =>
  size === "xs" ? "sm" : size
const controlGlyphClass: Record<"sm" | "md" | "lg", string> = {
  sm: "text-icon-control-sm",
  md: "text-icon-control-md",
  lg: "text-icon-control-lg",
}

export type SelectItem = {
  label: ReactNode
  value: string
  disabled?: boolean
  displayValue?: string
  /** Leading glyph of the option; `Select.ValueIcon` shows it in the trigger. */
  icon?: IconType
  /** Secondary line under the option label. */
  description?: ReactNode
  /** Renders the option as a native link so it supports middle-click and open in a new tab. */
  href?: string
  /** Link target, e.g. `_blank`. */
  target?: string
  /** Link relationship; defaults to `noopener noreferrer` for `_blank`. */
  rel?: string
  [key: string]: unknown
}

/** Details passed to `navigate` when a link option is activated with the primary action. */
export type SelectNavigateDetails = {
  node: HTMLAnchorElement
  href: string
  value: string
}

const selectVariants = tv({
  slots: {
    root: ["relative", "flex flex-col gap-select", "w-full"],
    control: [
      "select-clear-gutter select-control relative flex items-center justify-between",
      "w-full",
    ],
    // Zag sets `min-width: max-content` inline, so this resolves to
    // max(trigger width, content width) — the panel is never narrower than
    // the control that opened it.
    positioner: ["popup-layer isolate w-(--reference-width)"],
    trigger: [
      "form-control-base w-full",
      "border-select-trigger-border",
      "group",
      "flex items-center justify-between gap-0",
      "font-normal",
      "text-start",
      "hover:bg-select-trigger-bg-hover",
      "hover:border-select-trigger-border-hover",
      "focus-visible:border-select-trigger-border-focus",
      "focus-visible:outline-(style:--default-ring-style) focus-visible:outline-(length:--default-ring-width)",
      "focus-visible:outline-select-ring",
      "focus-visible:outline-offset-(length:--default-ring-offset)",
      "data-[disabled]:cursor-not-allowed",
      "data-[disabled]:bg-select-bg-disabled",
      "data-[disabled]:text-select-fg-disabled",
      "data-[disabled]:border-select-border-disabled",
      "data-[validation=error]:border-(length:--border-width-validation)",
      "data-[validation=error]:border-select-border-error",
      "data-[validation=success]:border-(length:--border-width-validation)",
      "data-[validation=success]:border-select-border-success",
      "data-[validation=warning]:border-(length:--border-width-validation)",
      "data-[validation=warning]:border-select-border-warning",
      "transition-colors duration-200 motion-reduce:transition-none",
    ],
    // Clear (an ActionIcon) sits just left of the chevron with no gap; it owns
    // its own size, glyph and neutral hover pill.
    clearTrigger: ["absolute end-select-right top-1/2 -translate-y-1/2"],
    content: [
      "popup-surface-base popup-layer",
      "w-full",
      "duration-200 ease-out motion-safe:transition-[opacity,display,translate,scale] motion-reduce:transition-none motion-reduce:duration-0",
      "transition-discrete",
      "starting:scale-98 starting:opacity-0",
      "data-[state=open]:starting:scale-98 data-[state=open]:starting:opacity-0",
      "data-[state=open]:scale-100 data-[state=open]:opacity-100",
      "data-[state=closed]:scale-98 data-[state=closed]:opacity-0",
    ],
    // With a footer the surface wraps the list, so the footer stays outside the listbox.
    list: [
      "min-h-0 w-full flex-1 overflow-y-auto overscroll-contain outline-hidden",
    ],
    footer: [
      "select-footer flex shrink-0 flex-col border-select-footer-border border-t",
    ],
    item: [
      "group/select-item popup-item-base",
      "hover:bg-popup-item-bg-hover",
      "data-[highlighted]:bg-popup-item-bg-hover",
      "data-[state=checked]:bg-popup-item-bg-selected",
      "data-[state=checked]:text-popup-item-fg-selected",
      "data-[disabled]:cursor-not-allowed data-[disabled]:text-popup-item-fg-disabled",
      "transition-colors duration-200 motion-reduce:transition-none",
    ],
    // Absolutely positioned inside the reserved end gutter so the label never
    // shifts when the selection changes.
    itemIndicator: [
      "absolute end-(--popup-item-x) top-1/2 -translate-y-1/2",
      "flex items-center justify-center",
      "size-(--size-popup-indicator) text-popup-item-fg-selected",
    ],
    itemText: ["min-w-0 flex-grow truncate"],
    itemBody: ["flex min-w-0 flex-grow flex-col"],
    itemIcon: ["select-icon-chip"],
    itemDescription: [
      "truncate text-select-item-description-sm text-select-item-description-fg",
      "group-hover/select-item:text-inherit group-data-[highlighted]/select-item:text-inherit",
      "group-data-[state=checked]/select-item:text-inherit",
    ],
    itemWrapper: ["contents"],
    itemGroup: ["min-w-0"],
    itemGroupLabel: [
      "px-(--popup-item-x) py-(--popup-item-y)",
      "font-medium text-popup-item-fg-muted",
    ],
    valueText: [
      "min-w-0 flex-1 truncate font-normal",
      "data-[placeholder]:font-normal data-[placeholder]:text-select-placeholder",
      "group-data-collapsed/select-trigger:sr-only",
    ],
  },
  variants: {
    size: {
      xs: {
        trigger:
          "form-control-size-sm rounded-select-sm px-select-trigger-sm text-select-trigger-xs",
        content: "popup-size-xs text-select-item-xs",
        valueText: "text-select-value-xs",
        itemGroupLabel: "text-select-item-group-label-xs",
      },
      sm: {
        trigger:
          "form-control-size-sm rounded-select-sm px-select-trigger-sm text-select-trigger-sm",
        content: "popup-size-sm text-select-item-sm",
        valueText: "text-select-value-sm",
        itemGroupLabel: "text-select-item-group-label-sm",
      },
      md: {
        trigger:
          "form-control-size-md rounded-select-md px-select-trigger-md text-select-trigger-md",
        content: "popup-size-md text-select-item-md",
        valueText: "text-select-value-md",
        itemGroupLabel: "text-select-item-group-label-md",
      },
      lg: {
        trigger:
          "form-control-size-lg rounded-select-lg px-select-trigger-md text-select-trigger-lg",
        content: "popup-size-lg text-select-item-lg",
        valueText: "text-select-value-lg",
        itemGroupLabel: "text-select-item-group-label-lg",
      },
    },
  },
  defaultVariants: {
    size: "md",
  },
})

/** Triggers that are not a form field: a frameless inline switch and a two-line card. */
const selectPlainTrigger = tv({
  base: [
    "group/select-trigger flex min-w-0 max-w-full items-center text-start font-normal",
    "text-select-trigger-fg-base",
    "focus-visible:outline-(style:--default-ring-style) focus-visible:outline-(length:--default-ring-width)",
    "focus-visible:outline-select-ring",
    "focus-visible:outline-offset-(length:--default-ring-offset)",
    "data-[disabled]:cursor-not-allowed data-[disabled]:text-select-fg-disabled",
    "transition-colors duration-200 motion-reduce:transition-none",
  ],
  variants: {
    appearance: {
      ghost: [
        "w-auto gap-select-trigger-ghost rounded-select-sm p-select-trigger-ghost",
        "hover:bg-select-trigger-bg-ghost-hover data-[state=open]:bg-select-trigger-bg-ghost-hover",
        "data-[disabled]:bg-transparent",
      ],
      card: [
        "select-trigger-card w-full gap-select-trigger-card rounded-select-md p-select-trigger-card",
        "border border-select-trigger-border-card bg-select-trigger-bg-card",
        "hover:border-select-trigger-border-focus data-[state=open]:border-select-trigger-border-focus",
        "data-[disabled]:border-select-border-disabled data-[disabled]:bg-select-bg-disabled",
        "data-collapsed:flex-col data-collapsed:gap-0",
      ],
    },
  },
})

export type SelectTriggerAppearance = "outline" | "ghost" | "card"

type SelectContextValue = {
  api: ReturnType<typeof connectSelect>
  size: SelectSize
  items: SelectItem[]
  validateStatus: "default" | "error" | "success" | "warning"
  readOnly: boolean
  disabled: boolean
  readOnlyId: string
  footerRef: RefObject<HTMLDivElement | null>
  /** Set while an outside interaction closes the popup; focus then stays where the user put it. */
  dismissedOutside: RefObject<boolean>
  errors: DescribedBy
  navigate?: (details: SelectNavigateDetails) => void
} & DescribedBy

const SelectContext = createContext<SelectContextValue | null>(null)

function useSelectContext() {
  const context = useContext(SelectContext)
  if (!context) {
    throw new Error("Select components must be used within Select")
  }
  return context
}

// Item context for sharing item-specific state
type SelectItemContextValue = {
  item: SelectItem
}

const SelectItemContext = createContext<SelectItemContextValue | null>(null)

function useSelectItemContext() {
  const context = useContext(SelectItemContext)
  if (!context) {
    throw new Error("Select.Item components must be used within Select.Item")
  }
  return context
}

// === ROOT COMPONENT ===
export type SelectProps = VariantProps<typeof selectVariants> &
  Omit<ZagSelectProps, "collection" | "id" | "invalid"> & {
    /** Authoritative options; removed values are cleared, not replaced implicitly. */
    items: SelectItem[]
    id?: string
    className?: string
    children: ReactNode
    ref?: Ref<HTMLDivElement>
    validateStatus?: "default" | "error" | "success" | "warning"
    /**
     * Handles primary activation of a link option (option with `href`). Without it the link follows its
     * native href; middle-click, Ctrl/Cmd-click and the context menu always keep the browser link behaviour.
     */
    navigate?: (details: SelectNavigateDetails) => void
  }

export function Select({
  items,
  id: providedId,
  size: sizeProp,
  // Zag.js props
  value,
  defaultValue,
  multiple = false,
  disabled: explicitDisabled = false,
  validateStatus = "default",
  required = false,
  readOnly = false,
  closeOnSelect = true,
  loopFocus = true,
  name,
  form,
  onValueChange,
  onOpenChange,
  onHighlightChange,
  onInteractOutside,
  navigate,

  className,
  children,
  ref,
  translations,
  ...machineProps
}: SelectProps) {
  const { size = "md" } = useUIDefaults(
    "Select",
    { size: sizeProp },
    selectVariants
  )
  const messages = useUiMessages()
  const generatedId = useId()
  const [disabledElement, setDisabledElement] =
    useState<HTMLInputElement | null>(null)
  const disabled = useEffectiveDisabled(disabledElement, explicitDisabled)
  const hiddenSelectRef = useRef<HTMLSelectElement>(null)
  const footerRef = useRef<HTMLDivElement>(null)
  const dismissedOutside = useRef(false)
  const initialValue = useRef(defaultValue ?? [])
  const id = providedId || generatedId

  // Derive invalid from validateStatus for Zag.js accessibility
  const invalid = validateStatus === "error"

  const [internalValue, setInternalValue] = useState(defaultValue ?? [])
  const requestedValue = value ?? internalValue
  const effectiveValue = requestedValue.filter((selected) =>
    items.some((item) => item.value === selected)
  )
  const reconciliation = useRef<string | null>(null)

  const collection = useMemo(
    () =>
      createSelectCollection({
        items,
        itemToString: (item) =>
          item.displayValue ??
          (typeof item.label === "string" || typeof item.label === "number"
            ? String(item.label)
            : item.value),
        itemToValue: (item) => item.value,
        isItemDisabled: (item) => !!item.disabled,
      }),
    [items]
  )

  const service = useMachine(nativeSelectMachine, {
    ...machineProps,
    id,
    open: readOnly || disabled ? false : machineProps.open,
    defaultOpen: readOnly || disabled ? false : machineProps.defaultOpen,
    collection,
    name,
    form,
    multiple,
    disabled,
    invalid,
    required,
    readOnly,
    closeOnSelect,
    loopFocus,
    defaultValue,
    value: effectiveValue,
    highlightedValue:
      machineProps.highlightedValue &&
      (!collection.has(machineProps.highlightedValue) ||
        collection.getItemDisabled(
          collection.find(machineProps.highlightedValue)
        ))
        ? null
        : machineProps.highlightedValue,
    onValueChange: (details) => {
      if (!(readOnly || disabled)) {
        if (value === undefined) {
          setInternalValue(details.value)
        }
        onValueChange?.(details)
      }
    },
    onOpenChange,
    onHighlightChange,
    onInteractOutside: (event) => {
      onInteractOutside?.(event)
      // The footer belongs to the popup although it sits beside the listbox.
      if (footerRef.current?.contains(event.detail.target as Node)) {
        event.preventDefault()
      }
      dismissedOutside.current = !event.defaultPrevented
    },
    translations: {
      clearTriggerLabel: messages.select.clear,
      ...messages.select.translations,
      ...definedEntries(translations),
    },
  })

  // Collection updates are parent-owned changes, including while read-only.
  // Request controlled correction once; never select an arbitrary replacement.
  useEffect(() => {
    if (effectiveValue.length === requestedValue.length) {
      reconciliation.current = null
      return
    }
    const key = JSON.stringify([requestedValue, effectiveValue])
    if (reconciliation.current === key) {
      return
    }
    reconciliation.current = key
    if (value === undefined) {
      setInternalValue(effectiveValue)
    }
    onValueChange?.({
      value: effectiveValue,
      items: collection.findMany(effectiveValue),
    })
  }, [collection, effectiveValue, requestedValue, value, onValueChange])

  const api = connectSelect(service, normalizeProps)
  useEffect(() => {
    const highlighted = service.context.get("highlightedValue")
    if (
      highlighted &&
      (!collection.has(highlighted) ||
        collection.getItemDisabled(collection.find(highlighted)))
    ) {
      service.send({ type: "HIGHLIGHTED_VALUE.CLEAR" })
    }
  }, [collection, service])
  const { defaultValue: _nativeDefaultValue, ...hiddenSelectProps } =
    api.getHiddenSelectProps()
  const reset = useRef<() => void>(() => {})
  reset.current = () => {
    if (value === undefined) {
      const restoredValue = initialValue.current.filter((selected) =>
        collection.has(selected)
      )
      if (
        restoredValue.toString() !== service.context.get("value").toString()
      ) {
        selectResetValues.set(service.context, restoredValue.toString())
      }
      setInternalValue(restoredValue)
    }
    const restored =
      value === undefined
        ? initialValue.current.filter((selected) => collection.has(selected))
        : effectiveValue
    for (const option of hiddenSelectRef.current?.options ?? []) {
      option.selected = restored.includes(option.value)
    }
    if (!(multiple || restored.length) && hiddenSelectRef.current) {
      hiddenSelectRef.current.value = ""
    }
    api.setOpen(false)
    api.clearHighlightValue()
  }
  useEffect(() => {
    const input = hiddenSelectRef.current
    return input
      ? subscribeOwnerFormReset(input, () => reset.current())
      : undefined
  }, [])
  const styles = selectVariants({ size })
  const describedBy = useDescribedBy()
  const errors = useDescribedBy()

  return (
    <SelectContext.Provider
      value={{
        api,
        size,
        items,
        validateStatus,
        readOnly,
        disabled,
        readOnlyId: `${id}-readonly`,
        footerRef,
        dismissedOutside,
        errors,
        navigate,
        ...describedBy,
      }}
    >
      <input ref={setDisabledElement} type="hidden" />
      {/* Hidden form select for native form submission */}
      <select
        {...hiddenSelectProps}
        onChange={(event) => {
          if (readOnly || disabled) {
            event.preventDefault()
            for (const option of event.currentTarget.options) {
              option.selected = api.value.includes(option.value)
            }
            return
          }
          if (!multiple && event.currentTarget.value === "") {
            api.setValue([])
          } else {
            api.getHiddenSelectProps().onChange?.(event)
          }
        }}
        onInput={(event) => {
          if (readOnly || disabled) {
            event.preventDefault()
            for (const option of event.currentTarget.options) {
              option.selected = api.value.includes(option.value)
            }
            return
          }
          if (!multiple && event.currentTarget.value === "") {
            api.setValue([])
          } else {
            api.getHiddenSelectProps().onInput?.(event)
          }
        }}
        ref={hiddenSelectRef}
        value={multiple ? effectiveValue : (effectiveValue[0] ?? "")}
      >
        {!multiple && <option value="" />}
        {items.map((item) => (
          <option
            disabled={item.disabled && !effectiveValue.includes(item.value)}
            key={item.value}
            value={item.value}
          >
            {item.displayValue ??
              (typeof item.label === "string" || typeof item.label === "number"
                ? String(item.label)
                : item.value)}
          </option>
        ))}
      </select>

      <div
        className={styles.root({ className })}
        ref={ref}
        {...api.getRootProps()}
      >
        {children}
        {readOnly && !disabled && (
          <span className="sr-only" id={`${id}-readonly`}>
            {messages.select.readOnly}
          </span>
        )}
      </div>
    </SelectContext.Provider>
  )
}

type SelectLabelProps = ComponentPropsWithoutRef<"label"> & {
  ref?: Ref<HTMLLabelElement>
}

Select.Label = function SelectLabel({ children, ...props }: SelectLabelProps) {
  const { api, size } = useSelectContext()

  return (
    <Label
      size={toControlSize(size)}
      {...mergeProps(api.getLabelProps(), props)}
    >
      {children}
    </Label>
  )
}

type SelectControlProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

Select.Control = function SelectControl({
  children,
  className,
  ref,
  ...props
}: SelectControlProps) {
  const { api, size } = useSelectContext()
  const styles = selectVariants({ size })

  return (
    <div
      className={styles.control({ className })}
      data-size={toControlSize(size)}
      ref={ref}
      {...mergeProps(api.getControlProps(), props)}
    >
      {children}
    </div>
  )
}

function SelectTriggerIndicator({
  icon,
  iconSize,
  size,
}: {
  icon: IconType
  iconSize: IconProps["size"]
  size: SelectSize
}) {
  const { api, readOnly } = useSelectContext()
  if (readOnly) {
    return null
  }
  return (
    <Icon
      className={`shrink-0 ${iconSize ? "" : controlGlyphClass[toControlSize(size)]} text-select-trigger-fg-base group-hover:text-select-trigger-fg-hover motion-safe:transition-[transform,color] motion-safe:duration-200 motion-reduce:transition-none ${
        api.open ? "rotate-180" : "rotate-none"
      }`}
      icon={icon}
      size={iconSize ?? "current"}
    />
  )
}

type SelectTriggerProps = ComponentPropsWithoutRef<"button"> & {
  size?: SelectSize
  iconSize?: IconProps["size"]
  /**
   * `outline` (default) is the form field, `ghost` an inline switch without a frame, `card` a two-line switcher.
   * Not read from `UIProvider`: it changes what the control is, and an app-wide default would unframe form fields.
   */
  appearance?: SelectTriggerAppearance
  /** Show only the icon of a `card` trigger, e.g. in a collapsed Sidebar. The value stays readable to assistive technology. */
  collapsed?: boolean
  /** Shown beside a `collapsed` trigger, e.g. the selected value. */
  tooltip?: ReactNode
  /** Glyph of the open indicator. */
  indicatorIcon?: IconType
  ref?: Ref<HTMLButtonElement>
}

Select.Trigger = function SelectTrigger({
  children,
  className,
  size: sizeProp,
  iconSize,
  appearance = "outline",
  collapsed = false,
  indicatorIcon,
  tooltip,
  ref,
  ...props
}: SelectTriggerProps) {
  const {
    api,
    size: contextSize,
    validateStatus,
    describedById,
    errors,
    readOnly,
    disabled,
    readOnlyId,
  } = useSelectContext()
  const effectiveSize = sizeProp ?? contextSize
  const styles = selectVariants({ size: effectiveSize })

  // Map validateStatus to unified data-validation attribute
  const validationDataAttrs =
    validateStatus === "default" ? {} : { "data-validation": validateStatus }

  const trigger = (
    <Button
      className={
        appearance === "outline"
          ? styles.trigger({ className })
          : selectPlainTrigger({ appearance, className })
      }
      composition={appearance === "outline" ? undefined : true}
      data-appearance={appearance}
      data-collapsed={collapsed || undefined}
      ref={ref}
      size="current"
      unstyled
      {...mergeProps(api.getTriggerProps(), props)}
      aria-labelledby={
        props["aria-labelledby"] ??
        (props["aria-label"]
          ? undefined
          : api.getTriggerProps()["aria-labelledby"])
      }
      disabled={disabled || props.disabled}
      {...validationDataAttrs}
      aria-describedby={joinDescribedBy(
        props["aria-describedby"],
        describedById,
        readOnly && !disabled ? readOnlyId : undefined
      )}
      aria-errormessage={joinDescribedBy(
        props["aria-errormessage"],
        validateStatus === "error" ? errors.describedById : undefined
      )}
      aria-invalid={
        validateStatus === "error" || props["aria-invalid"] || undefined
      }
      aria-readonly={(readOnly && !disabled) || undefined}
    >
      {children}
      <SelectTriggerIndicator
        icon={
          indicatorIcon ??
          (appearance === "outline"
            ? "token-icon-select-indicator"
            : "token-icon-select-switch")
        }
        iconSize={
          iconSize ?? (appearance === "card" && !collapsed ? "md" : undefined)
        }
        size={effectiveSize}
      />
    </Button>
  )

  if (!collapsed || tooltip === undefined) {
    return trigger
  }

  return (
    <Tooltip content={tooltip} disabled={api.open} placement="right">
      {trigger}
    </Tooltip>
  )
}

type SelectValueTextProps = Omit<
  ComponentPropsWithoutRef<"span">,
  "children"
> & {
  placeholder?: string
  size?: SelectSize
  /** Small line above the value, e.g. what a `card` trigger switches. */
  caption?: ReactNode
  ref?: Ref<HTMLSpanElement>
  children?: ReactNode | ((items: SelectItem[]) => ReactNode)
}

Select.ValueText = function SelectValueText({
  placeholder,
  className,
  size: sizeProp,
  caption,
  ref,
  children,
  ...props
}: SelectValueTextProps) {
  const messages = useUiMessages()
  const { api, size: contextSize, items } = useSelectContext()
  const effectiveSize = sizeProp ?? contextSize
  const styles = selectVariants({ size: effectiveSize })

  const hasValue = api.value.length > 0
  const selectedItems = api.value
    .map((v) => items.find((item) => item.value === v))
    .filter((item) => item !== undefined)

  const renderContent = () => {
    if (!hasValue) {
      return placeholder ?? messages.select.placeholder
    }

    if (typeof children === "function") {
      return children(selectedItems)
    }

    if (children !== undefined) {
      return children
    }

    return selectedItems.map((item, index) => (
      <span key={item.value}>
        {index > 0 ? ", " : ""}
        {item.label}
      </span>
    ))
  }

  const value = (
    <span
      {...api.getValueTextProps()}
      className={styles.valueText({ className })}
      data-placeholder={!hasValue || undefined}
      ref={ref}
      {...props}
    >
      {renderContent()}
    </span>
  )

  if (caption === undefined) {
    return value
  }

  return (
    <span className="flex min-w-0 flex-1 flex-col group-data-collapsed/select-trigger:sr-only">
      <span className="truncate text-select-caption-sm leading-select-caption text-select-caption-fg">
        {caption}
      </span>
      {value}
    </span>
  )
}

export type SelectValueIconProps = Omit<IconProps, "icon"> & {
  /** Shown while nothing is selected or the selected option has no icon. */
  fallback?: IconType
}

Select.ValueIcon = function SelectValueIcon({
  className,
  fallback,
  size = "current",
  ...props
}: SelectValueIconProps) {
  const { api, items } = useSelectContext()
  const icon =
    items.find((item) => item.value === api.value[0])?.icon ?? fallback
  if (!icon) {
    return null
  }
  return (
    <span
      aria-hidden="true"
      className={selectVariants().itemIcon({ className })}
    >
      <Icon {...props} icon={icon} size={size} />
    </span>
  )
}

type SelectClearTriggerProps = ComponentPropsWithoutRef<"button"> & {
  ref?: Ref<HTMLButtonElement>
}

Select.ClearTrigger = function SelectClearTrigger({
  className,
  ref,
  ...props
}: SelectClearTriggerProps) {
  const messages = useUiMessages()
  const { api, size, readOnly, disabled } = useSelectContext()
  const styles = selectVariants({ size })
  if (readOnly) {
    return null
  }

  return (
    <ActionIcon
      className={styles.clearTrigger({ className })}
      icon="token-icon-select-clear"
      ref={ref}
      severity="neutral"
      size={toControlSize(size)}
      {...mergeProps(api.getClearTriggerProps(), props)}
      aria-label={props["aria-label"] ?? messages.select.clear}
      disabled={disabled || props.disabled}
      type="button"
    />
  )
}

type SelectPositionerProps = ComponentPropsWithoutRef<"div"> & {
  portalled?: boolean
  ref?: Ref<HTMLDivElement>
}

Select.Positioner = function SelectPositioner({
  portalled = true,
  children,
  className,
  ref,
  ...props
}: SelectPositionerProps) {
  const { api, size } = useSelectContext()
  const styles = selectVariants({ size })

  return (
    <Portal disabled={!portalled}>
      <div
        className={styles.positioner({ className })}
        ref={ref}
        {...api.getPositionerProps()}
        {...props}
      >
        {children}
      </div>
    </Portal>
  )
}

const SELECT_CONTENT_APPEARANCES = ["solid", "subtle"] as const

type SelectContentProps = ComponentPropsWithoutRef<"ul"> & {
  /**
   * How the selected option is marked: a `solid` fill or a `subtle` tint that keeps icon colours.
   * Falls back to the nearest `UIProvider`, then `solid`.
   */
  appearance?: (typeof SELECT_CONTENT_APPEARANCES)[number]
  /** Lay option groups out side by side from the `sm` breakpoint. Arrow keys keep following the option order. */
  columns?: 1 | 2
  /** Links or buttons below the options, outside the listbox. Tab reaches them from the list. */
  footer?: ReactNode
  ref?: Ref<HTMLUListElement>
}

Select.Content = function SelectContent({
  appearance: appearanceProp,
  children,
  className,
  columns = 1,
  footer,
  ref,
  ...props
}: SelectContentProps) {
  const { api, dismissedOutside, footerRef, items, size } = useSelectContext()
  const { appearance = "solid" } = useUIDefaults(
    "Select",
    { appearance: appearanceProp },
    { appearance: SELECT_CONTENT_APPEARANCES }
  )
  const styles = selectVariants({ size })
  const layout = columns === 2 && "select-columns"
  const tone = appearance === "subtle" && "select-content-subtle"

  const visitedFooter = useRef(false)

  // Choosing a footer action closes the popup, also when a router handles the link.
  useEffect(() => {
    const element = footerRef.current
    const onClick = (event: MouseEvent) => {
      if ((event.target as Element).closest("a, button")) {
        api.setOpen(false)
      }
    }
    const onFocus = () => {
      visitedFooter.current = true
    }
    element?.addEventListener("click", onClick)
    element?.addEventListener("focusin", onFocus)
    return () => {
      element?.removeEventListener("click", onClick)
      element?.removeEventListener("focusin", onFocus)
    }
  }, [api, footerRef])

  // Zag stops restoring focus once it has left the listbox for the footer, so the popup does it here.
  const { open } = api
  const triggerId = api.getTriggerProps().id
  useLayoutEffect(() => {
    if (open) {
      dismissedOutside.current = false
      visitedFooter.current = false
      return
    }
    if (!visitedFooter.current || dismissedOutside.current) {
      return
    }
    // Hiding the list drops its focus to the body. A shadow root keeps its own active element and ids.
    const surface = footerRef.current?.parentElement
    const root = surface?.getRootNode() as Document | ShadowRoot | undefined
    const active = root?.activeElement
    if (
      !root ||
      (active && active.tagName !== "BODY" && !surface?.contains(active))
    ) {
      return
    }
    root.querySelector<HTMLElement>(`[id="${triggerId}"]`)?.focus()
  }, [open, dismissedOutside, footerRef, triggerId])

  const list = (
    // Zag supplies role=listbox and tabIndex; the consumer handler must run before its keyboard action.
    <ul
      className={
        footer
          ? styles.list({ className: layout })
          : styles.content({ className: [layout, tone, className] })
      }
      data-appearance={footer ? undefined : appearance}
      ref={ref}
      {...mergeProps(api.getContentProps(), props)}
      onKeyDown={(event) => {
        props.onKeyDown?.(event)
        if (event.defaultPrevented) {
          return
        }
        // A link option activates through its anchor, so Enter uses the browser link
        // behaviour (and `navigate`) instead of the listbox selection event alone.
        if (event.key === "Enter") {
          const highlighted = items.find(
            (item) => item.value === api.highlightedValue
          )
          const id =
            highlighted?.href && !highlighted.disabled
              ? api.getItemProps({ item: highlighted }).id
              : undefined
          // Find the option inside the listbox itself; ownerDocument lookup misses shadow roots.
          const target = id
            ? [
                ...event.currentTarget.querySelectorAll<HTMLElement>(
                  '[role="option"]'
                ),
              ].find((option) => option.id === id)
            : undefined
          if (target instanceof HTMLAnchorElement) {
            event.preventDefault()
            target.dispatchEvent(
              new MouseEvent("click", {
                bubbles: true,
                cancelable: true,
                button: 0,
                view: event.currentTarget.ownerDocument.defaultView,
                ctrlKey: event.ctrlKey,
                metaKey: event.metaKey,
                shiftKey: event.shiftKey,
                altKey: event.altKey,
              })
            )
            return
          }
        }
        // Zag keeps Tab inside the listbox; with a footer it has somewhere to go.
        if (footer && event.key === "Tab" && !event.shiftKey) {
          return
        }
        api.getContentProps().onKeyDown?.(event)
      }}
    >
      {children}
    </ul>
  )

  if (!footer) {
    return list
  }

  return (
    <div
      className={styles.content({
        className: ["flex flex-col", tone, className],
      })}
      data-appearance={appearance}
      data-part="surface"
      data-scope="select"
      data-state={api.open ? "open" : "closed"}
      hidden={!api.open}
    >
      {list}
      <div
        className={styles.footer()}
        data-part="footer"
        data-scope="select"
        ref={footerRef}
      >
        {footer}
      </div>
    </div>
  )
}

type SelectItemGroupProps = ComponentPropsWithoutRef<"div"> & {
  id: string
  ref?: Ref<HTMLDivElement>
}

Select.ItemGroup = function SelectItemGroup({
  id,
  children,
  className,
  ref,
  ...props
}: SelectItemGroupProps) {
  const { api, size } = useSelectContext()
  const styles = selectVariants({ size })

  return (
    <div
      className={styles.itemGroup({ className })}
      ref={ref}
      {...mergeProps(api.getItemGroupProps({ id }), props)}
    >
      {children}
    </div>
  )
}

type SelectItemGroupLabelProps = ComponentPropsWithoutRef<"div"> & {
  htmlFor: string
  ref?: Ref<HTMLDivElement>
}

Select.ItemGroupLabel = function SelectItemGroupLabel({
  htmlFor,
  children,
  className,
  ref,
  ...props
}: SelectItemGroupLabelProps) {
  const { api, size } = useSelectContext()
  const styles = selectVariants({ size })

  return (
    <div
      className={styles.itemGroupLabel({ className })}
      ref={ref}
      {...mergeProps(api.getItemGroupLabelProps({ htmlFor }), props)}
    >
      {children}
    </div>
  )
}

type SelectItemProps = ComponentPropsWithoutRef<"li"> & {
  item: SelectItem
  size?: SelectSize
  ref?: Ref<HTMLLIElement>
}

Select.Item = function SelectItem({
  item,
  children,
  className,
  size: sizeProp,
  ref,
  ...props
}: SelectItemProps) {
  const { api, navigate, size: contextSize } = useSelectContext()
  const effectiveSize = sizeProp ?? contextSize
  const styles = selectVariants({ size: effectiveSize })
  const wrapperClassName = styles.itemWrapper()
  const content = children ?? (
    <>
      {item.icon ? <Select.ItemIcon /> : null}
      <span className={styles.itemBody()}>
        <Select.ItemText />
        {item.description ? <Select.ItemDescription /> : null}
      </span>
      <Select.ItemIndicator />
    </>
  )

  if (item.href && !item.disabled) {
    const { onClick: handleClick, ...itemProps } = mergeProps(
      api.getItemProps({ item }),
      props
    )
    return (
      <SelectItemContext.Provider value={{ item }}>
        <li className={wrapperClassName} ref={ref} role="none">
          <a
            {...(itemProps as ComponentPropsWithoutRef<"a">)}
            className={styles.item({ className })}
            href={item.href}
            onClick={(event: ReactMouseEvent<HTMLAnchorElement>) => {
              handleClick?.(event)
              if (
                navigate &&
                !event.defaultPrevented &&
                event.button === 0 &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey
              ) {
                event.preventDefault()
                navigate({
                  node: event.currentTarget,
                  href: event.currentTarget.href,
                  value: item.value,
                })
              }
            }}
            rel={
              item.rel ??
              (item.target === "_blank" ? "noopener noreferrer" : undefined)
            }
            tabIndex={-1}
            target={item.target}
          >
            {content}
          </a>
        </li>
      </SelectItemContext.Provider>
    )
  }

  return (
    <SelectItemContext.Provider value={{ item }}>
      <li
        className={styles.item({ className })}
        ref={ref}
        {...mergeProps(api.getItemProps({ item }), props)}
      >
        {content}
      </li>
    </SelectItemContext.Provider>
  )
}

type SelectItemTextProps = ComponentPropsWithoutRef<"span"> & {
  ref?: Ref<HTMLSpanElement>
}

Select.ItemText = function SelectItemText({
  children,
  className,
  ref,
  ...props
}: SelectItemTextProps) {
  const { api, size } = useSelectContext()
  const { item } = useSelectItemContext()
  const styles = selectVariants({ size })

  return (
    <span
      className={styles.itemText({ className })}
      ref={ref}
      {...mergeProps(api.getItemTextProps({ item }), props)}
    >
      {children || item.label}
    </span>
  )
}

export type SelectItemIconProps = Omit<IconProps, "icon"> & { icon?: IconType }

/** The option's `icon` on a chip tinted from its own text colour, e.g. `className="text-tag-purple"`. */
Select.ItemIcon = function SelectItemIcon({
  className,
  icon,
  size = "current",
  ...props
}: SelectItemIconProps) {
  const { item } = useSelectItemContext()
  const glyph = icon ?? item.icon
  if (!glyph) {
    return null
  }
  return (
    <span
      aria-hidden="true"
      className={selectVariants().itemIcon({ className })}
    >
      <Icon {...props} icon={glyph} size={size} />
    </span>
  )
}

type SelectItemDescriptionProps = ComponentPropsWithoutRef<"span"> & {
  ref?: Ref<HTMLSpanElement>
}

Select.ItemDescription = function SelectItemDescription({
  children,
  className,
  ref,
  ...props
}: SelectItemDescriptionProps) {
  const { item } = useSelectItemContext()
  return (
    <span
      {...props}
      className={selectVariants().itemDescription({ className })}
      data-part="item-description"
      data-scope="select"
      ref={ref}
    >
      {children ?? item.description}
    </span>
  )
}

type SelectItemIndicatorProps = ComponentPropsWithoutRef<"span"> & {
  iconSize?: IconProps["size"]
  ref?: Ref<HTMLSpanElement>
}

Select.ItemIndicator = function SelectItemIndicator({
  className,
  iconSize,
  ref,
  ...props
}: SelectItemIndicatorProps) {
  const { api, size } = useSelectContext()
  const { item } = useSelectItemContext()
  const styles = selectVariants({ size })

  return (
    <span
      className={styles.itemIndicator({ className })}
      ref={ref}
      {...mergeProps(api.getItemIndicatorProps({ item }), props)}
    >
      <Icon icon="token-icon-select-check" size={iconSize ?? "current"} />
    </span>
  )
}

type SelectStatusTextProps = ComponentPropsWithoutRef<"div"> & {
  status?: "default" | "error" | "success" | "warning"
  size?: SelectSize
  showIcon?: boolean
  ref?: Ref<HTMLDivElement>
}

Select.StatusText = function SelectStatusText({
  status: statusProp,
  size: sizeProp,
  showIcon,
  children,
  ...props
}: SelectStatusTextProps) {
  const {
    size: contextSize,
    validateStatus: contextValidateStatus,
    errors,
    registerDescription,
  } = useSelectContext()
  const generatedId = useId()
  const id = props.id ?? `${generatedId}-status`
  useRegisterDescription(id, registerDescription)

  const effectiveSize = sizeProp ?? contextSize

  const effectiveStatus = statusProp ?? contextValidateStatus
  useEffect(
    () =>
      effectiveStatus === "error" ? errors.registerDescription(id) : undefined,
    [effectiveStatus, errors.registerDescription, id]
  )

  return (
    <StatusTextComponent
      showIcon={showIcon}
      size={effectiveSize === "xs" ? "sm" : effectiveSize}
      status={effectiveStatus}
      {...props}
      id={id}
    >
      {children}
    </StatusTextComponent>
  )
}

export { selectVariants, useSelectContext }

Select.displayName = "Select"
