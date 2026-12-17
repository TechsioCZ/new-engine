/**
 * VerticalNavigation — @techsio/ui-kit molecule.
 * @component VerticalNavigation
 * @componentVersion v2.1.0
 * @skill vertical-navigation-usage
 * @changelog libs/ui/stories/changelog/changelog.stories.tsx
 */
"use client"

import { connect, machine } from "@zag-js/collapsible"
import type { Props as CollapsibleProps } from "@zag-js/collapsible"
import { mergeProps, normalizeProps, useMachine } from "@zag-js/react"
import { useContext, useId, useState } from "react"
import type { ComponentProps, ElementType, ReactNode } from "react"

import { Button } from "../atoms/button"
import { Icon } from "../atoms/icon"
import type { IconProps } from "../atoms/icon"
import { LinkButton } from "../atoms/link-button"
import type { LinkButtonProps } from "../atoms/link-button"
import { Tooltip } from "../atoms/tooltip"
import {
  useVerticalNavigationBranchContext,
  useVerticalNavigationContext,
  VerticalNavigationBranchContext,
  VerticalNavigationContext,
  VerticalNavigationDepthContext,
} from "../internal/molecules/vertical-navigation.context"
import type {
  VerticalNavigationAppearance,
  VerticalNavigationSeverity,
  VerticalNavigationSize,
} from "../internal/molecules/vertical-navigation.context"
import { verticalNavigationStyles } from "../internal/molecules/vertical-navigation.styles"
import { useUIDefaults } from "../theme/ui-provider"
import { Popover } from "./popover"

export type {
  VerticalNavigationAppearance,
  VerticalNavigationSeverity,
  VerticalNavigationSize,
} from "../internal/molecules/vertical-navigation.context"

export type VerticalNavigationProps = Omit<ComponentProps<"nav">, "dir"> & {
  size?: VerticalNavigationSize
  dir?: "ltr" | "rtl"
  /** Maximum cumulative indent; the semantic nesting is never flattened. */
  maxIndentDepth?: number
  /**
   * Icon rail for a collapsed Sidebar: labels stay available to assistive technology, `tooltip`s show and
   * branches open as popovers.
   */
  collapsed?: boolean
}

/** Names an icon-only control. Expanded rows style their direct children, so the wrapper exists only on the rail. */
function RailTooltip({
  children,
  suppressed = false,
  tooltip,
}: {
  children: ReactNode
  suppressed?: boolean
  tooltip?: ReactNode
}) {
  const { collapsed, dir } = useVerticalNavigationContext()
  if (!collapsed || tooltip === undefined) {
    return children
  }
  return (
    <Tooltip
      content={tooltip}
      dir={dir}
      disabled={suppressed}
      placement={dir === "rtl" ? "left" : "right"}
    >
      {children}
    </Tooltip>
  )
}

export function VerticalNavigation({
  size: sizeProp,
  maxIndentDepth = 3,
  dir,
  collapsed,
  className,
  children,
  ...props
}: VerticalNavigationProps) {
  const { size = "md" } = useUIDefaults(
    "VerticalNavigation",
    { size: sizeProp },
    verticalNavigationStyles
  )
  const [openBranches] = useState(() => new Map<string, boolean>())
  return (
    <VerticalNavigationContext.Provider
      value={{ size, maxIndentDepth, dir, collapsed, openBranches }}
    >
      <VerticalNavigationDepthContext.Provider value={0}>
        <VerticalNavigationBranchContext.Provider value={null}>
          <nav
            {...props}
            className={verticalNavigationStyles({ size }).root({ className })}
            data-collapsed={collapsed || undefined}
            data-part="root"
            data-scope="vertical-navigation"
            dir={dir}
          >
            {children}
          </nav>
        </VerticalNavigationBranchContext.Provider>
      </VerticalNavigationDepthContext.Provider>
    </VerticalNavigationContext.Provider>
  )
}

VerticalNavigation.Root = VerticalNavigation

VerticalNavigation.List = function VerticalNavigationList({
  children,
  className,
  ...props
}: ComponentProps<"ul">) {
  useVerticalNavigationContext()
  const depth = useContext(VerticalNavigationDepthContext)
  return (
    <VerticalNavigationDepthContext.Provider value={depth + 1}>
      <ul
        {...props}
        className={verticalNavigationStyles().list({ className })}
        data-depth={depth}
        data-part="list"
        data-scope="vertical-navigation"
      >
        {children}
      </ul>
    </VerticalNavigationDepthContext.Provider>
  )
}

VerticalNavigation.Item = function VerticalNavigationItem({
  className,
  ...props
}: ComponentProps<"li">) {
  useVerticalNavigationContext()
  return (
    <VerticalNavigationBranchContext.Provider value={null}>
      <li
        {...props}
        className={verticalNavigationStyles().item({ className })}
        data-part="item"
        data-scope="vertical-navigation"
      />
    </VerticalNavigationBranchContext.Provider>
  )
}

VerticalNavigation.Row = function VerticalNavigationRow({
  className,
  ...props
}: ComponentProps<"div">) {
  const { collapsed } = useVerticalNavigationContext()
  const branch = useContext(VerticalNavigationBranchContext)
  return (
    <div
      {...props}
      className={verticalNavigationStyles({ collapsed }).row({ className })}
      data-current-path={branch?.containsCurrent || undefined}
      data-part="row"
      data-scope="vertical-navigation"
    />
  )
}

export type VerticalNavigationLinkProps<T extends ElementType = "a"> = Omit<
  LinkButtonProps<T>,
  "size" | "appearance" | "unstyled" | "severity" | "block" | "uppercase"
> & {
  current?: boolean
  /** Shown beside the icon while the navigation is `collapsed`. */
  tooltip?: ReactNode
}

VerticalNavigation.Link = function VerticalNavigationLink<
  T extends ElementType = "a",
>({
  current = false,
  className,
  tooltip,
  ...props
}: VerticalNavigationLinkProps<T>) {
  const { size, collapsed } = useVerticalNavigationContext()
  const branch = useContext(VerticalNavigationBranchContext)
  // Restore the generic target props after removing navigation-owned styling props.
  return (
    <RailTooltip tooltip={tooltip}>
      <LinkButton<T>
        {...(props as LinkButtonProps<T>)}
        aria-current={current ? "page" : undefined}
        className={verticalNavigationStyles({ size, collapsed }).link({
          className,
        })}
        composition={true}
        data-current={current || undefined}
        data-current-path={branch?.containsCurrent || undefined}
        data-part="link"
        data-scope="vertical-navigation"
        size="current"
        unstyled
      />
    </RailTooltip>
  )
}

export type VerticalNavigationIconProps = IconProps

VerticalNavigation.Icon = function VerticalNavigationIcon({
  className,
  size: iconSize = "current",
  ...props
}: VerticalNavigationIconProps) {
  const { size, collapsed } = useVerticalNavigationContext()
  return (
    <span
      aria-hidden="true"
      className={verticalNavigationStyles({ size, collapsed }).icon({
        className,
      })}
      data-part="icon"
      data-scope="vertical-navigation"
    >
      <Icon {...props} size={iconSize} />
    </span>
  )
}

/** The text of a link or branch trigger; only assistive technology reads it while `collapsed`. */
VerticalNavigation.Label = function VerticalNavigationLabel({
  className,
  ...props
}: ComponentProps<"span">) {
  const { collapsed } = useVerticalNavigationContext()
  return (
    <span
      {...props}
      className={verticalNavigationStyles({ collapsed }).label({ className })}
      data-part="label"
      data-scope="vertical-navigation"
    />
  )
}

/** End slot of a link or branch trigger, e.g. a count `Badge`; hidden while `collapsed`. */
VerticalNavigation.Trailing = function VerticalNavigationTrailing({
  className,
  ...props
}: ComponentProps<"span">) {
  const { collapsed } = useVerticalNavigationContext()
  return (
    <span
      {...props}
      className={verticalNavigationStyles({ collapsed }).trailing({
        className,
      })}
      data-part="trailing"
      data-scope="vertical-navigation"
    />
  )
}

export type VerticalNavigationBranchProps = Omit<
  ComponentProps<"li">,
  "onChange" | "dir"
> &
  Pick<
    CollapsibleProps,
    "open" | "defaultOpen" | "onOpenChange" | "disabled" | "getRootNode"
  > & {
    containsCurrent?: boolean
    /** Give a nested uncontrolled branch an `id` to keep its open state across the icon rail and its popover. */
    id?: string
  }

VerticalNavigation.Branch = function VerticalNavigationBranch({
  id,
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  getRootNode,
  containsCurrent = false,
  children,
  className,
  ...props
}: VerticalNavigationBranchProps) {
  const { dir, collapsed, openBranches } = useVerticalNavigationContext()
  const [initialOpen] = useState(
    () => (id === undefined ? undefined : openBranches.get(id)) ?? defaultOpen
  )
  const [flyoutOpen, setFlyoutOpen] = useState(false)
  // Leaving the rail closes its popover, so it cannot reappear on the next collapse.
  if (flyoutOpen && !collapsed) {
    setFlyoutOpen(false)
  }
  const generatedId = useId()
  const service = useMachine(machine, {
    id: id ?? generatedId,
    dir,
    open,
    defaultOpen: initialOpen,
    onOpenChange: (details) => {
      if (id !== undefined) {
        openBranches.set(id, details.open)
      }
      onOpenChange?.(details)
    },
    disabled,
    getRootNode,
  })
  const api = connect(service, normalizeProps)
  const branch = (
    <li
      {...mergeProps(props, api.getRootProps())}
      className={verticalNavigationStyles().item({ className })}
      data-current-path={containsCurrent || undefined}
      data-part="branch"
      data-scope="vertical-navigation"
    >
      {children}
    </li>
  )
  return (
    <VerticalNavigationBranchContext.Provider
      value={{
        api,
        containsCurrent,
        flyout: collapsed
          ? { open: flyoutOpen, close: () => setFlyoutOpen(false) }
          : undefined,
      }}
    >
      <Popover
        dir={dir}
        getRootNode={getRootNode}
        onOpenChange={(details) => setFlyoutOpen(details.open)}
        open={Boolean(collapsed) && flyoutOpen}
        placement={dir === "rtl" ? "left-start" : "right-start"}
        size="sm"
      >
        {branch}
      </Popover>
    </VerticalNavigationBranchContext.Provider>
  )
}

export type VerticalNavigationBranchTriggerProps = Omit<
  ComponentProps<typeof Button>,
  "size" | "appearance" | "unstyled" | "severity" | "block" | "uppercase"
> & {
  /** Shown beside the icon while the navigation is `collapsed`. */
  tooltip?: ReactNode
}

VerticalNavigation.BranchTrigger = function VerticalNavigationBranchTrigger({
  className,
  disabled,
  tooltip,
  ...props
}: VerticalNavigationBranchTriggerProps) {
  const { size, collapsed } = useVerticalNavigationContext()
  const { api, containsCurrent, flyout } = useVerticalNavigationBranchContext()

  if (flyout) {
    return (
      <RailTooltip suppressed={flyout.open} tooltip={tooltip}>
        <Popover.Trigger
          {...props}
          className={verticalNavigationStyles({ size, collapsed }).trigger({
            className,
          })}
          composition={true}
          data-current-path={containsCurrent || undefined}
          data-navigation-flyout-trigger=""
          disabled={disabled || api.disabled}
          unstyled
        />
      </RailTooltip>
    )
  }

  return (
    <RailTooltip tooltip={tooltip}>
      <Button
        {...mergeProps(props, api.getTriggerProps())}
        className={verticalNavigationStyles({ size }).trigger({ className })}
        composition={true}
        data-current-path={containsCurrent || undefined}
        data-part="branch-trigger"
        data-scope="vertical-navigation"
        disabled={disabled || api.disabled}
        size="current"
        unstyled
      />
    </RailTooltip>
  )
}

VerticalNavigation.BranchIndicator =
  function VerticalNavigationBranchIndicator({
    className,
    ...props
  }: ComponentProps<"span">) {
    const { size, collapsed } = useVerticalNavigationContext()
    const { api } = useVerticalNavigationBranchContext()
    return (
      <span
        {...mergeProps(props, api.getIndicatorProps())}
        aria-hidden="true"
        className={verticalNavigationStyles({ size, collapsed }).indicator({
          className,
        })}
        data-part="branch-indicator"
        data-scope="vertical-navigation"
      >
        <Icon icon="token-icon-vertical-navigation-chevron" size="current" />
      </span>
    )
  }

export type VerticalNavigationBranchContentProps = ComponentProps<"div"> & {
  /** Surface of the expanded content. Falls back to the nearest `UIProvider`, then `plain`. */
  appearance?: VerticalNavigationAppearance
  severity?: VerticalNavigationSeverity
  indent?: boolean
  showGuide?: boolean
}

VerticalNavigation.BranchContent = function VerticalNavigationBranchContent({
  appearance: appearanceProp,
  severity = "primary",
  indent = true,
  showGuide = false,
  className,
  ...props
}: VerticalNavigationBranchContentProps) {
  const { appearance = "plain" } = useUIDefaults(
    "VerticalNavigation",
    { appearance: appearanceProp },
    verticalNavigationStyles
  )
  const navigation = useVerticalNavigationContext()
  const { maxIndentDepth } = navigation
  const { api, flyout } = useVerticalNavigationBranchContext()
  const depth = useContext(VerticalNavigationDepthContext)

  if (flyout) {
    const { children, onClick, ...contentProps } = props
    return (
      <Popover.Context>
        {(popover) => (
          <Popover.Positioner>
            <Popover.Content
              {...contentProps}
              aria-labelledby={
                props["aria-labelledby"] ??
                (props["aria-label"] === undefined
                  ? popover.getTriggerProps().id
                  : undefined)
              }
              className={verticalNavigationStyles().flyout({ className })}
              onClick={(event) => {
                onClick?.(event)
                // A chosen link or button dismisses the popover; nested disclosures keep it open.
                if ((event.target as Element).closest('[data-part="link"]')) {
                  flyout.close()
                }
              }}
            >
              <VerticalNavigationContext.Provider
                value={{ ...navigation, collapsed: undefined }}
              >
                {children}
              </VerticalNavigationContext.Provider>
            </Popover.Content>
          </Popover.Positioner>
        )}
      </Popover.Context>
    )
  }

  return (
    <div
      {...mergeProps(props, api.getContentProps())}
      className={verticalNavigationStyles({ appearance, severity }).content({
        className,
      })}
      data-appearance={appearance}
      data-guide={showGuide || undefined}
      data-indented={(indent && depth <= maxIndentDepth) || undefined}
      data-part="branch-content"
      data-scope="vertical-navigation"
      data-severity={severity}
    />
  )
}

VerticalNavigation.Group = function VerticalNavigationGroup({
  appearance: appearanceProp,
  severity = "primary",
  className,
  ...props
}: ComponentProps<"div"> & {
  /** Group surface. Falls back to the nearest `UIProvider`, then `plain`. */
  appearance?: VerticalNavigationAppearance
  severity?: VerticalNavigationSeverity
}) {
  useVerticalNavigationContext()
  const { appearance = "plain" } = useUIDefaults(
    "VerticalNavigation",
    { appearance: appearanceProp },
    verticalNavigationStyles
  )
  return (
    <div
      {...props}
      className={verticalNavigationStyles({ appearance, severity }).group({
        className,
      })}
      data-appearance={appearance}
      data-part="group"
      data-scope="vertical-navigation"
      data-severity={severity}
    />
  )
}

VerticalNavigation.GroupLabel = function VerticalNavigationGroupLabel({
  className,
  ...props
}: ComponentProps<"h2">) {
  const { size, collapsed } = useVerticalNavigationContext()
  return (
    <h2
      {...props}
      className={verticalNavigationStyles({ size, collapsed }).groupLabel({
        className,
      })}
      data-part="group-label"
      data-scope="vertical-navigation"
    />
  )
}

VerticalNavigation.Separator = function VerticalNavigationSeparator({
  className,
  ...props
}: ComponentProps<"hr">) {
  useVerticalNavigationContext()
  return (
    <hr
      {...props}
      className={verticalNavigationStyles().separator({ className })}
      data-part="separator"
      data-scope="vertical-navigation"
    />
  )
}
