/**
 * PhoneInput — @techsio/ui-kit molecule.
 *
 * @component PhoneInput
 * @componentVersion v1.3.1
 * @skill phone-input-usage
 * @changelog libs/ui/stories/changelog/changelog.stories.tsx
 *
 * Versioning is enforced at commit by scripts/check-skill-sync.mjs: @componentVersion must match
 * the phone-input-usage skill's component_version and a changelog entry. Bump all three together.
 */
import {
  AsYouType,
  formatIncompletePhoneNumber,
  getCountryCallingCode,
  isSupportedCountry,
  parseIncompletePhoneNumber,
  parsePhoneNumberFromString,
} from "libphonenumber-js/max"
import type { CountryCode, E164Number } from "libphonenumber-js/max"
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
  ChangeEventHandler,
  ComponentPropsWithoutRef,
  ReactNode,
  Ref,
} from "react"
import type { VariantProps } from "tailwind-variants"

import type { IconProps } from "../atoms/icon"
import { Input as InputComponent } from "../atoms/input"
import type { InputProps } from "../atoms/input"
import { Label } from "../atoms/label"
import type { LabelProps } from "../atoms/label"
import { StatusText as StatusTextComponent } from "../atoms/status-text"
import {
  joinDescribedBy,
  useDescribedBy,
  useRegisterDescription,
} from "../internal/described-by"
import type { DescribedBy } from "../internal/described-by"
import { subscribeOwnerFormReset } from "../internal/form-control-lifecycle"
import { useUiMessages } from "../messages/ui-messages-provider"
import { useUIDefaults } from "../theme/ui-provider"
import { tv } from "../utils"
import { Select } from "./select"

export type PhoneInputSize = "sm" | "md" | "lg"
export type PhoneInputValidateStatus =
  | "default"
  | "error"
  | "success"
  | "warning"

export type PhoneInputCountry = {
  value: CountryCode
  label: ReactNode
  disabled?: boolean
  displayValue?: string
  name?: string
  flag?: ReactNode
  callingCode?: string
  [key: string]: unknown
}

export type PhoneInputValueChangeDetails = {
  value: string
  e164: E164Number | ""
  country: CountryCode
  callingCode: string
  nationalNumber: string
  isPossible: boolean
  isValid: boolean
}

export type PhoneInputCountryChangeDetails = PhoneInputValueChangeDetails & {
  countryItem: PhoneInputCountry
}

type PhoneInputValueDetailsOptions = {
  countries?: PhoneInputCountry[]
  syncCountryFromValue?: boolean
}

const phoneDigit = /\d/
const phoneNonDigits = /\D/g

// English defaults. PhoneInput localizes these from the UiMessagesProvider catalog when no countries are passed.
export const defaultPhoneInputCountries: PhoneInputCountry[] = [
  { value: "SK", label: "Slovakia", name: "Slovakia" },
  { value: "CZ", label: "Czechia", name: "Czechia" },
  { value: "HU", label: "Hungary", name: "Hungary" },
  { value: "RO", label: "Romania", name: "Romania" },
  { value: "PL", label: "Poland", name: "Poland" },
  { value: "AT", label: "Austria", name: "Austria" },
  { value: "DE", label: "Germany", name: "Germany" },
]

const phoneInputVariants = tv({
  slots: {
    root: ["relative flex w-full flex-col gap-phone-input"],
    control: [
      "form-control-base",
      "relative flex w-full min-w-0 items-center overflow-clip",
      "text-phone-input-fg",
      "hover:border-phone-input-border-hover hover:bg-phone-input-bg-interaction",
      "phone-input-focus",
      "data-[disabled]:cursor-not-allowed",
      "data-[disabled]:border-phone-input-border-disabled",
      "data-[disabled]:bg-phone-input-bg-disabled",
      "data-[disabled]:text-phone-input-fg-disabled",
      "data-[validation=error]:border-(length:--border-width-validation)",
      "data-[validation=error]:border-phone-input-border-danger",
      "data-[validation=success]:border-(length:--border-width-validation)",
      "data-[validation=success]:border-phone-input-border-success",
      "data-[validation=warning]:border-(length:--border-width-validation)",
      "data-[validation=warning]:border-phone-input-border-warning",
      "transition-colors duration-200 motion-reduce:transition-none",
    ],
    countrySelectRoot: ["contents"],
    countrySelectControl: ["h-full w-auto shrink-0"],
    countryTrigger: [
      "shrink-0",
      "bg-phone-input-trigger-bg-base",
      "hover:bg-phone-input-bg-interaction",
      "border-(length:--border-phone-input-trigger)",
      "focus-visible:outline-hidden",
      "w-phone-input-trigger gap-phone-input-country-trigger px-phone-input-country-trigger",
      "focus-visible:bg-phone-input-bg-interaction",
      // Sits flush against the input: round only the leading (left) corners to
      // match the control; keep the trailing (right) edge square so the hover
      // fill meets the input with no rounded notch.
      "rounded-e-none",
    ],
    countryValue: ["flex items-center gap-phone-input-country-value"],
    countryFlag: [
      "inline-flex min-w-phone-input-country-flag items-center justify-center",
      "rounded-phone-input-country-flag",
      "font-medium text-phone-input-country-flag uppercase",
    ],
    countryCallingCode: [
      "font-medium text-phone-input-country-calling-code-fg",
    ],
    input: [
      "min-w-0 flex-1 border-0 read-only:enabled:cursor-text!",
      "bg-phone-input-input-bg-base",
      "text-phone-input-fg",
      "placeholder:text-phone-input-fg-placeholder",
      "hover:bg-phone-input-input-bg-hover",
      // `focus-within` on the field itself matches like `:focus`. A field keeps its focus
      // style on mouse focus too: `type="date"` and other non-text inputs do not match
      // `:focus-visible` on click.
      "focus-within:bg-phone-input-input-bg-focus",
      "focus-visible:outline-hidden",
      "disabled:text-phone-input-fg-disabled",
    ],
    itemContent: ["flex min-w-0 items-center gap-phone-input-item"],
    itemMeta: ["phone-input-item-meta shrink-0 text-phone-input-item-meta-fg"],
  },
  variants: {
    size: {
      sm: {
        control: "h-form-control-sm rounded-phone-input-sm text-phone-input-sm",
        input: "text-phone-input-sm",
      },
      md: {
        control: "h-form-control-md rounded-phone-input-md text-phone-input-md",
        input: "text-phone-input-md",
      },
      lg: {
        control: "h-form-control-lg rounded-phone-input-lg text-phone-input-lg",
        input: "text-phone-input-lg",
      },
    },
  },
  defaultVariants: {
    size: "md",
  },
})

type PhoneInputContextValue = {
  countries: PhoneInputCountry[]
  selectedCountry: CountryCode
  selectedCountryItem: PhoneInputCountry
  setCountryValue: (country: CountryCode) => void
  countryName?: string
  form?: string
  size: PhoneInputSize
  inputId: string
  inputValue: string
  setInputValue: (value: string) => void
  onFormReset: () => void
  setResetting: (resetting: boolean) => void
  details: PhoneInputValueChangeDetails
  disabled: boolean
  nativeValidation: boolean
  nativeValidationMessage: string
  readOnly: boolean
  required: boolean
  validateStatus: PhoneInputValidateStatus
  statusTextId: string
  errorDescriptions: DescribedBy
} & DescribedBy

const PhoneInputContext = createContext<PhoneInputContextValue | null>(null)

function usePhoneInputContext() {
  const context = useContext(PhoneInputContext)
  if (!context) {
    throw new Error("PhoneInput components must be used within PhoneInput")
  }
  return context
}

type PhoneInputItemContextValue = {
  item: PhoneInputCountry
}

const PhoneInputItemContext = createContext<PhoneInputItemContextValue | null>(
  null
)

function usePhoneInputItemContext() {
  const context = useContext(PhoneInputItemContext)
  if (!context) {
    throw new Error(
      "PhoneInput item components must be used within PhoneInput.Item"
    )
  }
  return context
}

export type PhoneInputProps = VariantProps<typeof phoneInputVariants> &
  Omit<ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange"> & {
    countries?: PhoneInputCountry[]
    value?: string
    defaultValue?: string
    country?: CountryCode
    defaultCountry?: CountryCode
    name?: string
    countryName?: string
    form?: string
    required?: boolean
    disabled?: boolean
    readOnly?: boolean
    nativeValidation?: boolean
    nativeValidationMessage?: string
    validateStatus?: PhoneInputValidateStatus
    onValueChange?: (details: PhoneInputValueChangeDetails) => void
    onCountryChange?: (details: PhoneInputCountryChangeDetails) => void
    ref?: Ref<HTMLDivElement>
  }

export function PhoneInput({
  countries: countriesProp,
  value,
  defaultValue = "",
  country,
  defaultCountry = "CZ",
  name,
  countryName,
  form,
  required = false,
  disabled = false,
  readOnly = false,
  nativeValidation = false,
  nativeValidationMessage,
  validateStatus = "default",
  onValueChange,
  onCountryChange,
  size: sizeProp,
  id: providedId,
  className,
  children,
  ref,
  ...props
}: PhoneInputProps) {
  const { size = "md" } = useUIDefaults(
    "PhoneInput",
    { size: sizeProp },
    phoneInputVariants
  )
  const messages = useUiMessages()
  const generatedId = useId()
  const id = providedId || generatedId
  const localizedDefaultCountries = useMemo(
    () =>
      localizePhoneInputCountries(
        defaultPhoneInputCountries,
        messages.phoneInput.countries
      ),
    [messages]
  )
  const countries = useMemo(
    () =>
      normalizePhoneInputCountries(
        countriesProp && countriesProp.length > 0
          ? countriesProp
          : localizedDefaultCountries
      ),
    [countriesProp, localizedDefaultCountries]
  )
  const resolvedNativeValidationMessage =
    nativeValidationMessage ?? messages.phoneInput.invalid
  const fallbackCountry = resolveCountry(
    countries,
    getInitialCountry(value ?? defaultValue, defaultCountry, countries)
  )

  const [internalCountry, setInternalCountry] =
    useState<CountryCode>(fallbackCountry)
  const selectedCountry = resolveCountry(countries, country ?? internalCountry)
  const selectedCountryItem = getCountryItem(countries, selectedCountry)
  const previousControlledValueRef = useRef(value)

  const [internalValue, setInternalValue] = useState(() =>
    formatPhoneInputValue(defaultValue, selectedCountry)
  )
  const isValueControlled = value !== undefined
  const inputValue = isValueControlled
    ? formatPhoneInputValue(value, selectedCountry)
    : internalValue

  const details = useMemo(
    () =>
      getPhoneInputValueDetailsInternal(inputValue, selectedCountry, {
        countries,
      }),
    [countries, inputValue, selectedCountry]
  )
  const nativeFormValue = details.isValid ? details.e164 : inputValue
  const resetting = useRef(false)
  const setResetting = (pendingReset: boolean) => {
    resetting.current = pendingReset
  }
  const onFormReset = () => {
    const resetCountry = resolveCountry(
      countries,
      country ??
        getInitialCountry(value ?? defaultValue, defaultCountry, countries)
    )
    if (country === undefined) {
      setInternalCountry(resetCountry)
    }
    if (!isValueControlled) {
      setInternalValue(formatPhoneInputValue(defaultValue, resetCountry))
    }
  }

  useEffect(() => {
    if (
      !isValueControlled ||
      country ||
      value === previousControlledValueRef.current
    ) {
      return
    }

    previousControlledValueRef.current = value

    const nextCountry = getCountryFromValue(value ?? "", countries)

    if (nextCountry && nextCountry !== internalCountry) {
      setInternalCountry(nextCountry)
    }
  }, [countries, country, internalCountry, isValueControlled, value])

  const setInputValue = (nextValue: string) => {
    if (disabled || readOnly) {
      return
    }
    const nextDetails = getPhoneInputValueDetailsInternal(
      nextValue,
      selectedCountry,
      {
        countries,
        syncCountryFromValue: true,
      }
    )
    const didChangeCountry = nextDetails.country !== selectedCountry

    if (!isValueControlled) {
      setInternalValue(nextDetails.value)
    }

    if (didChangeCountry && !country) {
      setInternalCountry(nextDetails.country)
    }

    if (didChangeCountry) {
      onCountryChange?.({
        ...nextDetails,
        countryItem: getCountryItem(countries, nextDetails.country),
      })
    }

    onValueChange?.(nextDetails)
  }

  const setCountryValue = (nextCountry: CountryCode) => {
    if (disabled || readOnly || resetting.current) {
      return
    }
    const nextCountryItem = getCountryItem(countries, nextCountry)
    const nextDetails = getPhoneInputValueDetailsInternal(
      inputValue,
      nextCountry,
      {
        countries,
      }
    )

    if (!country) {
      setInternalCountry(nextCountry)
    }

    if (!isValueControlled) {
      setInternalValue(nextDetails.value)
    }

    onCountryChange?.({
      ...nextDetails,
      countryItem: nextCountryItem,
    })
    onValueChange?.(nextDetails)
  }

  const styles = phoneInputVariants({ size })
  const describedBy = useDescribedBy()
  const errorDescriptions = useDescribedBy()

  return (
    <PhoneInputContext.Provider
      value={{
        countries,
        selectedCountry,
        selectedCountryItem,
        setCountryValue,
        countryName,
        form,
        size,
        inputId: `${id}-input`,
        inputValue,
        setInputValue,
        onFormReset,
        setResetting,
        details,
        disabled,
        nativeValidation,
        nativeValidationMessage: resolvedNativeValidationMessage,
        readOnly,
        required,
        validateStatus,
        statusTextId: `${id}-status`,
        ...describedBy,
        errorDescriptions,
      }}
    >
      {name && (
        <input
          disabled={disabled}
          form={form}
          name={name}
          type="hidden"
          value={nativeFormValue}
        />
      )}
      <div
        className={styles.root({ className })}
        data-disabled={disabled || undefined}
        ref={ref}
        {...props}
      >
        {children}
      </div>
    </PhoneInputContext.Provider>
  )
}

type PhoneInputLabelProps = Omit<LabelProps, "htmlFor" | "size">

PhoneInput.Label = function PhoneInputLabel({
  children,
  ...props
}: PhoneInputLabelProps) {
  const { disabled, inputId, required, size } = usePhoneInputContext()

  return (
    <Label
      disabled={disabled}
      htmlFor={inputId}
      required={required}
      size={size}
      {...props}
    >
      {children}
    </Label>
  )
}

type PhoneInputControlProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

PhoneInput.Control = function PhoneInputControl({
  children,
  className,
  ref,
  ...props
}: PhoneInputControlProps) {
  const { disabled, readOnly, size, validateStatus } = usePhoneInputContext()
  const styles = phoneInputVariants({ size })
  const validationDataAttrs =
    validateStatus === "default" ? {} : { "data-validation": validateStatus }

  return (
    <div
      className={styles.control({ className })}
      data-disabled={disabled || undefined}
      data-readonly={readOnly || undefined}
      ref={ref}
      {...validationDataAttrs}
      {...props}
    >
      {children}
    </div>
  )
}

type PhoneInputCountrySelectProps = {
  children: ReactNode
  className?: string
  closeOnSelect?: boolean
}

PhoneInput.CountrySelect = function PhoneInputCountrySelect({
  children,
  className,
  closeOnSelect = true,
}: PhoneInputCountrySelectProps) {
  const {
    countries,
    countryName,
    disabled,
    form,
    readOnly,
    selectedCountry,
    selectedCountryItem,
    setCountryValue,
    size,
  } = usePhoneInputContext()
  const styles = phoneInputVariants({ size })

  return (
    <Select
      className={styles.countrySelectRoot({ className })}
      closeOnSelect={closeOnSelect}
      disabled={disabled}
      form={form}
      items={countries}
      name={countryName}
      onValueChange={(selectDetails) => {
        const nextCountry = selectDetails.value[0]
        if (nextCountry && isSupportedCountry(nextCountry)) {
          setCountryValue(nextCountry)
        }
      }}
      readOnly={readOnly}
      size={size}
      value={[selectedCountry]}
    >
      <Select.Label className="sr-only">
        {getCountryDisplayValue(selectedCountryItem)} (+
        {getPhoneCountryCallingCode(selectedCountryItem)})
      </Select.Label>
      {children}
    </Select>
  )
}

type PhoneInputCountryPickerProps = {
  className?: string
  selectProps?: Omit<PhoneInputCountrySelectProps, "children">
  controlProps?: PhoneInputCountryControlProps
  triggerProps?: PhoneInputCountryTriggerProps
  positionerProps?: PhoneInputCountryPositionerProps
  contentProps?: PhoneInputCountryContentProps
}

PhoneInput.CountryPicker = function PhoneInputCountryPicker({
  className,
  selectProps,
  controlProps,
  triggerProps,
  positionerProps,
  contentProps,
}: PhoneInputCountryPickerProps) {
  const { countries } = usePhoneInputContext()

  return (
    <PhoneInput.CountrySelect
      {...selectProps}
      className={selectProps?.className ?? className}
    >
      <PhoneInput.CountryControl {...controlProps}>
        <PhoneInput.CountryTrigger {...triggerProps} />
      </PhoneInput.CountryControl>
      <PhoneInput.CountryPositioner {...positionerProps}>
        <PhoneInput.CountryContent {...contentProps}>
          {countries.map((item) => (
            <PhoneInput.CountryItem item={item} key={item.value}>
              <PhoneInput.CountryItemText />
              <PhoneInput.CountryItemMeta />
            </PhoneInput.CountryItem>
          ))}
        </PhoneInput.CountryContent>
      </PhoneInput.CountryPositioner>
    </PhoneInput.CountrySelect>
  )
}

type PhoneInputCountryControlProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

PhoneInput.CountryControl = function PhoneInputCountryControl({
  children,
  className,
  ref,
  ...props
}: PhoneInputCountryControlProps) {
  const { size } = usePhoneInputContext()
  const styles = phoneInputVariants({ size })

  return (
    <Select.Control
      className={styles.countrySelectControl({ className })}
      ref={ref}
      {...props}
    >
      {children}
    </Select.Control>
  )
}

type PhoneInputCountryTriggerProps = ComponentPropsWithoutRef<"button"> & {
  iconSize?: IconProps["size"]
  ref?: Ref<HTMLButtonElement>
}

PhoneInput.CountryTrigger = function PhoneInputCountryTrigger({
  children,
  className,
  ref,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: PhoneInputCountryTriggerProps) {
  const { selectedCountryItem, size } = usePhoneInputContext()
  const styles = phoneInputVariants({ size })

  return (
    <Select.Trigger
      // The trigger is a role="combobox", which takes no name from its content
      // (the flag is decorative), so name it after the visible country and code.
      aria-label={
        ariaLabel ??
        (ariaLabelledBy
          ? undefined
          : `${getCountryDisplayValue(selectedCountryItem)} (+${getPhoneCountryCallingCode(selectedCountryItem)})`)
      }
      aria-labelledby={ariaLabelledBy}
      className={styles.countryTrigger({ className })}
      ref={ref}
      {...props}
    >
      {children ?? (
        <PhoneInput.CountryValue>
          <PhoneInput.CountryFlag item={selectedCountryItem} />
          <PhoneInput.CountryCallingCode item={selectedCountryItem} />
        </PhoneInput.CountryValue>
      )}
    </Select.Trigger>
  )
}

type PhoneInputCountryValueProps = ComponentPropsWithoutRef<"span"> & {
  ref?: Ref<HTMLSpanElement>
}

PhoneInput.CountryValue = function PhoneInputCountryValue({
  children,
  className,
  ref,
  ...props
}: PhoneInputCountryValueProps) {
  const { size } = usePhoneInputContext()
  const styles = phoneInputVariants({ size })

  return (
    <span className={styles.countryValue({ className })} ref={ref} {...props}>
      {children}
    </span>
  )
}

type PhoneInputCountryFlagProps = ComponentPropsWithoutRef<"span"> & {
  item?: PhoneInputCountry
  ref?: Ref<HTMLSpanElement>
}

PhoneInput.CountryFlag = function PhoneInputCountryFlag({
  item,
  className,
  ref,
  ...props
}: PhoneInputCountryFlagProps) {
  const { selectedCountryItem, size } = usePhoneInputContext()
  const styles = phoneInputVariants({ size })

  return (
    <span className={styles.countryFlag({ className })} ref={ref} {...props}>
      {renderCountryFlag(item ?? selectedCountryItem)}
    </span>
  )
}

type PhoneInputCountryCallingCodeProps = ComponentPropsWithoutRef<"span"> & {
  item?: PhoneInputCountry
  ref?: Ref<HTMLSpanElement>
}

PhoneInput.CountryCallingCode = function PhoneInputCountryCallingCode({
  item,
  className,
  ref,
  ...props
}: PhoneInputCountryCallingCodeProps) {
  const { selectedCountryItem, size } = usePhoneInputContext()
  const styles = phoneInputVariants({ size })

  return (
    <span
      className={styles.countryCallingCode({ className })}
      ref={ref}
      {...props}
    >
      +{getPhoneCountryCallingCode(item ?? selectedCountryItem)}
    </span>
  )
}

type PhoneInputInputProps = Omit<
  InputProps,
  | "aria-invalid"
  | "defaultValue"
  | "disabled"
  | "form"
  | "id"
  | "inputMode"
  | "name"
  | "onChange"
  | "readOnly"
  | "required"
  | "size"
  | "type"
  | "value"
  | "variant"
> & {
  onChange?: ChangeEventHandler<HTMLInputElement>
}

PhoneInput.Input = function PhoneInputInput({
  className,
  onChange,
  placeholder,
  ref,
  ...props
}: PhoneInputInputProps) {
  const messages = useUiMessages()
  const {
    details,
    disabled,
    form,
    inputId,
    inputValue,
    nativeValidation,
    nativeValidationMessage,
    onFormReset,
    setResetting,
    readOnly,
    required,
    setInputValue,
    size,
    describedById,
    errorDescriptions,
    validateStatus,
  } = usePhoneInputContext()
  const styles = phoneInputVariants({ size })
  const inputRef = useRef<HTMLInputElement>(null)
  const setInputRef = useMemo(
    () => (node: HTMLInputElement | null) => {
      inputRef.current = node
      const cleanup = typeof ref === "function" ? ref(node) : undefined
      if (ref && typeof ref !== "function") {
        ref.current = node
      }
      return () => {
        inputRef.current = null
        if (typeof cleanup === "function") {
          cleanup()
        } else if (typeof ref === "function") {
          ref(null)
        } else if (ref) {
          ref.current = null
        }
      }
    },
    [ref]
  )
  const [compositionValue, setCompositionValue] = useState<string>()
  const [selection, setSelection] = useState<{
    value: string
    start: number
    end: number
    direction: "forward" | "backward" | "none" | null
  }>()
  const captureSelection = (input: HTMLInputElement) => {
    setSelection({
      value: input.value,
      start: input.selectionStart ?? input.value.length,
      end: input.selectionEnd ?? input.value.length,
      direction: input.selectionDirection,
    })
  }
  useLayoutEffect(() => {
    const input = inputRef.current
    if (
      !(input && selection) ||
      compositionValue !== undefined ||
      input.ownerDocument.activeElement !== input
    ) {
      return
    }
    // International paste drops the calling code from the visible national
    // number, so exclude those leading digits from both selection boundaries.
    const digits = (text: string) => text.replaceAll(phoneNonDigits, "").length
    const dropped = selection.value.startsWith("+")
      ? Math.max(0, digits(selection.value) - digits(input.value))
      : 0
    const map = (offset: number) => {
      const count = Math.max(
        0,
        digits(selection.value.slice(0, offset)) - dropped
      )
      if (count === 0) {
        return 0
      }
      let seen = 0
      for (let i = 0; i < input.value.length; i++) {
        if (phoneDigit.test(input.value[i] ?? "")) {
          seen += 1
          if (seen === count) {
            return i + 1
          }
        }
      }
      return input.value.length
    }
    input.setSelectionRange(
      map(selection.start),
      map(selection.end),
      selection.direction ?? undefined
    )
    setSelection(undefined)
  }, [compositionValue, selection])

  const resetHandlers = useRef({ onFormReset, setResetting })
  useLayoutEffect(() => {
    resetHandlers.current = { onFormReset, setResetting }
  })
  useEffect(() => {
    const input = inputRef.current
    if (!input) {
      return
    }
    return subscribeOwnerFormReset(
      input,
      () => resetHandlers.current.onFormReset(),
      {
        onResetStart: () => resetHandlers.current.setResetting(true),
        onResetEnd: () => resetHandlers.current.setResetting(false),
      }
    )
  }, [])

  useEffect(() => {
    const input = inputRef.current
    if (!input) {
      return
    }
    const beforeInput = (event: InputEvent) => {
      if (
        disabled ||
        readOnly ||
        event.isComposing ||
        !event.cancelable ||
        input.selectionStart !== input.selectionEnd
      ) {
        return
      }
      const range = getSeparatorDeletionRange(
        input.value,
        input.selectionStart ?? 0,
        event.inputType
      )
      if (!range) {
        return
      }
      const [start, end] = range
      event.preventDefault()
      input.setRangeText("", start, end, "start")
      // Reuse React's change path and consumer callback for this native edit.
      input.dispatchEvent(new Event("input", { bubbles: true }))
    }
    input.addEventListener("beforeinput", beforeInput)
    return () => input.removeEventListener("beforeinput", beforeInput)
  }, [disabled, readOnly])

  useEffect(() => {
    const input = inputRef.current

    if (!input) {
      return
    }

    const hasInvalidValue =
      nativeValidation &&
      inputValue.trim() !== "" &&
      !details.isValid &&
      !disabled &&
      !readOnly

    input.setCustomValidity(hasInvalidValue ? nativeValidationMessage : "")
  }, [
    details.isValid,
    disabled,
    inputValue,
    nativeValidation,
    nativeValidationMessage,
    readOnly,
  ])

  return (
    <InputComponent
      {...props}
      aria-describedby={joinDescribedBy(
        props["aria-describedby"],
        describedById
      )}
      aria-errormessage={
        validateStatus === "error" || errorDescriptions.describedById
          ? joinDescribedBy(
              props["aria-errormessage"],
              errorDescriptions.describedById
            )
          : undefined
      }
      aria-invalid={
        Boolean(errorDescriptions.describedById) ||
        validateStatus === "error" ||
        (nativeValidation && inputValue.trim() !== "" && !details.isValid) ||
        undefined
      }
      className={styles.input({ className })}
      disabled={disabled}
      form={form}
      id={inputId}
      inputMode="tel"
      name={undefined}
      onChange={(event) => {
        if (!(disabled || readOnly)) {
          if (
            (event.nativeEvent as InputEvent).isComposing ||
            compositionValue !== undefined
          ) {
            setCompositionValue(event.target.value)
          } else {
            captureSelection(event.target)
            setInputValue(event.target.value)
          }
          onChange?.(event)
        }
      }}
      onCompositionEnd={(event) => {
        setCompositionValue(undefined)
        if (!(disabled || readOnly)) {
          captureSelection(event.currentTarget)
          setInputValue(event.currentTarget.value)
        }
        props.onCompositionEnd?.(event)
      }}
      onCompositionStart={(event) => {
        setCompositionValue(event.currentTarget.value)
        props.onCompositionStart?.(event)
      }}
      placeholder={placeholder ?? messages.phoneInput.placeholder}
      readOnly={readOnly}
      ref={setInputRef}
      required={required}
      size={size}
      type="tel"
      value={compositionValue ?? inputValue}
    />
  )
}

type PhoneInputCountryPositionerProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

PhoneInput.CountryPositioner = function PhoneInputCountryPositioner({
  children,
  ...props
}: PhoneInputCountryPositionerProps) {
  return <Select.Positioner {...props}>{children}</Select.Positioner>
}

type PhoneInputCountryContentProps = ComponentPropsWithoutRef<"ul"> & {
  ref?: Ref<HTMLUListElement>
}

PhoneInput.CountryContent = function PhoneInputCountryContent({
  children,
  ...props
}: PhoneInputCountryContentProps) {
  return <Select.Content {...props}>{children}</Select.Content>
}

type PhoneInputCountryItemProps = ComponentPropsWithoutRef<"li"> & {
  item: PhoneInputCountry
  ref?: Ref<HTMLLIElement>
}

PhoneInput.CountryItem = function PhoneInputCountryItem({
  item,
  children,
  ...props
}: PhoneInputCountryItemProps) {
  return (
    <PhoneInputItemContext.Provider value={{ item }}>
      <Select.Item item={item} {...props}>
        {children}
      </Select.Item>
    </PhoneInputItemContext.Provider>
  )
}

type PhoneInputCountryItemTextProps = ComponentPropsWithoutRef<"span"> & {
  ref?: Ref<HTMLSpanElement>
}

PhoneInput.CountryItemText = function PhoneInputCountryItemText({
  children,
  ...props
}: PhoneInputCountryItemTextProps) {
  const { size } = usePhoneInputContext()
  const { item } = usePhoneInputItemContext()
  const styles = phoneInputVariants({ size })

  return (
    <Select.ItemText {...props}>
      {children ?? (
        <span className={styles.itemContent()}>
          <PhoneInput.CountryFlag item={item} />
          <span className="truncate">{item.label}</span>
        </span>
      )}
    </Select.ItemText>
  )
}

type PhoneInputCountryItemMetaProps = ComponentPropsWithoutRef<"span"> & {
  ref?: Ref<HTMLSpanElement>
}

PhoneInput.CountryItemMeta = function PhoneInputCountryItemMeta({
  children,
  className,
  ref,
  ...props
}: PhoneInputCountryItemMetaProps) {
  const { size } = usePhoneInputContext()
  const { item } = usePhoneInputItemContext()
  const styles = phoneInputVariants({ size })

  return (
    <span className={styles.itemMeta({ className })} ref={ref} {...props}>
      {children ?? `+${getPhoneCountryCallingCode(item)}`}
    </span>
  )
}

type PhoneInputCountryItemIndicatorProps = ComponentPropsWithoutRef<"span"> & {
  iconSize?: IconProps["size"]
  ref?: Ref<HTMLSpanElement>
}

PhoneInput.CountryItemIndicator = function PhoneInputCountryItemIndicator({
  ...props
}: PhoneInputCountryItemIndicatorProps) {
  return <Select.ItemIndicator {...props} />
}

PhoneInput.Positioner = PhoneInput.CountryPositioner
PhoneInput.Content = PhoneInput.CountryContent
PhoneInput.Item = PhoneInput.CountryItem
PhoneInput.ItemText = PhoneInput.CountryItemText
PhoneInput.ItemMeta = PhoneInput.CountryItemMeta
PhoneInput.ItemIndicator = PhoneInput.CountryItemIndicator

type PhoneInputStatusTextProps = ComponentPropsWithoutRef<"div"> & {
  status?: PhoneInputValidateStatus
  showIcon?: boolean
  ref?: Ref<HTMLDivElement>
}

PhoneInput.StatusText = function PhoneInputStatusText({
  status,
  showIcon,
  children,
  ...props
}: PhoneInputStatusTextProps) {
  const messageId = useId()
  const { size, validateStatus, registerDescription, errorDescriptions } =
    usePhoneInputContext()
  const id = props.id ?? messageId
  const resolvedStatus = status ?? validateStatus
  useRegisterDescription(id, registerDescription)
  useRegisterDescription(
    id,
    errorDescriptions.registerDescription,
    resolvedStatus === "error"
  )

  return (
    <StatusTextComponent
      showIcon={resolvedStatus === "default" ? showIcon : true}
      size={size}
      status={resolvedStatus}
      {...props}
      id={id}
    >
      {children}
    </StatusTextComponent>
  )
}

export function formatPhoneInputValue(
  value: string,
  country: CountryCode
): string {
  if (!value.trim()) {
    return ""
  }

  const parsedNumber = parsePhoneNumberFromString(value, country)
  if (parsedNumber?.country === country) {
    return formatNationalSignificantPhoneValue(
      parsedNumber.nationalNumber,
      country
    )
  }

  if (parsedNumber?.country) {
    return formatIncompletePhoneNumber(value, country)
  }

  return formatNationalSignificantPhoneValue(value, country)
}

export function getPhoneInputValueDetails(
  value: string,
  country: CountryCode
): PhoneInputValueChangeDetails {
  return getPhoneInputValueDetailsInternal(value, country)
}

function getPhoneInputValueDetailsInternal(
  value: string,
  country: CountryCode,
  options: PhoneInputValueDetailsOptions = {}
): PhoneInputValueChangeDetails {
  const parsedValue = parsePhoneNumberFromString(value, country)
  const valueCountry = parsedValue?.country
  const detailsCountry =
    options.syncCountryFromValue &&
    valueCountry &&
    isCountryAvailable(options.countries, valueCountry)
      ? valueCountry
      : country
  const formattedValue = formatPhoneInputValue(value, detailsCountry)
  const formatter = new AsYouType(detailsCountry)

  formatter.input(value)

  const parsedNumber =
    parsePhoneNumberFromString(value, detailsCountry) ??
    parsePhoneNumberFromString(formattedValue, detailsCountry)
  const hasCountryMismatch =
    !!parsedNumber?.country && parsedNumber.country !== detailsCountry
  const detailsNumber = hasCountryMismatch ? undefined : parsedNumber
  const formatterNumber = formatter.getNumber()
  const isPossible = hasCountryMismatch
    ? false
    : (detailsNumber?.isPossible() ?? formatter.isPossible())
  const isValid = hasCountryMismatch
    ? false
    : (detailsNumber?.isValid() ?? formatter.isValid())

  return {
    value: formattedValue,
    e164: isValid
      ? (detailsNumber?.number ?? formatter.getNumberValue() ?? "")
      : "",
    country: detailsCountry,
    callingCode: getPhoneCountryCallingCode(detailsCountry),
    nationalNumber: hasCountryMismatch
      ? ""
      : (detailsNumber?.nationalNumber.toString() ??
        formatterNumber?.nationalNumber ??
        ""),
    isPossible,
    isValid,
  }
}

function localizePhoneInputCountries(
  countries: PhoneInputCountry[],
  names: Partial<Record<string, string>>
): PhoneInputCountry[] {
  return countries.map((item) => {
    const name = names[item.value]
    return name === undefined ? item : { ...item, label: name, name }
  })
}

function normalizePhoneInputCountries(
  countries: PhoneInputCountry[]
): PhoneInputCountry[] {
  return countries.map((item) => {
    const displayValue = getCountryDisplayValue(item)

    if (item.displayValue === displayValue) {
      return item
    }

    return {
      ...item,
      displayValue,
    }
  })
}

function getCountryDisplayValue(item: PhoneInputCountry): string {
  if (item.displayValue) {
    return item.displayValue
  }

  if (item.name) {
    return item.name
  }

  return typeof item.label === "string" ? item.label : item.value
}

function isCountryAvailable(
  countries: PhoneInputCountry[] | undefined,
  country: CountryCode
): boolean {
  if (!isSupportedCountry(country)) {
    return false
  }

  return (
    !countries ||
    countries.some((item) => item.value === country && !item.disabled)
  )
}

function getInitialCountry(
  value: string,
  defaultCountry: CountryCode,
  countries: PhoneInputCountry[]
): CountryCode {
  const parsedCountry = getCountryFromValue(value, countries)

  if (parsedCountry) {
    return parsedCountry
  }

  return defaultCountry
}

function getCountryFromValue(
  value: string,
  countries: PhoneInputCountry[]
): CountryCode | undefined {
  const parsedCountry = parsePhoneNumberFromString(value)?.country

  return parsedCountry && isCountryAvailable(countries, parsedCountry)
    ? parsedCountry
    : undefined
}

function formatNationalSignificantPhoneValue(
  value: string,
  country: CountryCode
) {
  const callingCode = getPhoneCountryCallingCode(country)
  const incompleteValue = parseIncompletePhoneNumber(value)

  if (incompleteValue.startsWith("+")) {
    if (incompleteValue.startsWith(`+${callingCode}`)) {
      return stripCountryCallingCode(
        formatIncompletePhoneNumber(incompleteValue, country),
        callingCode
      )
    }

    return formatIncompletePhoneNumber(value, country)
  }

  return stripCountryCallingCode(
    formatIncompletePhoneNumber(`+${callingCode}${incompleteValue}`, country),
    callingCode
  )
}

function stripCountryCallingCode(value: string, callingCode: string) {
  const prefix = `+${callingCode}`

  return value.startsWith(prefix)
    ? value.slice(prefix.length).trimStart()
    : value
}

function resolveCountry(
  countries: PhoneInputCountry[],
  country: CountryCode
): CountryCode {
  const supportedCountry = isSupportedCountry(country) ? country : "SK"

  if (isCountryAvailable(countries, supportedCountry)) {
    return supportedCountry
  }

  return countries.find((item) => !item.disabled)?.value ?? "SK"
}

function getCountryItem(
  countries: PhoneInputCountry[],
  country: CountryCode
): PhoneInputCountry {
  return (
    countries.find((item) => item.value === country) ?? {
      value: country,
      label: country,
      name: country,
    }
  )
}

function getSeparatorDeletionRange(
  value: string,
  caret: number,
  inputType: string
) {
  const backward = inputType === "deleteContentBackward"
  const forward = inputType === "deleteContentForward"
  if (
    !(backward || forward) ||
    phoneDigit.test(value[backward ? caret - 1 : caret] ?? "")
  ) {
    return
  }
  let start = caret
  let end = caret
  if (backward) {
    while (start > 0 && !phoneDigit.test(value[start - 1] ?? "")) {
      start -= 1
    }
    start = Math.max(0, start - 1)
  } else {
    while (end < value.length && !phoneDigit.test(value[end] ?? "")) {
      end += 1
    }
    end = Math.min(value.length, end + 1)
  }
  return start === end ? undefined : ([start, end] as const)
}

function getPhoneCountryCallingCode(
  country: CountryCode | PhoneInputCountry
): string {
  const countryCode = typeof country === "string" ? country : country.value
  const callingCode = getCountryCallingCode(countryCode)

  if (typeof country !== "string" && country.callingCode === callingCode) {
    return country.callingCode
  }

  return callingCode
}

function renderCountryFlag(item: PhoneInputCountry) {
  return item.flag ?? item.value
}

export { phoneInputVariants, usePhoneInputContext }

PhoneInput.displayName = "PhoneInput"
