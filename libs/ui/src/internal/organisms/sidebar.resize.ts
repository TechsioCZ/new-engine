"use client"

import { useRef } from "react"
import type { ButtonHTMLAttributes, MouseEvent } from "react"

import { useSidebarContext } from "./sidebar.context"
import type { SidebarSide } from "./sidebar.context"

const DRAG_START_DISTANCE = 4
const KEYBOARD_STEP = 16

type Drag = {
  max: number
  min: number
  moved: boolean
  previousWidth: number | undefined
  startWidth: number
  startX: number
  width: number | null
}

type RailHandlers = Pick<
  ButtonHTMLAttributes<HTMLButtonElement>,
  | "onKeyDown"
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

  const finishDrag = () => {
    const current = drag.current
    drag.current = null
    context.setResizingSide(null)
    if (current?.moved && current.width !== null) {
      context.saveWidth(side, current.width)
    }
    return current?.moved ?? false
  }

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
      const width =
        getPanelWidth(event.currentTarget) +
        (grows ? KEYBOARD_STEP : -KEYBOARD_STEP)
      if (width <= min - KEYBOARD_STEP) {
        changeExpanded(false)
      } else {
        context.saveWidth(side, clamp(width, min, max))
      }
    },
    onPointerCancel: () => {
      finishDrag()
    },
    onPointerDown: (event) => {
      suppressClick.current = false
      if (event.button !== 0) {
        return
      }
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = {
        ...getBounds(),
        moved: false,
        previousWidth: context.widths[side],
        startWidth: getPanelWidth(event.currentTarget),
        startX: event.clientX,
        width: null,
      }
    },
    onPointerMove: (event) => {
      const current = drag.current
      if (!current) {
        return
      }
      const distance = (event.clientX - current.startX) * (growsRight ? 1 : -1)
      if (!current.moved) {
        if (Math.abs(distance) < DRAG_START_DISTANCE) {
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
    onPointerUp: () => {
      suppressClick.current = finishDrag()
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
