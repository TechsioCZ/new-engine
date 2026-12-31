/**
 * Slider — @techsio/ui-kit molecule.
 *
 * @component Slider
 * @componentVersion v1.5.1
 * @skill slider-usage
 * @changelog libs/ui/stories/changelog/changelog.stories.tsx
 *
 * Versioning is enforced at commit by scripts/check-skill-sync.mjs: @componentVersion must match
 * the slider-usage skill's component_version and a changelog entry. Bump all three together.
 */
import { mergeProps, normalizeProps, useMachine } from "@zag-js/react"
import {
  connect as connectSlider,
  machine as sliderMachine,
} from "@zag-js/slider"
import type { Service as SliderService } from "@zag-js/slider"
import { useEffect, useId, useMemo, useRef, useState } from "react"
import type { ComponentPropsWithRef } from "react"
import type { VariantProps } from "tailwind-variants"

import { Label } from "../atoms/label"
import { StatusText } from "../atoms/status-text"
import { joinDescribedBy } from "../internal/described-by"
import { subscribeOwnerFormReset } from "../internal/form-control-lifecycle"
import { useEffectiveDisabled } from "../internal/use-effective-disabled"
import { useUIDefaults } from "../theme/ui-provider"
import { slugify, tv } from "../utils"

// Zag dispatches native input events from a watcher that runs after React
// commits, outside the synchronous reset guard. Remember the reset projection.
const sliderResetValues = new WeakMap<object, string>()

// Zag tracks, writes and dispatches native input values from machine context.
// Compare in public units too: a new scale can change the unit count without
// changing the selection, or keep the same count for a different selection.
function createSliderMachine(scale: number): typeof sliderMachine {
  const actions = sliderMachine.implementations?.actions
  type Context = SliderService["context"]
  const formContext = (context: Context): Context => {
    if (scale === 1) {
      return context
    }
    const values = context.get("value").map((unit) => unit / scale)
    return {
      ...context,
      get(key) {
        const value = context.get(key)
        return key === "value" ? (values as typeof value) : value
      },
      hash(key) {
        return key === "value" ? values.join(",") : context.hash(key)
      },
    }
  }

  return {
    ...sliderMachine,
    watch(params) {
      sliderMachine.watch?.({ ...params, context: formContext(params.context) })
    },
    implementations: {
      ...sliderMachine.implementations,
      actions: {
        ...actions,
        syncInputElements(params) {
          actions?.syncInputElements?.({
            ...params,
            context: formContext(params.context),
          })
        },
        dispatchChangeEvent(params) {
          const resetValue = sliderResetValues.get(params.context)
          sliderResetValues.delete(params.context)
          if (resetValue === JSON.stringify(params.context.get("value"))) {
            return
          }
          actions?.dispatchChangeEvent?.({
            ...params,
            context: formContext(params.context),
          })
        },
      },
      effects: {
        ...sliderMachine.implementations?.effects,
        trackFormControlState() {
          /* Shared lifecycle below owns disabled and reset behavior. */
        },
      },
    },
  }
}

const sliderVariants = tv({
  slots: {
    root: [
      "flex w-full min-w-0 flex-col gap-slider",
      "data-[orientation=vertical]:h-full",
      "data-disabled:cursor-not-allowed",
    ],
    header: ["flex min-w-0 flex-wrap items-center justify-between gap-slider"],
    value: ["wrap-anywhere min-w-0 tabular-nums"],
    label: ["wrap-anywhere block min-w-0 font-medium"],
    control: [
      "relative grid min-h-slider-control place-items-center",
      "data-markers:mb-slider-marker-label",
      "data-[orientation=vertical]:h-full data-[orientation=vertical]:grid-rows-1",
    ],
    track: [
      "form-control-readonly flex-1 rounded-slider-track bg-slider-track-bg",
      "data-[orientation=horizontal]:w-full",
      "data-[orientation=vertical]:h-full",
      "data-disabled:bg-slider-track-bg-disabled",
      "border-(length:--border-width-slider) border-slider-border",
      "data-disabled:border-slider-border-disabled",
      "transition-colors duration-200 motion-reduce:transition-none",
      "hover:bg-slider-track-bg-hover",
      "data-[invalid=true]:border-(length:--border-width-validation)",
      "data-[invalid=true]:border-slider-border-error",
    ],
    range: [
      "h-full rounded-slider-track bg-slider-range-bg",
      "data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-full",
      "data-disabled:bg-slider-range-bg-disabled",
      "hover:bg-slider-range-bg-hover",
      "data-[invalid=true]:bg-slider-range-bg-error",
      "transition-colors duration-200 motion-reduce:transition-none",
    ],
    thumb: [
      "form-control-readonly flex items-center justify-center",
      "rounded-slider-thumb bg-slider-thumb-bg",
      "focus-visible:outline-(style:--default-ring-style) focus-visible:outline-(length:--default-ring-width)",
      "focus-visible:outline-slider-ring",
      "focus-visible:outline-offset-(length:--default-ring-offset)",
      "focus-visible:scale-110",
      "data-disabled:bg-slider-thumb-bg-disabled",
      "border-(length:--border-width-slider) border-slider-border",
      "data-disabled:border-slider-border-disabled",
      "hover:bg-slider-thumb-bg-hover",
      "cursor-grab data-disabled:cursor-not-allowed data-dragging:cursor-grabbing data-readonly:cursor-default",
      "shadow-slider-thumb",
    ],
    markerGroup: ["relative flex h-full items-center"],
    marker: [
      "relative flex h-full flex-col items-center justify-center",
      "data-[orientation=vertical]:w-full",
      "data-[orientation=vertical]:h-marker-vertical",
      "data-[orientation=vertical]:flex-row",
    ],
    markerLine: [
      "h-full w-slider-marker bg-slider-marker-bg",
      "data-[orientation=vertical]:h-slider-marker data-[orientation=vertical]:w-full",
    ],
    markerText: [
      "absolute top-full",
      "data-[orientation=vertical]:start-full data-[orientation=vertical]:top-0",
      "data-[orientation=vertical]:h-full",
      "data-[orientation=vertical]:p-marker-text",
    ],
  },
  variants: {
    size: {
      sm: {
        root: "text-slider-sm",
        track: [
          "h-slider-track-sm data-[orientation=vertical]:w-slider-track-sm",
        ],
        thumb: ["w-slider-thumb-sm", "h-slider-thumb-sm"],
      },
      md: {
        root: "text-slider-md",
        track: [
          "h-slider-track-md data-[orientation=vertical]:w-slider-track-md",
        ],
        thumb: ["w-slider-thumb-md", "h-slider-thumb-md"],
      },
      lg: {
        root: "text-slider-lg",
        track: [
          "h-slider-track-lg data-[orientation=vertical]:w-slider-track-lg",
        ],
        thumb: ["w-slider-thumb-lg", "h-slider-thumb-lg"],
      },
    },
  },
  defaultVariants: {
    size: "md",
  },
})

/** Ref and focus events target the actual focusable `role="slider"` thumb, not its hidden input. */
export type SliderThumbProps = Pick<
  ComponentPropsWithRef<"div">,
  "ref" | "onFocus" | "onBlur"
>

export type SliderProps = VariantProps<typeof sliderVariants> & {
  id?: string
  name?: string
  form?: string
  label?: string
  /**
   * One distinct accessible name per thumb, including sliders with a visible `label`
   * (e.g. `["Minimum price", "Maximum price"]`).
   */
  "aria-label"?: string[]
  "aria-describedby"?: string
  "aria-errormessage"?: string
  validateStatus?: "default" | "error" | "success" | "warning"
  helpText?: string
  showHelpTextIcon?: boolean
  value?: number[]
  defaultValue?: number[]
  min?: number
  max?: number
  step?: number
  minStepsBetweenThumbs?: number
  disabled?: boolean
  readOnly?: boolean
  dir?: "ltr" | "rtl"
  orientation?: "horizontal" | "vertical"
  origin?: "start" | "center" | "end"
  thumbAlignment?: "center" | "contain"
  showMarkers?: boolean
  markerCount?: number
  showValueText?: boolean
  formatRangeText?: (values: number[]) => string
  formatValue?: (value: number) => string
  getAriaValueText?: (details: { value: number; index: number }) => string
  /** Zero-based thumb props. React cleans up callback/object refs on removal; focus handlers compose with Zag. */
  getThumbProps?: (index: number) => SliderThumbProps
  className?: string
  onChange?: (values: number[]) => void
  onChangeEnd?: (values: number[]) => void
}

const resolveFiniteNumber = (
  value: number | undefined,
  fallbackValue: number
) => {
  if (
    typeof value !== "number" ||
    Number.isNaN(value) ||
    !Number.isFinite(value)
  ) {
    return fallbackValue
  }

  return value
}

const clampNumber = (value: number, min: number, max: number) => {
  if (!Number.isFinite(value)) {
    return min
  }

  return Math.max(min, Math.min(max, value))
}

const countDecimals = (value: number) => {
  if (!Number.isFinite(value)) {
    return 0
  }

  const [coefficient = "", exponent = "0"] = value
    .toString()
    .toLowerCase()
    .split("e")
  return Math.max(
    0,
    (coefficient.split(".")[1]?.length ?? 0) - Number(exponent)
  )
}

// ARIA numbers use decimal notation, not JavaScript's exponent notation.
// React's ARIA types accept only numbers, although DOM attributes are strings.
const ariaNumber = (value: number): number => {
  const text = String(value)
  const [coefficient = "", exponent] = text.split("e")
  if (exponent === undefined) {
    return value
  }
  const sign = coefficient.startsWith("-") ? "-" : ""
  const unsigned = coefficient.replace("-", "")
  const digits = unsigned.replace(".", "")
  const point = (unsigned.split(".")[0]?.length ?? 0) + Number(exponent)
  const decimal =
    point <= 0
      ? `0.${"0".repeat(-point)}${digits}`
      : digits.padEnd(point, "0").slice(0, point) +
        (point < digits.length ? `.${digits.slice(point)}` : "")
  return `${sign}${decimal}` as unknown as number
}

const resolveThumbCount = (
  value: number[] | undefined,
  defaultValue: number[] | undefined
) => {
  if (Array.isArray(value) && value.length > 0) {
    return value.length
  }

  if (Array.isArray(defaultValue) && defaultValue.length > 0) {
    return defaultValue.length
  }

  return 2
}

// Zag 1.50 snaps props and keyboard moves using the decimal point in
// String(step). Use integer units for exponent-sized steps only when the
// entire range can be represented safely in those units.
function sliderScale(min: number, max: number, step: number) {
  if (step >= 1e-6) {
    return 1
  }
  const scale =
    10 ** Math.max(countDecimals(min), countDecimals(max), countDecimals(step))
  const magnitude = Math.max(Math.abs(min), Math.abs(max), max - min, step)
  return magnitude * scale <= Number.MAX_SAFE_INTEGER ? scale : 1
}

const resolveSliderConfig = (
  min: number | undefined,
  max: number | undefined,
  step: number | undefined,
  minStepsBetweenThumbs: number | undefined,
  thumbCount: number
) => {
  const resolvedMin = resolveFiniteNumber(min, 0)
  const resolvedStepCandidate = resolveFiniteNumber(step, 1)
  const resolvedStep = resolvedStepCandidate > 0 ? resolvedStepCandidate : 1
  const maxCandidate = resolveFiniteNumber(max, resolvedMin + resolvedStep)
  const resolvedMax =
    maxCandidate > resolvedMin ? maxCandidate : resolvedMin + resolvedStep
  const scale = sliderScale(resolvedMin, resolvedMax, resolvedStep)
  const toUnit = (value: number) =>
    scale === 1 ? value : Math.round(value * scale)
  const unitMin = toUnit(resolvedMin)
  const unitMax = toUnit(resolvedMax)
  const unitStep = toUnit(resolvedStep)
  const stepsInSpan = Math.floor((unitMax - unitMin + Number.EPSILON) / unitStep)
  const maxMinStepsBetweenThumbs =
    thumbCount > 1 ? Math.floor(stepsInSpan / (thumbCount - 1)) : 0
  const normalizedMinSteps = Math.trunc(
    resolveFiniteNumber(minStepsBetweenThumbs, 0)
  )
  const resolvedMinStepsBetweenThumbs = clampNumber(
    normalizedMinSteps,
    0,
    maxMinStepsBetweenThumbs
  )

  return {
    min: resolvedMin,
    max: resolvedMax,
    scale,
    unitMin,
    unitMax,
    unitStep,
    minStepsBetweenThumbs: resolvedMinStepsBetweenThumbs,
  }
}

const createFallbackValues = (
  thumbCount: number,
  min: number,
  max: number
): number[] => {
  if (thumbCount <= 1) {
    return [min]
  }

  if (thumbCount === 2) {
    return [min, max]
  }

  const span = max - min

  return Array.from({ length: thumbCount }, (_, index) => {
    const ratio = index / (thumbCount - 1)
    return min + span * ratio
  })
}

export function Slider({
  id,
  name,
  form,
  label,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  "aria-errormessage": ariaErrorMessage,
  validateStatus,
  helpText,
  showHelpTextIcon = true,
  value,
  origin,
  thumbAlignment = "center",
  defaultValue = [25, 75],
  min = 0,
  max = 100,
  step = 1,
  minStepsBetweenThumbs = 0,
  disabled: explicitDisabled = false,
  readOnly = false,
  dir = "ltr",
  orientation = "horizontal",
  size: sizeProp,
  showMarkers = false,
  markerCount = 5,
  showValueText = false,
  formatRangeText,
  getAriaValueText,
  getThumbProps,
  formatValue = (val: number) => val.toString(),
  className,
  onChange,
  onChangeEnd,
}: SliderProps) {
  const { size = "md" } = useUIDefaults(
    "Slider",
    { size: sizeProp },
    sliderVariants
  )
  const generatedId = useId()
  const disabledProbeRef = useRef<HTMLInputElement>(null)
  const [disabledElement, setDisabledElement] =
    useState<HTMLInputElement | null>(null)
  const disabled = useEffectiveDisabled(disabledElement, explicitDisabled)
  const probeRef = useMemo(
    () => (node: HTMLInputElement | null) => {
      disabledProbeRef.current = node
      setDisabledElement(node)
    },
    []
  )
  const interactionBlocked = () =>
    disabled || readOnly || disabledProbeRef.current?.matches(":disabled")
  const uniqueId = id || generatedId
  const helpTextId = `${uniqueId}-help`
  // Keep the uncontrolled selection in public units across precision changes.
  const [initialValue] = useState(defaultValue)
  const [selection, setSelection] = useState(initialValue)
  const thumbCount = resolveThumbCount(value, initialValue)
  const resolvedConfig = resolveSliderConfig(
    min,
    max,
    step,
    minStepsBetweenThumbs,
    thumbCount
  )
  const fallbackValues = createFallbackValues(
    thumbCount,
    resolvedConfig.min,
    resolvedConfig.max
  )
  const { scale } = resolvedConfig
  const fromUnit = (unit: number) => unit / scale
  const nativeSliderMachine = useMemo(() => createSliderMachine(scale), [scale])
  // Supply one finite, bounded value per thumb. Zag 1.50 then snaps, sorts
  // and enforces the minimum gap for both selections and reset defaults.
  const toUnits = (values: number[]) =>
    fallbackValues.map((fallback, index) => {
      const safe = resolveFiniteNumber(values[index], fallback)
      return clampNumber(safe, resolvedConfig.min, resolvedConfig.max) * scale
    })

  useEffect(() => {
    if (
      !(
        typeof process !== "undefined" && process.env?.NODE_ENV === "production"
      ) &&
      thumbCount > 1 &&
      (ariaLabel?.length !== thumbCount ||
        ariaLabel.some((thumbName) => !thumbName.trim()) ||
        new Set(ariaLabel).size !== thumbCount)
    ) {
      console.warn(
        "[Slider] Provide a distinct aria-label for every thumb, even with a visible label."
      )
    }
  }, [ariaLabel, thumbCount])

  const service = useMachine(nativeSliderMachine, {
    id: uniqueId,
    name,
    form,
    "aria-label": ariaLabel,
    getAriaValueText: ({ value: unit, index }) => {
      const thumbValue = fromUnit(unit)
      return getAriaValueText
        ? getAriaValueText({ value: thumbValue, index })
        : formatValue(thumbValue)
    },
    value: toUnits(value ?? selection),
    defaultValue: toUnits(initialValue),
    min: resolvedConfig.unitMin,
    max: resolvedConfig.unitMax,
    origin,
    thumbAlignment,
    step: resolvedConfig.unitStep,
    minStepsBetweenThumbs: resolvedConfig.minStepsBetweenThumbs,
    disabled,
    readOnly,
    dir,
    orientation,
    onValueChange: (details) => {
      if (interactionBlocked()) {
        return
      }
      const next = details.value.map(fromUnit)
      if (value === undefined) {
        setSelection(next)
      }
      onChange?.(next)
    },
    onValueChangeEnd: (details) => {
      if (!interactionBlocked()) {
        onChangeEnd?.(details.value.map(fromUnit))
      }
    },
  })

  const api = connectSlider(service, normalizeProps)
  const values = api.value.map(fromUnit)
  const reset = useRef<() => void>(() => {})
  reset.current = () => {
    const restored =
      value === undefined ? service.prop("defaultValue") : api.value
    if (value === undefined) {
      if (JSON.stringify(restored) !== JSON.stringify(api.value)) {
        sliderResetValues.set(service.context, JSON.stringify(restored))
      }
      setSelection(restored.map(fromUnit))
    }
    // Reconcile native inputs even when controlled state did not rerender.
    const inputs =
      disabledProbeRef.current?.parentElement?.querySelectorAll<HTMLInputElement>(
        "input[hidden]"
      ) ?? []
    for (const [index, input] of [...inputs].entries()) {
      input.value = String(fromUnit(restored[index] ?? 0))
    }
  }
  useEffect(() => {
    const input = disabledProbeRef.current
    return input
      ? subscribeOwnerFormReset(input, () => reset.current())
      : undefined
  }, [])

  const {
    root,
    label: labelSlot,
    control,
    track,
    range,
    thumb,
    header,
    value: valueSlot,
    markerGroup,
    marker,
    markerLine,
    markerText,
  } = sliderVariants({
    className,
    size,
  })

  return (
    <div
      className={root({ className })}
      {...api.getRootProps()}
      onKeyDownCapture={(event) => {
        if (interactionBlocked()) {
          event.stopPropagation()
        }
      }}
      onPointerDownCapture={(event) => {
        if (interactionBlocked()) {
          // Cancel native/Zag dragging without canceling the read-only
          // thumb's focus affordance along with the pointer default.
          if (readOnly && !disabled) {
            const target = event.target as HTMLElement
            target.closest<HTMLElement>('[data-part="thumb"]')?.focus()
          }
          event.preventDefault()
          event.stopPropagation()
        }
      }}
    >
      <input
        data-part="disabled-probe"
        form={form}
        ref={probeRef}
        type="hidden"
      />
      {(label || showValueText) && (
        <div className={header()}>
          <Label className={labelSlot()} size={size} {...api.getLabelProps()}>
            {label}
          </Label>
          {showValueText && (
            <output className={valueSlot()} {...api.getValueTextProps()}>
              <b>
                {formatRangeText
                  ? formatRangeText(values)
                  : values.map(formatValue).join(" – ")}
              </b>{" "}
            </output>
          )}
        </div>
      )}

      <div
        className={control()}
        {...api.getControlProps()}
        data-markers={
          showMarkers && orientation === "horizontal" ? "" : undefined
        }
      >
        <div
          className={track()}
          {...api.getTrackProps()}
          data-invalid={validateStatus === "error"}
          data-readonly={readOnly ? "" : undefined}
        >
          <div
            className={range()}
            {...api.getRangeProps()}
            data-invalid={validateStatus === "error"}
          />
          {showMarkers && (
            <div {...api.getMarkerGroupProps()} className={markerGroup()}>
              {Array.from({ length: markerCount }).map((_, index) => {
                const markerValue =
                  markerCount === 1
                    ? resolvedConfig.min
                    : resolvedConfig.min +
                      ((resolvedConfig.max - resolvedConfig.min) /
                        (markerCount - 1)) *
                        index
                return (
                  <div
                    className={marker()}
                    key={slugify(`marker-${markerValue}`)}
                    {...api.getMarkerProps({ value: markerValue * scale })}
                    data-value={markerValue}
                  >
                    {/* hide first and last marker line, if thumb alignmetn is center */}
                    {!(
                      thumbAlignment === "center" &&
                      (index === 0 || index === markerCount - 1)
                    ) && (
                      <div
                        className={markerLine()}
                        data-orientation={orientation}
                      />
                    )}
                    <span
                      className={markerText()}
                      data-orientation={orientation}
                    >
                      {markerValue}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
        {values.map((thumbValue, index) => (
          <div
            className={thumb()}
            // thumb indices are stable value positions, not reorderable items.
            key={`thumb-${index}`}
            {...mergeProps(
              api.getThumbProps({ index }),
              getThumbProps?.(index) ?? {}
            )}
            // The thumb is the focusable slider; link the help/error text to it.
            aria-describedby={joinDescribedBy(
              ariaDescribedBy,
              helpText ? helpTextId : undefined
            )}
            aria-errormessage={
              validateStatus === "error"
                ? joinDescribedBy(
                    ariaErrorMessage,
                    helpText ? helpTextId : undefined
                  )
                : undefined
            }
            aria-invalid={validateStatus === "error" || undefined}
            aria-labelledby={
              ariaLabel?.[index] ? undefined : api.getLabelProps().id
            }
            aria-readonly={readOnly || undefined}
            aria-valuemax={ariaNumber(fromUnit(api.getThumbMax(index)))}
            aria-valuemin={ariaNumber(fromUnit(api.getThumbMin(index)))}
            aria-valuenow={ariaNumber(thumbValue)}
            data-readonly={readOnly ? "" : undefined}
            role="slider"
            tabIndex={api.getThumbProps({ index }).tabIndex}
          >
            <input
              {...api.getHiddenInputProps({ index })}
              defaultValue={thumbValue}
              disabled={disabled}
            />
          </div>
        ))}
      </div>
      {helpText && (
        <StatusText
          id={helpTextId}
          showIcon={
            validateStatus && validateStatus !== "default"
              ? true
              : showHelpTextIcon
          }
          size={size}
          status={validateStatus}
        >
          {helpText}
        </StatusText>
      )}
    </div>
  )
}
