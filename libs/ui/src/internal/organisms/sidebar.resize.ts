"use client"

import { useLayoutEffect, useRef } from "react"
import type { ButtonHTMLAttributes, MouseEvent } from "react"

import { useSidebarContext } from "./sidebar.context"
import type { SidebarSide } from "./sidebar.context"

const DRAG_START_DISTANCE = 4
const KEYBOARD_STEP = 16

type Drag = {
  max: number
  min: number
  moved: boolean
  pointerId: number
  previousWidth: number | undefined
  startWidth: number
  startX: number
  width: number | null
}

type RailHandlers = Pick<
  ButtonHTMLAttributes<HTMLButtonElement>,
  | "onKeyDown"
  | "onLostPointerCapture"
  | "onPointerCancel"
  | "onPointerDown"
  | "onPointerMove"
  | "onPointerUp"
>

const clamp = (value: number, min: number, max: number) =>
  Math.round(Math.min(Math.max(value, min), max))

/** Dragging the rail resizes the panel; past half the minimum width it collapses. */
export function useSidebarRailResize(side: SidebarSide, enabled: boolean) {
  const context = useSidebarContext()
  const boundsRef = useRef<HTMLSpanElement>(null)
  const drag = useRef<Drag | null>(null)
  const suppressClick = useRef(false)
  const expanded = context.isExpanded(side)
  const growsRight = (side === "start") === (context.dir === "ltr")

  // Tokens decide the bounds; the sentinel resolves them to pixels.
  const getBounds = () => {
    const bounds = boundsRef.current
    const style = bounds && getComputedStyle(bounds)
    return {
      max: style ? Number.parseFloat(style.maxWidth) : 0,
      min: style ? Number.parseFloat(style.minWidth) : 0,
    }
  }
  const getPanelWidth = (rail: HTMLElement) =>
    rail.closest('[data-part="panel"]')?.getBoundingClientRect().width ?? 0

  const changeExpanded = (next: boolean) => {
    if (next !== expanded) {
      context.setExpanded(side, next)
    }
  }

  /** Ends the drag however it stopped. An interrupted one keeps the width it reached. */
  const finishDrag = () => {
    const current = drag.current
    if (!current) {
      return
    }
    drag.current = null
    // Releasing the button still sends a click, also after an interrupted drag.
    suppressClick.current = current.moved
    if (current.moved) {
      context.setResizingSide(null)
    }
    if (current.width !== null) {
      context.saveWidth(side, current.width)
    }
  }

  const finishDragRef = useRef(finishDrag)
  useLayoutEffect(() => {
    finishDragRef.current = finishDrag
  })
  /*
   * No pointer event ends a drag when the rail unmounts (the layout turned mobile) or the user
   * changes. The cleanup still holds the previous key, so the width stays with its own user.
   */
  useLayoutEffect(
    () => () => {
      finishDragRef.current()
    },
    [context.widthStorageKey]
  )

  const ownsDrag = (pointerId: number) => drag.current?.pointerId === pointerId

  const handlers: RailHandlers = {
    onKeyDown: (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
        return
      }
      event.preventDefault()
      const grows = (event.key === "ArrowRight") === growsRight
      if (!expanded) {
        changeExpanded(grows)
        return
      }
      const { max, min } = getBounds()
      // The chosen width, not the rendered one: a held key is faster than the panel's transition.
      const chosen = context.widths[side]
      const from =
        chosen === undefined
          ? getPanelWidth(event.currentTarget)
          : clamp(chosen, min, max)
      const width = from + (grows ? KEYBOARD_STEP : -KEYBOARD_STEP)
      if (width <= min - KEYBOARD_STEP) {
        changeExpanded(false)
      } else {
        context.saveWidth(side, clamp(width, min, max))
      }
    },
    onLostPointerCapture: (event) => {
      if (ownsDrag(event.pointerId)) {
        finishDrag()
      }
    },
    onPointerCancel: (event) => {
      if (ownsDrag(event.pointerId)) {
        finishDrag()
      }
    },
    onPointerDown: (event) => {
      // One drag at a time: a second finger on this or the other rail is ignored.
      if (event.button !== 0 || drag.current || context.resizingSide !== null) {
        return
      }
      suppressClick.current = false
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = {
        ...getBounds(),
        moved: false,
        pointerId: event.pointerId,
        previousWidth: context.widths[side],
        startWidth: getPanelWidth(event.currentTarget),
        startX: event.clientX,
        width: null,
      }
    },
    onPointerMove: (event) => {
      const current = drag.current
      if (!current || current.pointerId !== event.pointerId) {
        return
      }
      const distance = (event.clientX - current.startX) * (growsRight ? 1 : -1)
      if (!current.moved) {
        if (Math.abs(distance) < DRAG_START_DISTANCE) {
          return
        }
        if (context.resizingSide !== null) {
          // The other rail started moving first.
          drag.current = null
          return
        }
        current.moved = true
        context.setResizingSide(side)
      }
      const width = current.startWidth + distance
      if (width < current.min / 2) {
        // Collapsing keeps the width the panel had before the drag.
        current.width = null
        context.setWidth(side, current.previousWidth)
        changeExpanded(false)
        return
      }
      changeExpanded(true)
      current.width = clamp(width, current.min, current.max)
      context.setWidth(side, current.width)
    },
    onPointerUp: (event) => {
      if (ownsDrag(event.pointerId)) {
        finishDrag()
      }
    },
  }

  return {
    boundsRef,
    handlers: enabled ? handlers : {},
    /** The browser sends a click after a drag; only a plain click toggles. */
    shouldIgnoreClick: (event: MouseEvent) => {
      const ignored = suppressClick.current && event.detail !== 0
      suppressClick.current = false
      return ignored
    },
  }
}
