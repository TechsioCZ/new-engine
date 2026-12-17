import type { Api } from "@zag-js/collapsible"
import type { PropTypes } from "@zag-js/react"
import { createContext, useContext } from "react"

export type VerticalNavigationSize = "sm" | "md" | "lg"
export type VerticalNavigationAppearance = "plain" | "subtle" | "solid"
export type VerticalNavigationSeverity = "primary" | "secondary"

export const VerticalNavigationContext = createContext<{
  size: VerticalNavigationSize
  maxIndentDepth: number
  /** Icon rail: labels are hidden and branches open as popovers. */
  collapsed?: boolean
  dir?: "ltr" | "rtl"
  /** Last open state of branches with an `id`; content remounts when it moves between the list and the rail popover. */
  openBranches: Map<string, boolean>
} | null>(null)
export const VerticalNavigationDepthContext = createContext(0)
export const VerticalNavigationBranchContext = createContext<{
  api: Api<PropTypes>
  containsCurrent: boolean
  flyout?: { open: boolean; close: () => void }
} | null>(null)

export function useVerticalNavigationContext() {
  const context = useContext(VerticalNavigationContext)
  if (!context) {
    throw new Error(
      "VerticalNavigation parts must be used within VerticalNavigation.Root"
    )
  }
  return context
}

export function useVerticalNavigationBranchContext() {
  const context = useContext(VerticalNavigationBranchContext)
  if (!context) {
    throw new Error(
      "VerticalNavigation branch parts must be used within VerticalNavigation.Branch"
    )
  }
  return context
}
