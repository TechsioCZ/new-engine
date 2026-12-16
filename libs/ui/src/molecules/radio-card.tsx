/**
 * RadioCard — @techsio/ui-kit molecule.
 *
 * @component RadioCard
 * @componentVersion v2.0.0
 * @skill radio-card-usage
 * @changelog libs/ui/stories/changelog/changelog.stories.tsx
 *
 * Versioning is enforced at commit by scripts/check-skill-sync.mjs: @componentVersion must match
 * the radio-card-usage skill's component_version and a changelog entry. Bump all three together.
 */
import { connect } from "@zag-js/radio-group"
import type {
  ItemProps,
  ValueChangeDetails,
  Props as ZagRadioGroupProps,
} from "@zag-js/radio-group"
import { mergeProps, normalizeProps, useMachine } from "@zag-js/react"
import { createContext, useContext, useId } from "react"
import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react"
import type { VariantProps } from "tailwind-variants"

import { Label } from "../atoms/label"
import { StatusText as StatusTextComponent } from "../atoms/status-text"
import {
  commitRadioClick,
  getControlledChoiceInputProps,
  handleChoiceArrowKey,
  isSilentChoiceReset,
  mergeChoiceInputProps,
  useChoiceFocusRecovery,
} from "../internal/choice-control"
import {
  joinDescribedBy,
  useDescribedBy,
  useRegisterDescription,
} from "../internal/described-by"
import type { DescribedBy } from "../internal/described-by"
import { useUIDefaults } from "../theme/ui-provider"
import { tv } from "../utils"
import { radioChoiceMachine } from "./radio-group"

const radioCardVariants = tv({
  slots: {
    root: [
      "flex w-full flex-col",
      "focus-visible:outline-(style:--default-ring-style)",
      "focus-visible:outline-(length:--default-ring-width)",
      "focus-visible:outline-radio-card-ring",
      "focus-visible:outline-offset-(length:--default-ring-offset)",
    ],
    item: [
      "radio-card-readonly relative flex min-w-0 flex-col overflow-clip",
      "cursor-pointer data-readonly:not-data-disabled:cursor-default",
      "rounded-radio-card-item",
      "border-(length:--border-width-radio-card)",
      "border-radio-card-item-border",
      "bg-radio-card-item-bg",
      "text-radio-card-item-fg",
      "shadow-radio-card-item",
      "transition-colors duration-200 motion-reduce:transition-none",
      "data-hover:bg-radio-card-item-bg-hover",
      "data-hover:border-radio-card-item-border-hover",
      "data-disabled:cursor-not-allowed",
      "data-disabled:bg-radio-card-item-bg-disabled",
      "data-disabled:border-radio-card-item-border-disabled",
      "data-disabled:text-radio-card-item-fg-disabled",
      "data-disabled:data-[state=checked]:bg-radio-card-item-bg-disabled",
      "data-disabled:data-[state=checked]:border-radio-card-item-border-disabled",
      "data-disabled:data-[state=checked]:text-radio-card-item-fg-disabled",
      "data-focus-visible:outline-(style:--default-ring-style)",
      "data-focus-visible:outline-(length:--default-ring-width)",
      "data-focus-visible:outline-radio-card-ring",
      "data-focus-visible:outline-offset-(length:--default-ring-offset)",
      "data-invalid:border-radio-card-item-border-error",
    ],
    itemControl: ["flex min-w-0 flex-1"],
    itemContent: ["flex min-w-0 flex-col"],
    itemText: [
      "min-w-0",
      "font-radio-card-item",
      "text-radio-card-item-fg",
      "leading-snug",
      "data-disabled:text-radio-card-item-fg-disabled",
      "data-disabled:data-[state=checked]:text-radio-card-item-fg-disabled",
    ],
    itemDescription: [
      "min-w-0",
      "text-radio-card-item-description-fg",
      "leading-normal",
      "data-disabled:text-radio-card-item-description-fg-disabled",
      "data-disabled:data-[state=checked]:text-radio-card-item-description-fg-disabled",
    ],
    itemIndicator: [
      "inline-grid shrink-0 place-items-center",
      "rounded-radio-card-indicator",
      "border-(length:--border-width-radio-card-indicator)",
      "border-radio-card-indicator-border-base",
      "bg-radio-card-item-indicator-bg",
      "transition-colors duration-200 motion-reduce:transition-none",
      "data-disabled:border-radio-card-item-indicator-border-disabled",
      "data-disabled:bg-radio-card-item-indicator-bg-disabled",
      "data-disabled:data-[state=checked]:border-radio-card-item-indicator-border-disabled",
      "data-disabled:data-[state=checked]:bg-radio-card-item-indicator-bg-disabled",
    ],
    itemIndicatorContent: [
      "inline-grid place-items-center",
      "text-radio-card-item-indicator-content-fg",
      "opacity-0 transition-opacity duration-200 motion-reduce:transition-none",
      "data-[state=checked]:opacity-100",
      "data-disabled:data-[state=checked]:text-radio-card-item-indicator-content-fg-disabled",
    ],
    itemIndicatorMark: ["block leading-none", "token-icon-radio-card-checked"],
    itemAddon: [
      "border-t-(length:--border-width-radio-card-addon)",
      "border-radio-card-addon-border",
      "font-radio-card-addon",
      "text-radio-card-addon-fg",
      "transition-colors duration-200 motion-reduce:transition-none",
      "data-disabled:border-radio-card-addon-border-disabled",
      "data-disabled:bg-radio-card-addon-bg-disabled",
      "data-disabled:text-radio-card-addon-fg-disabled",
      "data-disabled:data-[state=checked]:border-radio-card-addon-border-disabled",
      "data-disabled:data-[state=checked]:bg-radio-card-addon-bg-disabled",
      "data-disabled:data-[state=checked]:text-radio-card-addon-fg-disabled",
    ],
    hiddenInput: "sr-only",
  },
  variants: {
    appearance: {
      outline: {
        item: [
          "radio-card-outline-readable",
          "data-[state=checked]:bg-radio-card-item-bg-outline-checked",
          "data-[state=checked]:border-radio-card-item-border-outline-checked",
          "data-hover:data-[state=checked]:bg-radio-card-item-bg-outline-checked-hover",
          "data-hover:data-[state=checked]:border-radio-card-item-border-outline-checked-hover",
        ],
        itemIndicator: [
          "data-[state=checked]:border-radio-card-indicator-border-selected",
        ],
        itemIndicatorContent: [
          "data-[state=checked]:text-radio-card-fg-choice-selected",
        ],
      },
      subtle: {
        item: [
          "data-[state=checked]:bg-radio-card-item-bg-subtle-checked",
          "data-[state=checked]:border-radio-card-item-border-subtle-checked",
          "data-hover:data-[state=checked]:bg-radio-card-item-bg-subtle-checked-hover",
          "data-hover:data-[state=checked]:border-radio-card-item-border-subtle-checked-hover",
        ],
        itemText: [
          "data-[state=checked]:text-radio-card-item-fg-subtle-checked",
        ],
        itemDescription: [
          "data-[state=checked]:text-radio-card-item-description-fg-subtle-checked",
        ],
        itemIndicator: [
          "data-[state=checked]:border-radio-card-indicator-border-selected",
        ],
        itemIndicatorContent: [
          "data-[state=checked]:text-radio-card-fg-choice-selected",
        ],
        itemAddon: [
          "data-[state=checked]:border-radio-card-addon-border-subtle-checked",
          "data-[state=checked]:text-radio-card-fg-choice-selected",
        ],
      },
      solid: {
        item: [
          "data-[state=checked]:bg-radio-card-item-bg-solid-checked",
          "data-[state=checked]:border-radio-card-item-border-solid-checked",
          "data-hover:data-[state=checked]:bg-radio-card-item-bg-solid-checked-hover",
          "data-hover:data-[state=checked]:border-radio-card-item-border-solid-checked-hover",
        ],
        itemText: [
          "data-[state=checked]:text-radio-card-item-fg-solid-checked",
        ],
        itemDescription: [
          "data-[state=checked]:text-radio-card-item-description-fg-solid-checked",
        ],
        itemIndicator: [
          "data-[state=checked]:border-radio-card-indicator-border-on-selected",
          "data-[state=checked]:bg-radio-card-indicator-bg-selected",
        ],
        itemIndicatorContent: [
          "data-[state=checked]:text-radio-card-fg-on-selected",
        ],
        itemAddon: [
          "data-[state=checked]:border-radio-card-addon-border-solid-checked",
          "data-[state=checked]:text-radio-card-item-fg-solid-checked",
        ],
      },
    },
    size: {
      sm: {
        root: "gap-radio-card-stack-sm",
        itemControl: [
          "gap-radio-card-item-control-sm",
          "p-radio-card-item-control-sm",
        ],
        itemContent: "gap-radio-card-item-content-sm",
        itemText: "text-radio-card-item-sm",
        itemDescription: "text-radio-card-item-description-sm",
        itemIndicator: "size-radio-card-indicator-sm",
        itemIndicatorMark: "size-radio-card-indicator-mark-sm",
        itemAddon: ["p-radio-card-addon-sm", "text-radio-card-addon-sm"],
      },
      md: {
        root: "gap-radio-card-stack-md",
        itemControl: [
          "gap-radio-card-item-control-md",
          "p-radio-card-item-control-md",
        ],
        itemContent: "gap-radio-card-item-content-md",
        itemText: "text-radio-card-item-md",
        itemDescription: "text-radio-card-item-description-md",
        itemIndicator: "size-radio-card-indicator-md",
        itemIndicatorMark: "size-radio-card-indicator-mark-md",
        itemAddon: ["p-radio-card-addon-md", "text-radio-card-addon-md"],
      },
      lg: {
        root: "gap-radio-card-stack-lg",
        itemControl: [
          "gap-radio-card-item-control-lg",
          "p-radio-card-item-control-lg",
        ],
        itemContent: "gap-radio-card-item-content-lg",
        itemText: "text-radio-card-item-lg",
        itemDescription: "text-radio-card-item-description-lg",
        itemIndicator: "size-radio-card-indicator-lg",
        itemIndicatorMark: "size-radio-card-indicator-mark-lg",
        itemAddon: ["p-radio-card-addon-lg", "text-radio-card-addon-lg"],
      },
    },
    itemOrientation: {
      horizontal: {
        itemControl: "flex-row",
        itemContent: "flex-1",
        itemText: "flex-1",
      },
      vertical: {
        itemControl: "flex-col",
      },
    },
    align: {
      start: {
        itemControl: "items-start",
        itemContent: "items-start",
        itemText: "text-start",
        itemDescription: "text-start",
        itemAddon: "text-start",
      },
      center: {
        itemControl: "items-center",
        itemContent: "items-center",
        itemText: "text-center",
        itemDescription: "text-center",
        itemAddon: "text-center",
      },
      end: {
        itemControl: "items-end",
        itemContent: "items-end",
        itemText: "text-end",
        itemDescription: "text-end",
        itemAddon: "text-end",
      },
    },
    justify: {
      start: {
        itemControl: "justify-start",
      },
      center: {
        itemControl: "justify-center",
      },
      end: {
        itemControl: "justify-end",
      },
      between: {
        itemControl: "justify-between",
      },
    },
  },
  defaultVariants: {
    appearance: "outline",
    size: "md",
    itemOrientation: "horizontal",
    align: "start",
    justify: "between",
  },
})

type RadioCardAppearance = NonNullable<
  VariantProps<typeof radioCardVariants>["appearance"]
>
type RadioCardSize = NonNullable<VariantProps<typeof radioCardVariants>["size"]>
type RadioCardItemOrientation = NonNullable<
  VariantProps<typeof radioCardVariants>["itemOrientation"]
>
type RadioCardAlign = NonNullable<
  VariantProps<typeof radioCardVariants>["align"]
>
type RadioCardJustify = NonNullable<
  VariantProps<typeof radioCardVariants>["justify"]
>
type RadioCardValidateStatus = "default" | "error" | "success" | "warning"

type RadioCardContextValue = {
  readOnly: boolean
  callerDescribedBy?: string
  errorMessageId?: string
  registerError: DescribedBy["registerDescription"]
  api: ReturnType<typeof connect>
  selectValue: (value: string) => void
  appearance: RadioCardAppearance
  size: RadioCardSize
  itemOrientation: RadioCardItemOrientation
  align: RadioCardAlign
  justify: RadioCardJustify
  disabled: boolean
  required: boolean
  validateStatus: RadioCardValidateStatus
} & DescribedBy

const ignoreDescription = () => () => {}

const RadioCardContext = createContext<RadioCardContextValue | null>(null)

function useRadioCardContext() {
  const context = useContext(RadioCardContext)
  if (!context) {
    throw new Error("RadioCard components must be used within RadioCard")
  }
  return context
}

type RadioCardItemContextValue = {
  itemProps: ItemProps
} & DescribedBy

const RadioCardItemContext = createContext<RadioCardItemContextValue | null>(
  null
)

function useRadioCardItemContext() {
  const context = useContext(RadioCardItemContext)
  if (!context) {
    throw new Error(
      "RadioCard item components must be used within RadioCard.Item"
    )
  }
  return context
}

type RadioCardMachineProps = Omit<
  ZagRadioGroupProps,
  "id" | "invalid" | "onValueChange"
>

export type RadioCardProps = VariantProps<typeof radioCardVariants> &
  RadioCardMachineProps & {
    "aria-label"?: string
    "aria-labelledby"?: string
    "aria-describedby"?: string
    id?: string
    children: ReactNode
    className?: string
    ref?: Ref<HTMLDivElement>
    validateStatus?: RadioCardValidateStatus
    onValueChange?: (value: string | null) => void
  }

export function RadioCard({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedByProp,
  id: providedId,
  disabled = false,
  readOnly = false,
  required = false,
  orientation = "horizontal",
  itemOrientation = "horizontal",
  align = "start",
  justify = "between",
  validateStatus = "default",
  onValueChange,
  appearance: appearanceProp,
  size: sizeProp,
  children,
  className,
  ref,
  ...machineProps
}: RadioCardProps) {
  const { size = "md", appearance = "outline" } = useUIDefaults(
    "RadioCard",
    { size: sizeProp, appearance: appearanceProp },
    radioCardVariants
  )
  const generatedId = useId()
  const id = providedId || generatedId
  const invalid = validateStatus === "error"

  const service = useMachine(radioChoiceMachine, {
    ...machineProps,
    id,
    disabled,
    readOnly: readOnly && !disabled,
    required,
    orientation,
    invalid,
    onValueChange: ({ value: nextValue }: ValueChangeDetails) => {
      if (!(readOnly || disabled || isSilentChoiceReset(service.context))) {
        onValueChange?.(nextValue)
      }
    },
  })

  const api = connect(service, normalizeProps)
  const focusRef = useChoiceFocusRecovery()
  const styles = radioCardVariants({
    size,
    appearance,
    itemOrientation,
    align,
    justify,
  })
  const describedBy = useDescribedBy()
  const errors = useDescribedBy()

  return (
    <RadioCardContext.Provider
      value={{
        api,
        selectValue: (value) => service.context.set("value", value),
        readOnly: readOnly && !disabled,
        callerDescribedBy: ariaDescribedByProp,
        errorMessageId: errors.describedById,
        registerError: errors.registerDescription,
        ...describedBy,
        appearance,
        size,
        itemOrientation,
        align,
        justify,
        disabled,
        required,
        validateStatus,
      }}
    >
      <div
        className={styles.root({ className })}
        ref={(node) => {
          focusRef.current = node
          if (typeof ref === "function") {
            return ref(node)
          }
          if (ref) {
            ref.current = node
          }
        }}
        {...api.getRootProps()}
        aria-describedby={joinDescribedBy(
          ariaDescribedByProp,
          describedBy.describedById
        )}
        aria-errormessage={errors.describedById}
        aria-invalid={invalid || !!errors.describedById || undefined}
        aria-label={ariaLabel}
        aria-labelledby={
          ariaLabelledBy ??
          (ariaLabel ? undefined : api.getRootProps()["aria-labelledby"])
        }
        role="radiogroup"
        tabIndex={-1}
      >
        {children}
      </div>
    </RadioCardContext.Provider>
  )
}

type RadioCardLabelProps = Omit<
  ComponentPropsWithoutRef<typeof Label>,
  "disabled" | "required"
> & {
  disabled?: boolean
  required?: boolean
  ref?: Ref<HTMLLabelElement>
}

RadioCard.Label = function RadioCardLabel({
  children,
  disabled,
  required,
  size: sizeProp,
  ...props
}: RadioCardLabelProps) {
  const {
    api,
    size,
    disabled: groupDisabled,
    required: groupRequired,
  } = useRadioCardContext()
  const labelProps = mergeProps(props, api.getLabelProps())

  return (
    <Label
      disabled={disabled ?? groupDisabled}
      required={required ?? groupRequired}
      size={sizeProp ?? size}
      {...labelProps}
    >
      {children}
    </Label>
  )
}

export type RadioCardItemProps = Omit<
  ComponentPropsWithoutRef<"label">,
  "value"
> &
  ItemProps & {
    ref?: Ref<HTMLLabelElement>
  }

RadioCard.Item = function RadioCardItem({
  value,
  disabled,
  invalid,
  children,
  className,
  ref,
  ...props
}: RadioCardItemProps) {
  const { api, size, appearance } = useRadioCardContext()
  const styles = radioCardVariants({ size, appearance })
  const itemProps = { value, disabled, invalid }
  const descriptions = useDescribedBy()
  const mergedItemProps = mergeProps(props, api.getItemProps(itemProps))

  return (
    <RadioCardItemContext.Provider value={{ itemProps, ...descriptions }}>
      {/* The compound hidden input is rendered by children and shares these Zag item props. */}
      <label
        className={styles.item({ className })}
        ref={ref}
        {...mergedItemProps}
      >
        {children}
      </label>
    </RadioCardItemContext.Provider>
  )
}

type RadioCardItemHiddenInputProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "type" | "value"
> & {
  ref?: Ref<HTMLInputElement>
}

RadioCard.ItemHiddenInput = function RadioCardItemHiddenInput({
  className,
  ref,
  ...props
}: RadioCardItemHiddenInputProps) {
  const {
    api,
    selectValue,
    size,
    appearance,
    readOnly,
    callerDescribedBy,
    describedById,
    errorMessageId,
    validateStatus,
  } = useRadioCardContext()
  const { itemProps, describedById: itemDescriptionId } =
    useRadioCardItemContext()
  const styles = radioCardVariants({ size, appearance })
  const hiddenInputProps = getControlledChoiceInputProps(
    mergeChoiceInputProps(
      props,
      commitRadioClick(api.getItemHiddenInputProps(itemProps), readOnly, () =>
        selectValue(itemProps.value)
      )
    ),
    api.getItemState(itemProps).checked
  )

  return (
    <input
      className={styles.hiddenInput({ className })}
      ref={ref}
      {...hiddenInputProps}
      aria-describedby={joinDescribedBy(
        props["aria-describedby"],
        callerDescribedBy,
        describedById,
        itemDescriptionId
      )}
      aria-errormessage={
        validateStatus === "error" || errorMessageId
          ? errorMessageId
          : undefined
      }
      aria-invalid={
        api.getItemState(itemProps).invalid || !!errorMessageId || undefined
      }
      disabled={api.getItemState(itemProps).disabled}
      onKeyDown={(event) => {
        hiddenInputProps.onKeyDown?.(event)
        if (!readOnly) {
          handleChoiceArrowKey(event)
        }
      }}
      onKeyDownCapture={(event) => {
        props.onKeyDownCapture?.(event)
        if (
          readOnly &&
          [
            " ",
            "ArrowLeft",
            "ArrowRight",
            "ArrowUp",
            "ArrowDown",
            "Home",
            "End",
          ].includes(event.key)
        ) {
          event.preventDefault()
          event.stopPropagation()
        }
      }}
      readOnly={readOnly}
    />
  )
}

type RadioCardItemControlProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

RadioCard.ItemControl = function RadioCardItemControl({
  children,
  className,
  ref,
  ...props
}: RadioCardItemControlProps) {
  const { api, size, appearance, itemOrientation, align, justify } =
    useRadioCardContext()
  const { itemProps } = useRadioCardItemContext()
  const styles = radioCardVariants({
    size,
    appearance,
    itemOrientation,
    align,
    justify,
  })
  const itemControlProps = mergeProps(props, api.getItemControlProps(itemProps))

  return (
    <div
      className={styles.itemControl({ className })}
      ref={ref}
      {...itemControlProps}
      aria-hidden={undefined}
    >
      {children}
    </div>
  )
}

type RadioCardItemContentProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

RadioCard.ItemContent = function RadioCardItemContent({
  children,
  className,
  ref,
  ...props
}: RadioCardItemContentProps) {
  const { size, appearance, itemOrientation, align } = useRadioCardContext()
  const styles = radioCardVariants({
    size,
    appearance,
    itemOrientation,
    align,
  })

  return (
    <div className={styles.itemContent({ className })} ref={ref} {...props}>
      {children}
    </div>
  )
}

type RadioCardItemTextProps = ComponentPropsWithoutRef<"span"> & {
  ref?: Ref<HTMLSpanElement>
}

RadioCard.ItemText = function RadioCardItemText({
  children,
  className,
  ref,
  ...props
}: RadioCardItemTextProps) {
  const { api, size, appearance, itemOrientation, align } =
    useRadioCardContext()
  const { itemProps } = useRadioCardItemContext()
  const styles = radioCardVariants({
    size,
    appearance,
    itemOrientation,
    align,
  })
  const itemTextProps = mergeProps(props, api.getItemTextProps(itemProps))

  return (
    <span
      className={styles.itemText({ className })}
      ref={ref}
      {...itemTextProps}
    >
      {children}
    </span>
  )
}

type RadioCardItemDescriptionProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

RadioCard.ItemDescription = function RadioCardItemDescription({
  children,
  className,
  ref,
  ...props
}: RadioCardItemDescriptionProps) {
  const { api, size, appearance, align } = useRadioCardContext()
  const { itemProps, registerDescription } = useRadioCardItemContext()
  const generatedId = useId()
  const id = props.id ?? generatedId
  useRegisterDescription(id, registerDescription)
  const styles = radioCardVariants({
    size,
    appearance,
    align,
  })
  const itemState = api.getItemState(itemProps)

  return (
    <div
      className={styles.itemDescription({ className })}
      data-disabled={itemState.disabled || undefined}
      data-part="item-description"
      data-state={itemState.checked ? "checked" : "unchecked"}
      ref={ref}
      {...props}
      id={id}
    >
      {children}
    </div>
  )
}

type RadioCardItemIndicatorProps = Omit<
  ComponentPropsWithoutRef<"span">,
  "children"
> & {
  ref?: Ref<HTMLSpanElement>
}

RadioCard.ItemIndicator = function RadioCardItemIndicator({
  className,
  ref,
  ...props
}: RadioCardItemIndicatorProps) {
  const { api, size, appearance } = useRadioCardContext()
  const { itemProps } = useRadioCardItemContext()
  const styles = radioCardVariants({ size, appearance })
  const itemState = api.getItemState(itemProps)

  return (
    <span
      aria-hidden="true"
      className={styles.itemIndicator()}
      data-disabled={itemState.disabled || undefined}
      data-part="item-indicator"
      data-scope="radio-group"
      data-state={itemState.checked ? "checked" : "unchecked"}
      ref={ref}
      {...props}
    >
      <span
        className={styles.itemIndicatorContent()}
        data-disabled={itemState.disabled || undefined}
        data-state={itemState.checked ? "checked" : "unchecked"}
      >
        <span className={styles.itemIndicatorMark({ className })} />
      </span>
    </span>
  )
}

type RadioCardItemAddonProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

RadioCard.ItemAddon = function RadioCardItemAddon({
  children,
  className,
  ref,
  ...props
}: RadioCardItemAddonProps) {
  const { api, size, appearance, align } = useRadioCardContext()
  const { itemProps, registerDescription } = useRadioCardItemContext()
  const generatedId = useId()
  const id = props.id ?? generatedId
  useRegisterDescription(id, registerDescription)
  const styles = radioCardVariants({
    size,
    appearance,
    align,
  })
  const itemState = api.getItemState(itemProps)

  return (
    <div
      className={styles.itemAddon({ className })}
      data-disabled={itemState.disabled || undefined}
      data-part="item-addon"
      data-state={itemState.checked ? "checked" : "unchecked"}
      ref={ref}
      {...props}
      id={id}
    >
      {children}
    </div>
  )
}

type RadioCardStatusTextProps = Omit<
  ComponentPropsWithoutRef<typeof StatusTextComponent>,
  "status" | "size"
> & {
  status?: RadioCardValidateStatus
  size?: RadioCardSize
  ref?: Ref<HTMLDivElement>
}

RadioCard.StatusText = function RadioCardStatusText({
  status,
  size: sizeProp,
  showIcon,
  children,
  ...props
}: RadioCardStatusTextProps) {
  const { size, validateStatus, registerDescription, registerError } =
    useRadioCardContext()
  const generatedId = useId()
  const id = props.id ?? generatedId
  const effectiveSize = sizeProp ?? size
  const effectiveStatus = status ?? validateStatus
  useRegisterDescription(id, registerDescription)
  useRegisterDescription(
    id,
    effectiveStatus === "error" ? registerError : ignoreDescription
  )

  return (
    <StatusTextComponent
      showIcon={effectiveStatus !== "default" || showIcon}
      size={effectiveSize}
      status={effectiveStatus}
      {...props}
      id={id}
    >
      {children}
    </StatusTextComponent>
  )
}

export { radioCardVariants, useRadioCardContext }

RadioCard.displayName = "RadioCard"
