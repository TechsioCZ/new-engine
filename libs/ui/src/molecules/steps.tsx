/**
 * Steps — @techsio/ui-kit molecule.
 *
 * @component Steps
 * @componentVersion v2.0.0
 * @skill steps-usage
 * @changelog libs/ui/stories/changelog/changelog.stories.tsx
 *
 * Versioning is enforced at commit by scripts/check-skill-sync.mjs: @componentVersion must match
 * the steps-usage skill's component_version and a changelog entry. Bump all three together.
 */
import { mergeProps, normalizeProps, useMachine } from "@zag-js/react"
import {
  connect as connectSteps,
  type Props as StepsMachineProps,
  splitProps as splitStepsProps,
  machine as stepsMachine,
  type Api as ZagStepsApi,
  type ItemState as ZagStepsItemState,
} from "@zag-js/steps"
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ReactNode,
  type Ref,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import { flushSync } from "react-dom"
import type { VariantProps } from "tailwind-variants"

import { Button, type ButtonProps } from "../atoms/button"
import { Icon } from "../atoms/icon"
import { useUiMessages } from "../messages/ui-messages-provider"
import { useUIDefaults } from "../theme/ui-provider"
import { tv } from "../utils"

const stepsVariants = tv({
  slots: {
    root: [
      "flex w-full min-w-0 max-w-full flex-col gap-steps-root",
      "text-steps-fg",
      "sm:data-[orientation=vertical]:flex-row sm:data-[orientation=vertical]:items-start",
    ],
    list: [
      "flex w-full min-w-0 max-w-full gap-steps-list",
      "data-[orientation=horizontal]:items-start",
      "data-[orientation=vertical]:flex-col sm:data-[orientation=vertical]:w-auto sm:data-[orientation=vertical]:min-w-steps-list-vertical",
    ],
    panels: [
      "flex w-full min-w-0 max-w-full flex-col gap-steps-panels",
      "data-[orientation=vertical]:min-w-0 data-[orientation=vertical]:flex-1",
    ],
    item: [
      "steps-indicator-connectors relative flex min-w-0 gap-steps-item",
      "data-[orientation=horizontal]:flex-1 data-[orientation=horizontal]:items-center",
      "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-start",
    ],
    trigger: [
      "group relative flex min-w-0 max-w-full items-center justify-start gap-steps-trigger",
      "data-[orientation=horizontal]:flex-col sm:data-[orientation=horizontal]:flex-row",
      "text-start",
      "focus-visible:outline-(style:--default-ring-style) focus-visible:outline-(length:--default-ring-width)",
      "focus-visible:outline-steps-ring",
      "focus-visible:outline-offset-(length:--default-ring-offset)",
      "data-[orientation=vertical]:items-start",
      "data-disabled:cursor-not-allowed",
      "transition-colors duration-200 motion-reduce:transition-none",
    ],
    itemText: [
      "inline-flex min-w-0 max-w-full flex-col gap-steps-text",
      "data-[orientation=vertical]:items-start",
    ],
    indicator: [
      "flex shrink-0 items-center justify-center rounded-steps-indicator",
      "border-(length:--border-width-steps-indicator) border-steps-indicator-border",
      "bg-steps-indicator-bg text-steps-indicator-fg",
      "group-hover:border-steps-indicator-border-hover group-hover:bg-steps-indicator-bg-hover",
      "data-current:border-steps-indicator-border-current data-current:bg-steps-indicator-bg-current data-current:text-steps-indicator-fg-current",
      "data-complete:border-steps-indicator-border-complete data-complete:bg-steps-indicator-bg-complete data-complete:text-steps-indicator-fg-complete",
      "transition-colors duration-200 motion-reduce:transition-none",
    ],
    indicatorIcon: "text-steps-icon",
    number: ["font-steps-number leading-none"],
    title: [
      "break-words font-steps-title text-steps-title text-steps-title-fg",
      "data-current:text-steps-title-fg-current",
      "data-complete:text-steps-title-fg-complete",
      "transition-colors duration-200 motion-reduce:transition-none",
    ],
    description: [
      "break-words text-steps-description text-steps-description-fg",
      "data-current:text-steps-description-fg-current",
      "data-complete:text-steps-description-fg-complete",
      "transition-colors duration-200 motion-reduce:transition-none",
    ],
    separator: [
      "shrink-0 rounded-steps-separator bg-steps-separator-bg",
      "data-current:bg-steps-separator-bg-current",
      "data-complete:bg-steps-separator-bg-complete",
      "data-last:hidden",
      "data-[orientation=horizontal]:h-steps-separator data-[orientation=horizontal]:flex-1",
      "data-[orientation=vertical]:ms-steps-separator-offset data-[orientation=vertical]:min-h-steps-separator-vertical data-[orientation=vertical]:w-steps-separator data-[orientation=vertical]:flex-1",
      "transition-colors duration-200 motion-reduce:transition-none",
    ],
    progress: [
      "relative min-w-0 overflow-clip rounded-steps-progress bg-steps-progress-bg",
      "data-[orientation=horizontal]:h-steps-progress data-[orientation=horizontal]:w-full",
      "data-[orientation=vertical]:h-steps-progress data-[orientation=vertical]:w-full data-[orientation=vertical]:self-stretch",
      "sm:data-[orientation=vertical]:h-auto sm:data-[orientation=vertical]:w-steps-progress",
    ],
    progressRange: [
      "steps-progress-range absolute rounded-steps-progress bg-steps-progress-range-bg",
      "transition-[width,height] duration-200 motion-reduce:transition-none",
      "data-[orientation=horizontal]:inset-s-0 data-[orientation=horizontal]:inset-y-0",
      "data-[orientation=vertical]:inset-x-0 data-[orientation=vertical]:top-0",
    ],
    content: [
      "border-(length:--border-width-steps-content) w-full rounded-steps-content",
      "border-steps-content-border bg-steps-content-bg",
      "text-steps-content-fg",
      "focus-visible:outline-(style:--default-ring-style) focus-visible:outline-(length:--default-ring-width)",
      "focus-visible:outline-steps-ring",
      "focus-visible:outline-offset-(length:--default-ring-offset)",
    ],
    completedContent: [
      "border-(length:--border-width-steps-content) w-full rounded-steps-content",
      "border-steps-content-border bg-steps-content-bg",
      "text-steps-content-fg",
      "data-complete:border-steps-content-border-complete",
      "data-complete:bg-steps-content-bg-complete",
    ],
    navigation: [
      "flex flex-wrap items-center gap-steps-navigation",
      "data-[orientation=vertical]:justify-start",
    ],
    prevTrigger: "",
    nextTrigger: "",
  },
  variants: {
    appearance: {
      subtle: { item: "steps-connector-subtle" },
      solid: {
        item: "steps-connector-solid",
        trigger: [
          "rounded-steps-trigger px-steps-trigger-x py-steps-trigger-y",
          "hover:bg-steps-trigger-bg-hover",
          "data-current:bg-steps-trigger-bg-current",
          "data-complete:bg-steps-trigger-bg-complete",
        ],
        // The current trigger sits on the primary tint, where the accent
        // title colour would be accent-on-accent; use the neutral foreground.
        title: "data-current:text-steps-title-fg-solid-current",
        indicator: [
          "border-transparent bg-steps-indicator-bg-solid text-steps-indicator-fg-solid",
          "group-hover:bg-steps-indicator-bg-solid-hover",
          "data-current:bg-steps-indicator-bg-solid-current data-current:text-steps-indicator-fg-solid-current",
          "data-complete:bg-steps-indicator-bg-solid-complete data-complete:text-steps-indicator-fg-solid-complete",
        ],
      },
    },
    size: {
      sm: {
        item: "steps-connector-sm",
        indicator: "size-steps-indicator-sm",
        indicatorIcon: "text-steps-icon-sm",
        number: "text-steps-number-sm",
        title: "text-steps-title-sm",
        description: "text-steps-description-sm",
        content: "p-steps-content-padding-sm text-steps-content-sm",
        completedContent: "p-steps-content-padding-sm text-steps-content-sm",
      },
      md: {
        item: "steps-connector-md",
        indicator: "size-steps-indicator-md",
        indicatorIcon: "text-steps-icon-md",
        number: "text-steps-number-md",
        title: "text-steps-title-md",
        description: "text-steps-description-md",
        content: "p-steps-content-padding-md text-steps-content-md",
        completedContent: "p-steps-content-padding-md text-steps-content-md",
      },
      lg: {
        item: "steps-connector-lg",
        indicator: "size-steps-indicator-lg",
        indicatorIcon: "text-steps-icon-lg",
        number: "text-steps-number-lg",
        title: "text-steps-title-lg",
        description: "text-steps-description-lg",
        content: "p-steps-content-padding-lg text-steps-content-lg",
        completedContent: "p-steps-content-padding-lg text-steps-content-lg",
      },
    },
  },
  defaultVariants: {
    appearance: "subtle",
    size: "md",
  },
})

type StepsApi = ZagStepsApi & { linear?: boolean }
type StepsOrientation = "horizontal" | "vertical"
type StepsSize = NonNullable<VariantProps<typeof stepsVariants>["size"]>
type StepsItemState = ZagStepsItemState

type StepsContextValue = {
  api: StepsApi
  orientation: StepsOrientation
  size?: StepsSize
  styles: ReturnType<typeof stepsVariants>
  requestNavigationFocus: (
    source: HTMLButtonElement,
    navigate: () => void
  ) => void
} & StepsContentRegistry

/*
 * Zag points every trigger's aria-controls at its content panel, but Steps is
 * often used as a progress indicator with no Steps.Content at all. Panels
 * register their index while mounted so a trigger only references a panel
 * that exists (axe aria-valid-attr-value).
 */
type StepsContentRegistry = {
  contentIndexes: ReadonlySet<number>
  setContentIndexes: (
    update: (previous: ReadonlySet<number>) => ReadonlySet<number>
  ) => void
}

function useStepsContentRegistry(): StepsContentRegistry {
  const [contentIndexes, setContentIndexes] = useState<ReadonlySet<number>>(
    () => new Set()
  )
  return { contentIndexes, setContentIndexes }
}

function useRegisterStepsContent(index: number) {
  const { setContentIndexes } = useStepsContext()
  useEffect(() => {
    setContentIndexes((previous) => new Set(previous).add(index))
    return () =>
      setContentIndexes((previous) => {
        const next = new Set(previous)
        next.delete(index)
        return next
      })
  }, [index, setContentIndexes])
}

const StepsContext = createContext<StepsContextValue | null>(null)

function useStepsContext() {
  const context = useContext(StepsContext)
  if (!context) {
    throw new Error("Steps components must be used within Steps.Root")
  }
  return context
}

type StepsItemContextValue = {
  ariaCurrent?: ComponentPropsWithoutRef<"div">["aria-current"]
  index: number
  state: StepsItemState
}

const StepsItemContext = createContext<StepsItemContextValue | null>(null)

function useStepsItemContext() {
  const context = useContext(StepsItemContext)
  if (!context) {
    throw new Error("Steps item components must be used within Steps.Item")
  }
  return context
}

function getStepStatusDataProps(state: StepsItemState) {
  return {
    "data-complete": state.completed || undefined,
    "data-current": state.current || undefined,
    "data-incomplete": state.incomplete || undefined,
  }
}

function getOrientationFromApi(api: StepsApi): StepsOrientation {
  const rootProps = api.getRootProps() as {
    "data-orientation"?: StepsOrientation
  }

  return rootProps["data-orientation"] ?? "horizontal"
}

function getControlSize(size?: StepsSize): NonNullable<ButtonProps["size"]> {
  if (size === "sm") {
    return "sm"
  }

  if (size === "lg") {
    return "lg"
  }

  return "md"
}

export type StepsStoreProps = Omit<StepsMachineProps, "id"> & {
  id?: string
}

export function useSteps({
  id,
  count = 1,
  step,
  defaultStep = 0,
  onStepChange,
  ...props
}: StepsStoreProps): StepsApi {
  const generatedId = useId()
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0
  const [local, setLocal] = useState({
    value: defaultStep,
    completed: defaultStep === safeCount,
  })
  const rawStep = step ?? local.value
  const previous = useRef({
    count: safeCount,
    value: rawStep,
    completed: rawStep === safeCount,
  })
  const correction = useRef<string | null>(null)
  let completed = local.completed
  if (step !== undefined) {
    completed =
      previous.current.value === rawStep
        ? previous.current.completed
        : rawStep === safeCount
  }
  const effectiveStep =
    safeCount === 0 || completed
      ? safeCount
      : Math.min(
          Math.max(0, Number.isFinite(rawStep) ? Math.floor(rawStep) : 0),
          safeCount - 1
        )

  useEffect(() => {
    previous.current = { count: safeCount, value: rawStep, completed }
    if (rawStep === effectiveStep) {
      correction.current = null
      return
    }
    if (step === undefined) {
      setLocal({ value: effectiveStep, completed })
    }
    const key = `${rawStep}:${effectiveStep}:${safeCount}`
    if (correction.current !== key) {
      correction.current = key
      onStepChange?.({ step: effectiveStep })
    }
  }, [completed, effectiveStep, onStepChange, rawStep, safeCount, step])

  const service = useMachine(stepsMachine, {
    ...props,
    id: id ?? generatedId,
    count: safeCount,
    step: effectiveStep,
    onStepChange: (details) => {
      if (step === undefined) {
        setLocal({ value: details.step, completed: details.step === safeCount })
      }
      onStepChange?.(details)
    },
  })
  const api = connectSteps(service, normalizeProps)
  const percent =
    safeCount === 0
      ? 100
      : Math.min(100, Math.max(0, (effectiveStep / safeCount) * 100))
  return {
    ...api,
    linear: props.linear ?? false,
    percent,
    getRootProps: () => ({
      ...api.getRootProps(),
      style: { ...api.getRootProps().style, "--percent": `${percent}%` },
    }),
    getProgressProps: () => ({
      ...api.getProgressProps(),
      "aria-valuemin": 0,
      "aria-valuemax": 100,
      "aria-valuenow": percent,
      "aria-valuetext": `${Math.round(percent)}%`,
    }),
  }
}

// Only an accepted navigation-button transition moves focus. Initial renders,
// external updates and tab/step-header activation never steal focus.
function useNavigationFocus(api: StepsApi) {
  const pending = useRef<{ source: HTMLButtonElement; value: number } | null>(
    null
  )
  const [, commitNavigation] = useState(0)
  // Focus in the accepted commit, before the navigation transaction ends.
  useLayoutEffect(() => {
    const request = pending.current
    if (!request || request.value === api.value) {
      return
    }
    pending.current = null
    const root = request.source.closest(
      '[data-scope="steps"][data-part="root"]'
    )
    const active = request.source.ownerDocument.activeElement
    if (
      active !== request.source &&
      active !== request.source.ownerDocument.body
    ) {
      return
    }
    root
      ?.querySelector<HTMLElement>(
        '[data-part="content"]:not([hidden]), [data-part="completed-content"]:not([hidden])'
      )
      ?.focus()
  }, [api.value])
  return (source: HTMLButtonElement, navigate: () => void) => {
    const request = { source, value: api.value }
    pending.current = request
    try {
      navigate()
    } catch (error) {
      pending.current = null
      throw error
    }
    // Zag queues its transition in a microtask. Commit after that proposal, not
    // before it, and never let a paint deadline discard an accepted update.
    queueMicrotask(() => {
      if (pending.current !== request) {
        return
      }
      try {
        flushSync(() => commitNavigation((value) => value + 1))
      } finally {
        // Rejected proposals must not survive into unrelated external updates.
        if (pending.current === request) {
          pending.current = null
        }
      }
    })
  }
}

type StepsRootSharedProps = VariantProps<typeof stepsVariants> &
  Omit<ComponentPropsWithoutRef<"div">, "onChange"> & {
    ref?: Ref<HTMLDivElement>
  }

export type StepsProps = StepsRootSharedProps &
  Omit<StepsMachineProps, "id"> & {
    id?: string
  }

export function Steps({
  size: sizeProp,
  appearance: appearanceProp,
  children,
  className,
  ref,
  ...props
}: StepsProps) {
  const { size, appearance } = useUIDefaults(
    "Steps",
    { size: sizeProp, appearance: appearanceProp },
    stepsVariants
  )
  const [machineProps, elementProps] = splitStepsProps(props)
  const api = useSteps({
    count: 1,
    dir: "ltr",
    linear: false,
    orientation: "horizontal",
    ...machineProps,
  })
  const orientation = machineProps.orientation ?? "horizontal"
  const requestNavigationFocus = useNavigationFocus(api)
  const styles = stepsVariants({ size, appearance })
  const rootProps = mergeProps(elementProps, api.getRootProps())
  const contentRegistry = useStepsContentRegistry()

  return (
    <StepsContext.Provider
      value={{
        api,
        orientation,
        size,
        styles,
        requestNavigationFocus,
        ...contentRegistry,
      }}
    >
      <div className={styles.root({ className })} ref={ref} {...rootProps}>
        {children}
      </div>
    </StepsContext.Provider>
  )
}

type StepsRootProviderProps = StepsRootSharedProps & {
  value: StepsApi
}

Steps.RootProvider = function StepsRootProvider({
  value,
  size: sizeProp,
  appearance: appearanceProp,
  children,
  className,
  ref,
  ...props
}: StepsRootProviderProps) {
  const { size, appearance } = useUIDefaults(
    "Steps",
    { size: sizeProp, appearance: appearanceProp },
    stepsVariants
  )
  const styles = stepsVariants({ size, appearance })
  const requestNavigationFocus = useNavigationFocus(value)
  const resolvedOrientation = getOrientationFromApi(value)
  const rootProps = mergeProps(props, value.getRootProps())
  const contentRegistry = useStepsContentRegistry()

  return (
    <StepsContext.Provider
      value={{
        api: value,
        requestNavigationFocus,
        orientation: resolvedOrientation,
        size,
        styles,
        ...contentRegistry,
      }}
    >
      <div className={styles.root({ className })} ref={ref} {...rootProps}>
        {children}
      </div>
    </StepsContext.Provider>
  )
}

type StepsListProps = ComponentPropsWithoutRef<"ol"> & {
  ref?: Ref<HTMLOListElement>
}

Steps.List = function StepsList({
  children,
  className,
  ref,
  ...props
}: StepsListProps) {
  const { api, styles } = useStepsContext()
  const {
    role: _tablistRole,
    "aria-owns": _owns,
    "aria-orientation": _orientation,
    ...machineListProps
  } = api.getListProps()
  // Safari needs an explicit list role when the reset removes list styling.
  const listProps = mergeProps(props, machineListProps, { role: "list" })

  return (
    <ol className={styles.list({ className })} ref={ref} {...listProps}>
      {children}
    </ol>
  )
}

type StepsPanelsProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

Steps.Panels = function StepsPanels({
  children,
  className,
  ref,
  ...props
}: StepsPanelsProps) {
  const { orientation, styles } = useStepsContext()

  return (
    <div
      className={styles.panels({ className })}
      ref={ref}
      {...props}
      data-orientation={orientation}
    >
      {children}
    </div>
  )
}

type StepsNavigationProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

Steps.Navigation = function StepsNavigation({
  children,
  className,
  ref,
  ...props
}: StepsNavigationProps) {
  const { orientation, styles } = useStepsContext()

  return (
    <div
      className={styles.navigation({ className })}
      ref={ref}
      {...props}
      data-orientation={orientation}
    >
      {children}
    </div>
  )
}

type StepsItemProps = ComponentPropsWithoutRef<"li"> & {
  index: number
  ref?: Ref<HTMLLIElement>
}

Steps.Item = function StepsItem({
  index,
  children,
  className,
  ref,
  ...props
}: StepsItemProps) {
  const { api, styles } = useStepsContext()
  const state = api.getItemState({ index })
  // Zag puts aria-current on the item, inside its role="tablist", where a
  // tablist may not own it (axe aria-required-children). The item is layout
  // only (role="presentation" below); the trigger carries the step state.
  const { "aria-current": ariaCurrent, ...itemProps } = mergeProps(
    props,
    api.getItemProps({ index })
  )

  return (
    <StepsItemContext.Provider value={{ ariaCurrent, index, state }}>
      <li
        className={styles.item({ className })}
        ref={ref}
        {...itemProps}
        role={props.role ?? "listitem"}
      >
        {children}
      </li>
    </StepsItemContext.Provider>
  )
}

type StepsTriggerProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "children"
> & {
  children?: ReactNode
  ref?: Ref<HTMLButtonElement>
}

Steps.Trigger = function StepsTrigger({
  children,
  className,
  disabled,
  ref,
  ...props
}: StepsTriggerProps) {
  const { api, contentIndexes, styles } = useStepsContext()
  const { ariaCurrent, index } = useStepsItemContext()
  const triggerProps = api.getTriggerProps({ index })
  const {
    onClick: onTriggerClick,
    disabled: machineDisabled,
    role: _tabRole,
    "aria-selected": _selected,
    ...restTriggerProps
  } = triggerProps as typeof triggerProps & {
    disabled?: boolean
    onClick?: ButtonProps["onClick"]
  }
  const { onClick, ...restProps } = props
  const buttonProps = mergeProps(restProps, restTriggerProps)
  const isDisabled = Boolean(machineDisabled || disabled || api.linear)

  return (
    <Button
      className={styles.trigger({ className })}
      ref={ref}
      size="current"
      type="button"
      unstyled
      {...buttonProps}
      aria-controls={
        contentIndexes.has(index) ? buttonProps["aria-controls"] : undefined
      }
      aria-current={props["aria-current"] ?? ariaCurrent}
      data-disabled={isDisabled || undefined}
      disabled={isDisabled}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) {
          onTriggerClick?.(event)
        }
      }}
      tabIndex={isDisabled ? -1 : 0}
    >
      {children}
    </Button>
  )
}

type StepsItemTextProps = ComponentPropsWithoutRef<"span"> & {
  ref?: Ref<HTMLSpanElement>
}

Steps.ItemText = function StepsItemText({
  children,
  className,
  ref,
  ...props
}: StepsItemTextProps) {
  const { orientation, styles } = useStepsContext()

  return (
    <span
      className={styles.itemText({ className })}
      ref={ref}
      {...props}
      data-orientation={orientation}
    >
      {children}
    </span>
  )
}

type StepsIndicatorProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

Steps.Indicator = function StepsIndicator({
  children,
  className,
  ref,
  ...props
}: StepsIndicatorProps) {
  const { api, styles } = useStepsContext()
  const { index } = useStepsItemContext()
  const indicatorProps = mergeProps(props, api.getIndicatorProps({ index }))

  return (
    <div
      className={styles.indicator({ className })}
      ref={ref}
      {...indicatorProps}
    >
      {children ?? (
        <Steps.Status
          complete={
            <Icon
              className={styles.indicatorIcon()}
              icon="token-icon-steps-check"
              size="current"
            />
          }
          current={<Steps.Number />}
          incomplete={<Steps.Number />}
        />
      )}
    </div>
  )
}

type StepsStatusProps = {
  complete: ReactNode
  current?: ReactNode
  incomplete: ReactNode
}

Steps.Status = function StepsStatus({
  complete,
  current,
  incomplete,
}: StepsStatusProps) {
  const { state } = useStepsItemContext()

  if (state.current) {
    return <>{current ?? incomplete}</>
  }

  if (state.completed) {
    return <>{complete}</>
  }

  return <>{incomplete}</>
}

type StepsNumberProps = ComponentPropsWithoutRef<"span"> & {
  ref?: Ref<HTMLSpanElement>
}

Steps.Number = function StepsNumber({
  className,
  ref,
  ...props
}: StepsNumberProps) {
  const { styles } = useStepsContext()
  const { state } = useStepsItemContext()

  return (
    <span className={styles.number({ className })} ref={ref} {...props}>
      {state.index + 1}
    </span>
  )
}

type StepsTitleProps = ComponentPropsWithoutRef<"span"> & {
  ref?: Ref<HTMLSpanElement>
}

Steps.Title = function StepsTitle({
  children,
  className,
  ref,
  ...props
}: StepsTitleProps) {
  const { styles } = useStepsContext()
  const { state } = useStepsItemContext()

  return (
    <span
      className={styles.title({ className })}
      ref={ref}
      {...props}
      {...getStepStatusDataProps(state)}
    >
      {children}
    </span>
  )
}

type StepsDescriptionProps = ComponentPropsWithoutRef<"span"> & {
  ref?: Ref<HTMLSpanElement>
}

Steps.Description = function StepsDescription({
  children,
  className,
  ref,
  ...props
}: StepsDescriptionProps) {
  const { styles } = useStepsContext()
  const { state } = useStepsItemContext()

  return (
    <span
      className={styles.description({ className })}
      ref={ref}
      {...props}
      {...getStepStatusDataProps(state)}
    >
      {children}
    </span>
  )
}

type StepsSeparatorProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

Steps.Separator = function StepsSeparator({
  className,
  ref,
  ...props
}: StepsSeparatorProps) {
  const { api, styles } = useStepsContext()
  const { index, state } = useStepsItemContext()
  const separatorProps = mergeProps(props, api.getSeparatorProps({ index }), {
    "aria-hidden": true,
    "data-last": state.last || undefined,
  })

  return (
    <div
      className={styles.separator({ className })}
      ref={ref}
      {...separatorProps}
    />
  )
}

type StepsContentProps = ComponentPropsWithoutRef<"div"> & {
  index: number
  ref?: Ref<HTMLDivElement>
}

Steps.Content = function StepsContent({
  index,
  children,
  className,
  ref,
  ...props
}: StepsContentProps) {
  const { api, styles } = useStepsContext()
  const { role: _tabpanelRole, ...machineContentProps } = api.getContentProps({
    index,
  })
  const contentProps = mergeProps(machineContentProps, props)
  useRegisterStepsContent(index)

  return (
    // biome-ignore lint/a11y/useSemanticElements: A workflow panel can contain more than form controls, so it is a group rather than a fieldset.
    <div
      className={styles.content({ className })}
      ref={ref}
      role="group"
      {...contentProps}
      tabIndex={-1}
    >
      {children}
    </div>
  )
}

type StepsProgressProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  ref?: Ref<HTMLDivElement>
}

Steps.Progress = function StepsProgress({
  "aria-label": ariaLabel,
  className,
  ref,
  style,
  ...props
}: StepsProgressProps) {
  const { api, orientation, styles } = useStepsContext()
  const messages = useUiMessages()
  // A progressbar needs an accessible name (axe aria-progressbar-name).
  const progressProps = mergeProps(props, api.getProgressProps())

  return (
    <div
      className={styles.progress({ className })}
      ref={ref}
      {...progressProps}
      aria-label={ariaLabel ?? messages.steps.progress}
      data-orientation={orientation}
      role="progressbar"
      style={style}
    >
      <span
        aria-hidden="true"
        className={styles.progressRange()}
        data-orientation={orientation}
      />
    </div>
  )
}

type StepsCompletedContentProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

Steps.CompletedContent = function StepsCompletedContent({
  children,
  className,
  ref,
  ...props
}: StepsCompletedContentProps) {
  const { api, styles } = useStepsContext()
  const messages = useUiMessages()
  const {
    "aria-labelledby": _triggerLabel,
    role: _tabPanelRole,
    ...machineContentProps
  } = api.getContentProps({ index: api.count })
  const contentProps = mergeProps(machineContentProps, props)

  return (
    // biome-ignore lint/a11y/useSemanticElements: Completion content is a named group, not a group of form controls.
    <div
      className={styles.completedContent({ className })}
      ref={ref}
      role="group"
      {...contentProps}
      aria-label={
        props["aria-label"] ??
        (props["aria-labelledby"] ? undefined : messages.steps.complete)
      }
      data-complete={api.isCompleted || undefined}
      data-part="completed-content"
      tabIndex={-1}
    >
      {children}
    </div>
  )
}

type StepsControlProps = Omit<ButtonProps, "ref"> & {
  ref?: Ref<HTMLButtonElement>
}

Steps.PrevTrigger = function StepsPrevTrigger({
  className,
  ref,
  size,
  appearance = "outline",
  severity = "secondary",
  ...props
}: StepsControlProps) {
  const {
    api,
    styles,
    size: rootSize,
    requestNavigationFocus,
  } = useStepsContext()
  const {
    onClick: onPrevTriggerClick,
    disabled: prevTriggerDisabled,
    ...restPrevTriggerProps
  } = api.getPrevTriggerProps()
  const { onClick, disabled, ...restProps } = props
  const buttonProps = mergeProps(restProps, restPrevTriggerProps)
  const isDisabled = Boolean(disabled || prevTriggerDisabled)

  return (
    <Button
      appearance={appearance}
      className={styles.prevTrigger({ className })}
      ref={ref}
      severity={severity}
      size={size ?? getControlSize(rootSize)}
      {...buttonProps}
      disabled={isDisabled}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) {
          requestNavigationFocus(event.currentTarget, () => {
            onPrevTriggerClick?.(event)
          })
        }
      }}
    />
  )
}

Steps.NextTrigger = function StepsNextTrigger({
  className,
  ref,
  size,
  appearance = "solid",
  severity = "primary",
  ...props
}: StepsControlProps) {
  const {
    api,
    styles,
    size: rootSize,
    requestNavigationFocus,
  } = useStepsContext()
  const {
    onClick: onNextTriggerClick,
    disabled: nextTriggerDisabled,
    ...restNextTriggerProps
  } = api.getNextTriggerProps()
  const { onClick, disabled, ...restProps } = props
  const buttonProps = mergeProps(restProps, restNextTriggerProps)
  const isDisabled = Boolean(disabled || nextTriggerDisabled)

  return (
    <Button
      appearance={appearance}
      className={styles.nextTrigger({ className })}
      ref={ref}
      severity={severity}
      size={size ?? getControlSize(rootSize)}
      {...buttonProps}
      disabled={isDisabled}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) {
          requestNavigationFocus(event.currentTarget, () => {
            onNextTriggerClick?.(event)
          })
        }
      }}
    />
  )
}

// Keep native TypeScript declarations from hiding siblings behind a Root export alias.
Steps.Root = Steps satisfies typeof Steps
Steps.displayName = "Steps"

// Declare colliding member names explicitly so native TypeScript emits no synthetic public aliases.
// biome-ignore lint/style/noNamespace: Ambient merging preserves compound functions without emitting runtime code.
export declare namespace Steps {
  // biome-ignore lint/suspicious/noShadowRestrictedNames: This ambient member describes the existing writable compound API.
  export let Number: (props: StepsNumberProps) => import("react").JSX.Element
}
