/**
 * FormTextarea — @techsio/ui-kit molecule.
 *
 * @component FormTextarea
 * @componentVersion v2.0.0
 * @skill form-textarea-usage
 * @changelog libs/ui/stories/changelog/changelog.stories.tsx
 *
 * Versioning is enforced at commit by scripts/check-skill-sync.mjs: @componentVersion must match
 * the form-textarea-usage skill's component_version and a changelog entry. Bump all three together.
 */
import { cloneElement, isValidElement, useId } from "react"
import type { ReactNode } from "react"

import { Label } from "../atoms/label"
import { StatusText } from "../atoms/status-text"
import type { StatusTextProps } from "../atoms/status-text"
import { Textarea } from "../atoms/textarea"
import type { TextareaProps } from "../atoms/textarea"
import { joinDescribedBy } from "../internal/described-by"
import { useUIDefaults } from "../theme/ui-provider"

type ValidateStatus = "default" | "error" | "success" | "warning"

type FormTextareaProps = TextareaProps & {
  /** Links the label to the control; generated when omitted or empty. */
  id?: string
  label: ReactNode
  validateStatus?: ValidateStatus
  helpText?: ReactNode
  /** Validation state icons always remain enabled. */
  showHelpTextIcon?: boolean
  /** Screen-reader text for the required state. Pass a translation; "" omits it. Defaults to "(required)". */
  requiredLabel?: string
}

// The legacy Raw export accepts precomposed StatusText as well as plain copy.
// Both entry points keep the same label and feedback accessibility guarantees.
export function FormTextareaRaw({
  id,
  label,
  validateStatus = "default",
  helpText,
  showHelpTextIcon,
  size: sizeProp,
  required,
  requiredLabel,
  disabled,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  "aria-errormessage": ariaErrorMessage,
  ...props
}: FormTextareaProps) {
  const { size = "md" } = useUIDefaults(
    "Textarea",
    { size: sizeProp },
    { size: ["sm", "md", "lg"] }
  )
  const generatedId = useId()
  const generatedMessageId = useId()
  const controlId = id || generatedId
  const hasHelpText =
    helpText !== undefined &&
    helpText !== null &&
    helpText !== false &&
    helpText !== ""
  const suppliedMessage =
    isValidElement<StatusTextProps>(helpText) && helpText.type === StatusText
      ? helpText
      : undefined
  const messageId = suppliedMessage?.props.id || generatedMessageId
  const status =
    validateStatus === "default"
      ? (suppliedMessage?.props.status ?? validateStatus)
      : validateStatus
  const invalid = status === "error"
  const messageProps = {
    id: messageId,
    status,
    size,
    showIcon: status !== "default" || showHelpTextIcon,
  }

  return (
    <div className="flex flex-col gap-form-field-gap">
      <Label
        disabled={disabled}
        htmlFor={controlId}
        required={required}
        requiredLabel={requiredLabel}
        size={size}
      >
        {label}
      </Label>
      <Textarea
        {...props}
        aria-describedby={joinDescribedBy(
          ariaDescribedBy,
          hasHelpText ? messageId : undefined
        )}
        aria-errormessage={joinDescribedBy(
          ariaErrorMessage,
          invalid && hasHelpText ? messageId : undefined
        )}
        aria-invalid={invalid ? true : ariaInvalid}
        disabled={disabled}
        id={controlId}
        required={required}
        size={size}
        validateStatus={status}
      />
      {hasHelpText &&
        (suppliedMessage ? (
          cloneElement(suppliedMessage, messageProps)
        ) : (
          <StatusText {...messageProps}>{helpText}</StatusText>
        ))}
    </div>
  )
}

export function FormTextarea(props: FormTextareaProps) {
  return <FormTextareaRaw {...props} />
}
