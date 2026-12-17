"use client"

import { useState, useSyncExternalStore } from "react"

import type { SidebarSide } from "./sidebar.context"

type SidebarWidths = Partial<Record<SidebarSide, number>>

const subscribeNever = () => () => {
  /* Only this Sidebar writes the key while it is mounted. */
}

function readStorage(key: string | undefined) {
  if (!key) {
    return null
  }
  try {
    return globalThis.localStorage.getItem(key)
  } catch {
    // Storage can be blocked; the default width still works.
    return null
  }
}

function parseWidths(stored: string | null): SidebarWidths {
  if (!stored) {
    return {}
  }
  try {
    const value = JSON.parse(stored) as Record<string, unknown> | null
    const widths: SidebarWidths = {}
    for (const side of ["start", "end"] as const) {
      const width = value?.[side]
      if (typeof width === "number" && Number.isFinite(width)) {
        widths[side] = width
      }
    }
    return widths
  } catch {
    return {}
  }
}

/** Panel widths chosen by dragging; with a key they survive a reload. */
export function useSidebarWidths(storageKey: string | undefined) {
  const stored = useSyncExternalStore(
    subscribeNever,
    () => readStorage(storageKey),
    () => null
  )
  const [draft, setDraft] = useState<{
    storageKey: string | undefined
    widths: SidebarWidths
  } | null>(null)
  const [resizingSide, setResizingSide] = useState<SidebarSide | null>(null)
  // A draft belongs to its key, so another user's key starts from their own saved width.
  const widths =
    draft && draft.storageKey === storageKey
      ? draft.widths
      : parseWidths(stored)

  return {
    resizingSide,
    saveWidth: (side: SidebarSide, width: number) => {
      const next = { ...widths, [side]: width }
      setDraft({ storageKey, widths: next })
      if (storageKey) {
        try {
          globalThis.localStorage.setItem(storageKey, JSON.stringify(next))
        } catch {
          /* The width still applies until the page is closed. */
        }
      }
    },
    setResizingSide,
    widthStorageKey: storageKey,
    setWidth: (side: SidebarSide, width: number | undefined) =>
      setDraft({ storageKey, widths: { ...widths, [side]: width } }),
    widths,
  }
}
