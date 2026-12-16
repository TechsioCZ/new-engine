/**
 * Drawer - @techsio/ui-kit molecule.
 *
 * @component Drawer
 * @componentVersion v2.0.1
 * @skill drawer-usage
 * @changelog libs/ui/stories/changelog/changelog.stories.tsx
 */
"use client"

import type * as drawer from "@zag-js/drawer"
import { mergeProps } from "@zag-js/react"
import type { PortalProps } from "@zag-js/react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react"

import { ActionIcon } from "../atoms/action-icon"
import type { ActionIconProps } from "../atoms/action-icon"
import { Button } from "../atoms/button"
import type { ButtonProps } from "../atoms/button"
import type { IconType } from "../atoms/icon"
import {
  DrawerProvider,
  DrawerStackProvider,
  getDrawerPresenceProps,
  useComposedRefs,
  useDrawerContext,
  useDrawer as useDrawerMachine,
  useDrawerPresence,
  useDrawerStackContext,
} from "../internal/molecules/drawer.context"
import type {
  DrawerApi,
  DrawerPresenceProps,
  DrawerStackProviderProps,
  UseDrawerProps,
} from "../internal/molecules/drawer.context"
import { drawerVariants } from "../internal/molecules/drawer.styles"
import type { DrawerSize } from "../internal/molecules/drawer.styles"
import {
  OverlayContainerProvider,
  BodyPortal as Portal,
  restoreFocusAfterOverlayClose,
} from "../internal/overlay-portal"
import { useUiMessages } from "../messages/ui-messages-provider"
import { useUIDefaults } from "../theme/ui-provider"

export type {
  DrawerApi,
  DrawerPresenceProps,
  DrawerStackApi,
  UseDrawerProps,
} from "../internal/molecules/drawer.context"
export type { DrawerSize } from "../internal/molecules/drawer.styles"

function getDrawerQueryRoot(root: Node): Document | ShadowRoot {
  return root.nodeType === 9 || root.nodeType === 11
    ? (root as Document | ShadowRoot)
    : (root.ownerDocument ?? document)
}

type DrawerApiWithModal = DrawerApi & { modal?: boolean }

export function useDrawer(props: UseDrawerProps = {}): DrawerApi {
  const contentRef = useRef<HTMLElement | null>(null)
  const api = useDrawerMachine({
    ...props,
    initialFocusEl:
      props.initialFocusEl ??
      (props.role === "alertdialog"
        ? undefined
        : () => {
            const content = contentRef.current
            const active = content?.ownerDocument.activeElement
            // Trap activation is deferred. Honor focus already moved into the
            // drawer (including a nested popup) rather than reinitializing it.
            return active && content?.contains(active)
              ? (active as HTMLElement)
              : null
          }),
  })
  const previousOpen = useRef(api.open)
  const triggerRef = useRef<HTMLElement | null>(null)
  const cancelRestore = useRef<(() => void) | undefined>(undefined)

  // Capture live nodes while mounted, then restore only after presence and the
  // nested popup/focus-trap cleanup finish. The hook also covers RootProvider.
  useLayoutEffect(() => {
    if (api.open) {
      cancelRestore.current?.()
      const queryRoot = getDrawerQueryRoot(props.getRootNode?.() ?? document)
      const contentId = api.getContentProps().id
      const triggerId = api.getTriggerProps({
        value: api.triggerValue ?? undefined,
      }).id
      contentRef.current = contentId
        ? queryRoot.getElementById(contentId)
        : null
      triggerRef.current = triggerId
        ? queryRoot.getElementById(triggerId)
        : null
    } else if (previousOpen.current && props.restoreFocus !== false) {
      const content = contentRef.current
      if (content) {
        cancelRestore.current = restoreFocusAfterOverlayClose(
          content,
          () => props.finalFocusEl?.() ?? triggerRef.current
        )
      }
    }
    previousOpen.current = api.open
  })
  useEffect(() => () => cancelRestore.current?.(), [])
  // Zag's connect API does not expose `modal`, so the hook carries it on the
  // api. Drawer.Root and Drawer.RootProvider both read it from there. Zag's
  // default is modal.
  const apiWithModal: DrawerApiWithModal = {
    ...api,
    modal: props.modal ?? true,
  }
  return apiWithModal
}

export type DrawerPlacement = "bottom" | "end" | "start" | "top"

const swipeDirectionByPlacement = {
  bottom: "down",
  end: "end",
  start: "start",
  top: "up",
} satisfies Record<DrawerPlacement, drawer.SwipeDirection>

export type DrawerRootProps = Omit<UseDrawerProps, "swipeDirection"> &
  DrawerPresenceProps & {
    children?: ReactNode
    placement?: DrawerPlacement
    size?: DrawerSize
  }

export function Drawer({
  children,
  immediate,
  lazyMount = true,
  onEnterComplete,
  onExitComplete,
  placement = "end",
  size: sizeProp,
  skipAnimationOnMount = false,
  unmountOnExit = true,
  ...machineProps
}: DrawerRootProps) {
  const { size } = useUIDefaults("Drawer", { size: sizeProp }, drawerVariants)
  const api = useDrawer({
    ...machineProps,
    swipeDirection: swipeDirectionByPlacement[placement],
  })

  return (
    <DrawerProvider
      api={api}
      immediate={immediate}
      lazyMount={lazyMount}
      onEnterComplete={onEnterComplete}
      onExitComplete={onExitComplete}
      size={size}
      skipAnimationOnMount={skipAnimationOnMount}
      unmountOnExit={unmountOnExit}
    >
      {children}
    </DrawerProvider>
  )
}

export type DrawerRootProviderProps = DrawerPresenceProps & {
  children?: ReactNode
  size?: DrawerSize
  value: DrawerApi
}

Drawer.Root = Drawer

Drawer.RootProvider = function DrawerRootProvider({
  children,
  immediate,
  lazyMount = true,
  onEnterComplete,
  onExitComplete,
  size,
  skipAnimationOnMount = false,
  unmountOnExit = true,
  value,
}: DrawerRootProviderProps) {
  return (
    <DrawerProvider
      api={value}
      immediate={immediate}
      lazyMount={lazyMount}
      onEnterComplete={onEnterComplete}
      onExitComplete={onExitComplete}
      size={size}
      skipAnimationOnMount={skipAnimationOnMount}
      unmountOnExit={unmountOnExit}
    >
      {children}
    </DrawerProvider>
  )
}

export type DrawerTriggerProps = Omit<ButtonProps, "value"> &
  drawer.TriggerProps & {
    ref?: Ref<HTMLButtonElement>
  }

Drawer.Trigger = function DrawerTrigger({
  className,
  ref,
  value,
  ...props
}: DrawerTriggerProps) {
  const { api, styles } = useDrawerContext()
  const mergedProps = mergeProps(api.getTriggerProps({ value }), props)

  return (
    <Button
      {...mergedProps}
      className={styles.trigger({ className })}
      ref={ref}
    />
  )
}

export type DrawerPortalProps = PortalProps & {
  children?: ReactNode
}

Drawer.Portal = function DrawerPortal(props: DrawerPortalProps) {
  return <Portal {...props} />
}

export type DrawerBackdropProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

Drawer.Backdrop = function DrawerBackdrop({
  className,
  ref,
  ...props
}: DrawerBackdropProps) {
  const { api, presenceOptions, styles } = useDrawerContext()
  const modal = (api as DrawerApiWithModal).modal ?? true
  const presence = useDrawerPresence({
    ...presenceOptions,
    present: api.open,
  })
  const composedRef = useComposedRefs(presence.ref, ref)

  if (presence.unmounted) {
    return null
  }

  const mergedProps = mergeProps(
    api.getBackdropProps(),
    getDrawerPresenceProps(api.open, presence),
    props
  )

  return (
    <div
      {...mergedProps}
      className={styles.backdrop({
        className: [modal && "pointer-events-auto", className],
      })}
      ref={composedRef}
    />
  )
}

export type DrawerPositionerProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

Drawer.Positioner = function DrawerPositioner({
  className,
  ref,
  ...props
}: DrawerPositionerProps) {
  const { api, presence, styles } = useDrawerContext()

  if (presence.unmounted) {
    return null
  }

  const mergedProps = mergeProps(
    api.getPositionerProps(),
    getDrawerPresenceProps(api.open, presence),
    props
  )

  return (
    <div
      {...mergedProps}
      className={styles.positioner({ className })}
      ref={ref}
    />
  )
}

export type DrawerContentProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "draggable"
> &
  drawer.ContentProps & {
    ref?: Ref<HTMLDivElement>
  }

Drawer.Content = function DrawerContent({
  children,
  className,
  draggable = true,
  ref,
  ...props
}: DrawerContentProps) {
  const { api, presence, styles } = useDrawerContext()
  const [contentElement, setContentElement] = useState<HTMLDivElement | null>(
    null
  )
  const externalRef = useComposedRefs(ref, setContentElement)
  const composedRef = useComposedRefs(presence.ref, externalRef)

  if (presence.unmounted) {
    return null
  }

  const mergedProps = mergeProps(
    api.getContentProps({ draggable }),
    getDrawerPresenceProps(api.open, presence),
    props
  )

  return (
    <div
      {...mergedProps}
      className={styles.content({ className })}
      ref={composedRef}
    >
      <OverlayContainerProvider
        container={
          api.open && mergedProps["aria-modal"] === true ? contentElement : null
        }
      >
        <div className="drawer-visible-viewport">{children}</div>
      </OverlayContainerProvider>
    </div>
  )
}

export type DrawerSectionProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

export type DrawerHeaderProps = DrawerSectionProps

Drawer.Header = function DrawerHeader({
  className,
  ref,
  ...props
}: DrawerHeaderProps) {
  const { styles } = useDrawerContext()
  return <div className={styles.header({ className })} ref={ref} {...props} />
}

export type DrawerBodyProps = DrawerSectionProps

Drawer.Body = function DrawerBody({
  className,
  ref,
  ...props
}: DrawerBodyProps) {
  const { styles } = useDrawerContext()
  return <div className={styles.body({ className })} ref={ref} {...props} />
}

export type DrawerFooterProps = DrawerSectionProps

Drawer.Footer = function DrawerFooter({
  className,
  ref,
  ...props
}: DrawerFooterProps) {
  const { styles } = useDrawerContext()
  return (
    <div
      className={styles.footer({
        className: ["drawer-visible-footer", className],
      })}
      ref={ref}
      {...props}
    />
  )
}

export type DrawerTitleProps = ComponentPropsWithoutRef<"h2"> & {
  ref?: Ref<HTMLHeadingElement>
}

Drawer.Title = function DrawerTitle({
  className,
  ref,
  ...props
}: DrawerTitleProps) {
  const { api, styles } = useDrawerContext()

  return (
    <h2
      {...mergeProps(api.getTitleProps(), props)}
      className={styles.title({ className })}
      ref={ref}
    />
  )
}

export type DrawerDescriptionProps = ComponentPropsWithoutRef<"p"> & {
  ref?: Ref<HTMLParagraphElement>
}

Drawer.Description = function DrawerDescription({
  className,
  ref,
  ...props
}: DrawerDescriptionProps) {
  const { api, styles } = useDrawerContext()

  return (
    <p
      {...mergeProps(api.getDescriptionProps(), props)}
      className={styles.description({ className })}
      ref={ref}
    />
  )
}

type DrawerIconCloseTriggerProps = Omit<ActionIconProps, "icon"> & {
  children?: undefined
  icon?: IconType
}

type DrawerTextCloseTriggerProps = ButtonProps & {
  children: NonNullable<ReactNode>
  ref?: Ref<HTMLButtonElement>
}

export type DrawerCloseTriggerProps =
  | DrawerIconCloseTriggerProps
  | DrawerTextCloseTriggerProps

Drawer.CloseTrigger = function DrawerCloseTrigger(
  props: DrawerCloseTriggerProps
) {
  const messages = useUiMessages()
  const { api, styles } = useDrawerContext()
  const { onClick: onMachineClick, ...machineProps } =
    api.getCloseTriggerProps()

  if (props.children == null) {
    const {
      children: _children,
      className: iconClassName,
      icon: iconName = "token-icon-drawer-close",
      onClick: onIconClick,
      ref: iconRef,
      size: iconSize = "md",
      severity = "neutral",
      type: iconType = "button",
      ...iconProps
    } = props
    const mergedProps = mergeProps(iconProps, machineProps)

    return (
      <ActionIcon
        {...mergedProps}
        aria-label={mergedProps["aria-label"] ?? messages.drawer.close}
        className={styles.closeTrigger({ className: iconClassName })}
        icon={iconName}
        onClick={(event) => {
          onIconClick?.(event)
          if (!event.defaultPrevented) {
            onMachineClick?.(event)
          }
        }}
        ref={iconRef}
        severity={severity}
        size={iconSize}
        type={iconType}
      />
    )
  }

  const {
    children,
    className,
    icon,
    onClick,
    ref,
    size = "current",
    unstyled,
    type = "button",
    ...buttonProps
  } = props
  const mergedProps = mergeProps(buttonProps, machineProps)

  return (
    <Button
      {...mergedProps}
      className={styles.closeTrigger({ className })}
      icon={icon}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) {
          onMachineClick?.(event)
        }
      }}
      ref={ref}
      size={size}
      type={type}
      unstyled={
        // Unstyled by default; an explicit look opts back into Button visuals.
        unstyled ??
        (buttonProps.appearance === undefined &&
          buttonProps.severity === undefined)
      }
    >
      {children}
    </Button>
  )
}

export type DrawerGrabberProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

Drawer.Grabber = function DrawerGrabber({
  className,
  ref,
  ...props
}: DrawerGrabberProps) {
  const { api, styles } = useDrawerContext()
  const mergedProps = mergeProps(api.getGrabberProps(), props)

  return (
    <div
      {...mergedProps}
      className={styles.grabber({ className })}
      data-swipe-direction={api.swipeDirection}
      ref={ref}
    />
  )
}

export type DrawerGrabberIndicatorProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

Drawer.GrabberIndicator = function DrawerGrabberIndicator({
  className,
  ref,
  ...props
}: DrawerGrabberIndicatorProps) {
  const { api, styles } = useDrawerContext()

  return (
    <div
      {...mergeProps(api.getGrabberIndicatorProps(), props)}
      className={styles.grabberIndicator({ className })}
      ref={ref}
    />
  )
}

export type DrawerSwipeAreaProps = ComponentPropsWithoutRef<"div"> &
  drawer.SwipeAreaProps & {
    ref?: Ref<HTMLDivElement>
  }

Drawer.SwipeArea = function DrawerSwipeArea({
  className,
  disabled,
  ref,
  swipeDirection,
  ...props
}: DrawerSwipeAreaProps) {
  const { api, styles } = useDrawerContext()

  return (
    <div
      {...mergeProps(
        api.getSwipeAreaProps({ disabled, swipeDirection }),
        props
      )}
      className={styles.swipeArea({ className })}
      ref={ref}
    />
  )
}

export type DrawerContextProps = {
  children: (api: DrawerApi) => ReactNode
}

Drawer.Context = function DrawerContext({ children }: DrawerContextProps) {
  return children(useDrawerContext().api)
}

export type DrawerStackProps = DrawerStackProviderProps

Drawer.Stack = DrawerStackProvider

export type DrawerIndentProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>
}

Drawer.Indent = function DrawerIndent({
  className,
  ref,
  ...props
}: DrawerIndentProps) {
  const api = useDrawerStackContext()
  const { indent } = drawerVariants()

  return (
    <div
      {...mergeProps(api.getIndentProps(), props)}
      className={indent({ className })}
      ref={ref}
    />
  )
}

export type DrawerIndentBackgroundProps = DrawerIndentProps

Drawer.IndentBackground = function DrawerIndentBackground({
  className,
  ref,
  ...props
}: DrawerIndentBackgroundProps) {
  const api = useDrawerStackContext()
  const { indentBackground } = drawerVariants()

  return (
    <div
      {...mergeProps(api.getIndentBackgroundProps(), props)}
      className={indentBackground({ className })}
      ref={ref}
    />
  )
}

Drawer.displayName = "Drawer"

export type DrawerElementIds = drawer.ElementIds
export type DrawerFocusOutsideEvent = drawer.FocusOutsideEvent
export type DrawerInteractOutsideEvent = drawer.InteractOutsideEvent
export type DrawerOpenChangeDetails = drawer.OpenChangeDetails
export type DrawerPointerDownOutsideEvent = drawer.PointerDownOutsideEvent
export type DrawerResolvedSnapPoint = drawer.ResolvedSnapPoint
export type DrawerSnapPoint = drawer.SnapPoint
export type DrawerSnapPointChangeDetails = drawer.SnapPointChangeDetails
export type DrawerStack = drawer.DrawerStack
export type DrawerStackSnapshot = drawer.DrawerStackSnapshot
export type DrawerSwipeDirection = drawer.SwipeDirection
export type DrawerTriggerValueChangeDetails = drawer.TriggerValueChangeDetails
