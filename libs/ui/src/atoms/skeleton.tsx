/**
 * Skeleton — @techsio/ui-kit atom.
 *
 * @component Skeleton
 * @componentVersion v2.0.0
 * @skill skeleton-usage
 * @changelog libs/ui/stories/changelog/changelog.stories.tsx
 *
 * Versioning is enforced at commit by scripts/check-skill-sync.mjs: @componentVersion must match
 * the skeleton-usage skill's component_version and a changelog entry. Bump all three together.
 */
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ReactNode,
  type Ref,
  useContext,
} from "react"

import { useUiMessages } from "../messages/ui-messages-provider"
import { useUIDefaults } from "../theme/ui-provider"
import { tv } from "../utils"

const skeletonVariants = tv({
  slots: {
    root: ["relative min-w-0 overflow-clip"],
    shape: "relative min-w-0 overflow-clip",
    rectangle: "skeleton-rectangle w-full",
    circle: ["rounded-full", "shrink-0"],
    textContainer: ["flex", "flex-col"],
    textLine: ["h-skeleton-text-line", "rounded-skeleton-text", "w-full"],
  },
  variants: {
    severity: {
      primary: {
        root: "",
        circle: "bg-skeleton-bg-primary",
        rectangle: "bg-skeleton-bg-primary",
        textLine: "bg-skeleton-bg-primary",
      },
      secondary: {
        root: "",
        circle: "bg-skeleton-bg-secondary",
        rectangle: "bg-skeleton-bg-secondary",
        textLine: "bg-skeleton-bg-secondary",
      },
    },
    size: {
      sm: {
        circle: "size-skeleton-circle-sm",
        textContainer: "gap-skeleton-text-sm",
      },
      md: {
        circle: "size-skeleton-circle-md",
        textContainer: "gap-skeleton-text-md",
      },
      lg: {
        circle: "size-skeleton-circle-lg",
        textContainer: "gap-skeleton-text-lg",
      },
      xl: {
        circle: "size-skeleton-circle-xl",
        textContainer: "gap-skeleton-text-xl",
      },
    },
    speed: {
      slow: {
        shape: "animate-skeleton-pulse-slow",
      },
      normal: {
        shape: "animate-skeleton-pulse-normal",
      },
      fast: {
        shape: "animate-skeleton-pulse-fast",
      },
    },
  },
  defaultVariants: {
    severity: "primary",
    size: "md",
    speed: "normal",
  },
})

type SkeletonContextValue = {
  isLoaded: boolean
  severity?: "primary" | "secondary"
  speed?: "slow" | "normal" | "fast"
}

const SkeletonContext = createContext<SkeletonContextValue | null>(null)

const useSkeletonContext = () => useContext(SkeletonContext)

/**
 * Resolves skeleton props with context fallback.
 * Local props override context values.
 */
function useResolvedSkeletonProps(props: {
  isLoaded?: boolean
  severity?: "primary" | "secondary"
  speed?: "slow" | "normal" | "fast"
}) {
  const context = useSkeletonContext()
  return {
    isLoaded: props.isLoaded ?? context?.isLoaded ?? false,
    severity: props.severity ?? context?.severity,
    speed: props.speed ?? context?.speed,
  }
}

const LOADING_STATUS_PROPS = {
  role: "status",
  "aria-busy": true,
} as const

/**
 * Accessible semantics for a skeleton shape. A standalone shape is its own
 * loading status; a shape inside `<Skeleton>` is decorative because the root
 * already announces the loading state once. `aria-label` is only allowed on a
 * role that supports naming, hence `role="status"` instead of a bare div.
 * A consumer-hidden shape (`aria-hidden`) gets no status semantics at all.
 */
function useSkeletonA11yProps(ariaHidden?: boolean | "true" | "false") {
  const context = useSkeletonContext()
  const messages = useUiMessages()
  if (context) {
    return { "aria-hidden": true } as const
  }
  if (ariaHidden === true || ariaHidden === "true") {
    return { "aria-busy": true, "aria-hidden": true } as const
  }
  return { ...LOADING_STATUS_PROPS, "aria-label": messages.skeleton.loading }
}

type SkeletonRootProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  isLoaded?: boolean
  severity?: "primary" | "secondary"
  speed?: "slow" | "normal" | "fast"
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function Skeleton({
  isLoaded = false,
  severity,
  children,
  speed,
  className,
  ref,
  ...props
}: SkeletonRootProps) {
  const styles = skeletonVariants({ severity, speed })
  const messages = useUiMessages()

  return (
    <SkeletonContext.Provider value={{ isLoaded, severity, speed }}>
      {isLoaded ? (
        children
      ) : (
        <div
          {...LOADING_STATUS_PROPS}
          aria-label={messages.skeleton.loading}
          className={styles.root({ className })}
          ref={ref}
          {...props}
        >
          <div aria-hidden="true" className="contents" inert>
            {children}
          </div>
        </div>
      )}
    </SkeletonContext.Provider>
  )
}

type SkeletonCircleProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  size?: "sm" | "md" | "lg" | "xl"
  speed?: "slow" | "normal" | "fast"
  isLoaded?: boolean
  severity?: "primary" | "secondary"
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

Skeleton.Circle = function SkeletonCircle({
  size: sizeProp,
  speed,
  isLoaded,
  severity,
  children,
  className,
  ref,
  ...props
}: SkeletonCircleProps) {
  const { size = "md" } = useUIDefaults(
    "Skeleton",
    { size: sizeProp },
    skeletonVariants
  )
  const resolved = useResolvedSkeletonProps({ isLoaded, severity, speed })
  const a11yProps = useSkeletonA11yProps(props["aria-hidden"])

  const styles = skeletonVariants({
    size,
    severity: resolved.severity,
    speed: resolved.speed,
  })

  if (resolved.isLoaded) {
    return <>{children}</>
  }

  return (
    <div
      {...a11yProps}
      className={styles.shape({
        className: styles.circle({ className }),
      })}
      ref={ref}
      {...props}
    />
  )
}

type SkeletonTextProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  noOfLines?: number
  size?: "sm" | "md" | "lg" | "xl"
  speed?: "slow" | "normal" | "fast"
  lastLineWidth?: string
  isLoaded?: boolean
  severity?: "primary" | "secondary"
  children?: ReactNode
  containerClassName?: string
  ref?: Ref<HTMLDivElement>
}

Skeleton.Text = function SkeletonText({
  noOfLines = 3,
  size: sizeProp,
  speed,
  lastLineWidth = "80%",
  isLoaded,
  severity,
  children,
  containerClassName,
  className,
  ref,
  ...props
}: SkeletonTextProps) {
  const { size = "md" } = useUIDefaults(
    "Skeleton",
    { size: sizeProp },
    skeletonVariants
  )
  const resolved = useResolvedSkeletonProps({ isLoaded, severity, speed })
  const a11yProps = useSkeletonA11yProps(props["aria-hidden"])

  const styles = skeletonVariants({
    size,
    severity: resolved.severity,
    speed: resolved.speed,
  })

  if (resolved.isLoaded) {
    return <>{children}</>
  }

  // Guard against invalid values (negative, NaN, Infinity)
  const lineCount = Number.isFinite(noOfLines)
    ? Math.max(1, Math.floor(noOfLines))
    : 1

  return (
    <div
      {...a11yProps}
      className={styles.textContainer({ className: containerClassName })}
      ref={ref}
      {...props}
    >
      {Array.from({ length: lineCount }).map((_, index) => {
        const isLastLine = index === lineCount - 1
        const width = isLastLine && lineCount > 1 ? lastLineWidth : "100%"

        return (
          <div
            className={styles.shape({
              className: styles.textLine({ className }),
            })}
            // biome-ignore lint/suspicious/noArrayIndexKey: Fixed, stateless placeholder lines have no reorderable identity.
            key={`skeleton-text-${index}`}
            style={{ width }}
          />
        )
      })}
    </div>
  )
}

type SkeletonRectangleProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "children"
> & {
  speed?: "slow" | "normal" | "fast"
  isLoaded?: boolean
  severity?: "primary" | "secondary"
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

Skeleton.Rectangle = function SkeletonRectangle({
  speed,
  isLoaded,
  severity,
  children,
  className,
  ref,
  ...props
}: SkeletonRectangleProps) {
  const resolved = useResolvedSkeletonProps({ isLoaded, severity, speed })
  const a11yProps = useSkeletonA11yProps(props["aria-hidden"])

  const styles = skeletonVariants({
    severity: resolved.severity,
    speed: resolved.speed,
  })

  if (resolved.isLoaded) {
    return <>{children}</>
  }

  return (
    <div
      {...a11yProps}
      className={styles.shape({ className: styles.rectangle({ className }) })}
      ref={ref}
      {...props}
    />
  )
}
