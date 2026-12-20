// @vitest-environment happy-dom
import { act, createRef } from "react"
import type { ReactNode, RefObject } from "react"
import { createPortal } from "react-dom"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"

import {
  OverlayContainerProvider,
  OverlayPortal,
} from "../src/internal/overlay-portal"

// Observe target selection without mutating a DOM owned by React. Browser stories
// separately cover real mounting, focus scopes, nested modals and portal cleanup.
// Targets only exist on the client: a static server render keeps the children inline
// until hydration, so these checks mount with a client root.
vi.mock("react-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-dom")>()),
  createPortal: vi.fn((children: ReactNode) => children),
}))

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const roots: ReturnType<typeof createRoot>[] = []

afterEach(() => {
  for (const root of roots.splice(0)) {
    act(() => root.unmount())
  }
})

function observePortalTarget(
  props: Omit<Parameters<typeof OverlayPortal>[0], "children"> = {},
  containers: (HTMLElement | null)[] = []
) {
  vi.mocked(createPortal).mockClear()
  let node: ReactNode = <OverlayPortal {...props}>Popup</OverlayPortal>
  for (const container of [...containers].reverse()) {
    node = (
      <OverlayContainerProvider container={container}>
        {node}
      </OverlayContainerProvider>
    )
  }
  const host = document.createElement("div")
  const root = createRoot(host)
  roots.push(root)
  act(() => root.render(node))
  return {
    document,
    markup: host.innerHTML,
    target: vi.mocked(createPortal).mock.calls[0]?.[1],
  }
}

test("explicit portal containers take precedence over the nearest modal", () => {
  const explicit = document.createElement("div")
  const modal = document.createElement("div")
  expect(
    observePortalTarget({ container: { current: explicit } }, [modal]).target
  ).toBe(explicit)
})

test("a pending nested modal inherits its parent until its own container exists", () => {
  const parent = document.createElement("div")
  const child = document.createElement("div")
  expect(observePortalTarget({}, [parent, null]).target).toBe(parent)
  expect(observePortalTarget({}, [parent, child]).target).toBe(child)
})

test("an unset explicit container falls back to the nearest modal", () => {
  const modal = document.createElement("div")
  expect(
    observePortalTarget(
      { container: createRef<HTMLElement>() as RefObject<HTMLElement> },
      [modal]
    ).target
  ).toBe(modal)
})

test("unscoped portals respect document and shadow root environments", () => {
  const fakeDocument = { nodeType: 9, body: {} } as Document
  const shadowRoot = { nodeType: 11, ownerDocument: fakeDocument } as ShadowRoot
  expect(observePortalTarget({ getRootNode: () => fakeDocument }).target).toBe(
    fakeDocument.body
  )
  expect(observePortalTarget({ getRootNode: () => shadowRoot }).target).toBe(
    shadowRoot
  )
  const fallback = observePortalTarget()
  expect(fallback.target).toBe(fallback.document.body)
})

test("disabled client portals stay inline and never resolve or create a portal", () => {
  const getRootNode = vi.fn(() => ({}) as Document)
  const result = observePortalTarget({ disabled: true, getRootNode })
  expect(result.markup).toBe("Popup")
  expect(createPortal).not.toHaveBeenCalled()
  expect(getRootNode).not.toHaveBeenCalled()
})
