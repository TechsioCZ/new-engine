/**
 * FormNumericInput — @techsio/ui-kit molecule.
 *
 * @component FormNumericInput
 * @componentVersion v1.4.0
 * @skill form-numeric-input-usage
 * @changelog libs/ui/stories/changelog/changelog.stories.tsx
 *
 * Versioning is enforced at commit by scripts/check-skill-sync.mjs: @componentVersion must match
 * the form-numeric-input-usage skill's component_version and a changelog entry. Bump all three together.
 */
import { useId } from "react"
import type { ReactNode } from "react"

import { Label } from "../atoms/label"
import { NumericInput } from "../atoms/numeric-input"
import type { NumericInputProps } from "../atoms/numeric-input"
import { StatusText } from "../atoms/status-text"
import { joinDescribedBy } from "../internal/described-by"
import { useUIDefaults } from "../theme/ui-provider"

type ValidateStatus = "default" | "error" | "success" | "warning"

type FormNumericInputProps = Omit<NumericInputProps, "children"> & {
  id?: string
  label: ReactNode
  validateStatus?: ValidateStatus
  helpText?: ReactNode
  showHelpTextIcon?: boolean
  /** Screen-reader text for the required state. Pass a translation; "" omits it. Defaults to "(required)". */
  requiredLabel?: string
  children: ReactNode
}

export function FormNumericInput({
  id,
  ids,
  label,
  validateStatus = "default",
  helpText,
  showHelpTextIcon = validateStatus !== "default",
  size: sizeProp,
  required,
  requiredLabel,
  disabled,
  describedBy,
  "aria-describedby": ariaDescribedBy,
  "aria-errormessage": ariaErrorMessage,
  children,
  ...numericInputProps
}: FormNumericInputProps) {
  const { size = "md" } = useUIDefaults(
    "NumericInput",
    { size: sizeProp },
    { size: ["sm", "md", "lg"] }
  )
  const generatedId = useId()
  // The label must point at the real input. Zag only uses our id for the
  // input when one is given, otherwise it generates `number-input:<id>:input`
  // and the label's htmlFor dangles — so always pass a concrete id.
  const fieldId = id || generatedId
  const inputId = ids?.input ?? fieldId
  const helpTextId = useId()
  const hasHelpText =
    helpText !== undefined &&
    helpText !== null &&
    helpText !== false &&
    helpText !== ""
  const mergedDescribedBy = joinDescribedBy(
    describedBy,
    ariaDescribedBy,
    hasHelpText ? helpTextId : undefined
  )

  return (
    <div className="flex flex-col gap-form-field-gap">
      <Label
        disabled={disabled}
        htmlFor={inputId}
        required={required}
        requiredLabel={requiredLabel}
        size={size}
      >
        {label}
      </Label>

      <NumericInput
        {...numericInputProps}
        aria-errormessage={joinDescribedBy(
          ariaErrorMessage,
          validateStatus === "error" && hasHelpText ? helpTextId : undefined
        )}
        describedBy={mergedDescribedBy}
        disabled={disabled}
        id={fieldId}
        ids={ids}
        invalid={validateStatus === "error" || numericInputProps.invalid}
        required={required}
        size={size}
        validateStatus={validateStatus}
      >
        {children}
      </NumericInput>

      {hasHelpText && (
        <StatusText
          id={helpTextId}
          showIcon={validateStatus !== "default" || showHelpTextIcon}
          size={size}
          status={validateStatus}
        >
          {helpText}
        </StatusText>
      )}
    </div>
  )
}
