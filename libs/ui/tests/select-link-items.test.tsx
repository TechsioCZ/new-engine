// @vitest-environment happy-dom
import { act } from "react"
import type { ReactElement } from "react"
import { createRoot } from "react-dom/client"
import type { Root } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"

import { Select } from "../src/molecules/select"
import type { SelectItem, SelectNavigateDetails } from "../src/molecules/select"

const items: SelectItem[] = [
  { label: "Docs", value: "docs", href: "#docs" },
  {
    label: "External",
    value: "external",
    href: "https://example.com",
    target: "_blank",
  },
  { label: "Archived", value: "archived", href: "/archived", disabled: true },
  { label: "Plain", value: "plain" },
]

let mounted: { root: Root; container: HTMLElement } | null = null

async function mount(element: ReactElement) {
  const container = document.createElement("div")
  document.body.append(container)
  const root = createRoot(container)
  await act(() => {
    root.render(element)
  })
  mounted = { root, container }
  return container
}

afterEach(async () => {
  if (mounted) {
    const { root, container } = mounted
    await act(() => {
      root.unmount()
    })
    container.remove()
    mounted = null
  }
  for (const node of document.querySelectorAll("[data-live-announcer]")) {
    node.remove()
  }
})

function LinkSelect({
  defaultHighlightedValue,
  navigate,
}: {
  defaultHighlightedValue?: string
  navigate?: (details: SelectNavigateDetails) => void
} = {}) {
  return (
    <Select
      defaultHighlightedValue={defaultHighlightedValue}
      defaultOpen
      items={items}
      navigate={navigate}
      onValueChange={vi.fn()}
    >
      <Select.Label>Application</Select.Label>
      <Select.Control>
        <Select.Trigger>
          <Select.ValueText placeholder="Choose" />
        </Select.Trigger>
      </Select.Control>
      <Select.Positioner portalled={false}>
        <Select.Content>
          {items.map((item) => (
            <Select.Item item={item} key={item.value} />
          ))}
        </Select.Content>
      </Select.Positioner>
    </Select>
  )
}

describe("Select link items", () => {
  it("renders options with href as native anchors and keeps disabled ones inert", async () => {
    const container = await mount(<LinkSelect />)
    const options = [
      ...container.querySelectorAll<HTMLElement>('[role="option"]'),
    ]
    expect(options).toHaveLength(items.length)

    const docs = options[0]
    expect(docs?.tagName).toBe("A")
    expect(docs?.getAttribute("href")).toBe("#docs")
    expect(docs?.getAttribute("tabindex")).toBe("-1")

    const external = options[1]
    expect(external?.tagName).toBe("A")
    expect(external?.getAttribute("target")).toBe("_blank")
    expect(external?.getAttribute("rel")).toBe("noopener noreferrer")

    const archived = options[2]
    expect(archived?.tagName).toBe("LI")
    expect(archived?.getAttribute("href")).toBeNull()
    expect(archived?.getAttribute("aria-disabled")).toBe("true")

    const plain = options[3]
    expect(plain?.tagName).toBe("LI")
  })

  it("routes primary activation through navigate and leaves modified clicks native", async () => {
    const navigate = vi.fn()
    const container = await mount(
      <Select
        defaultOpen
        items={items}
        navigate={navigate}
        onValueChange={vi.fn()}
      >
        <Select.Label>Application</Select.Label>
        <Select.Control>
          <Select.Trigger>
            <Select.ValueText placeholder="Choose" />
          </Select.Trigger>
        </Select.Control>
        <Select.Positioner portalled={false}>
          <Select.Content>
            {items.map((item) => (
              <Select.Item item={item} key={item.value} />
            ))}
          </Select.Content>
        </Select.Positioner>
      </Select>
    )
    const docs = container.querySelector<HTMLAnchorElement>('a[role="option"]')
    if (!docs) {
      throw new Error("Link option not rendered")
    }

    const modified = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      ctrlKey: true,
    })
    await act(() => {
      docs.dispatchEvent(modified)
    })
    expect(navigate).not.toHaveBeenCalled()
    expect(modified.defaultPrevented).toBe(false)

    const primary = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      button: 0,
    })
    await act(() => {
      docs.dispatchEvent(primary)
    })
    expect(primary.defaultPrevented).toBe(true)
    expect(navigate).toHaveBeenCalledWith({
      node: docs,
      href: docs.href,
      value: "docs",
    })
  })

  it("activates a highlighted link option on Enter through navigate", async () => {
    const navigate = vi.fn()
    const container = await mount(
      <LinkSelect defaultHighlightedValue="docs" navigate={navigate} />
    )
    const listbox = container.querySelector<HTMLElement>('[role="listbox"]')
    if (!listbox) {
      throw new Error("Listbox not rendered")
    }
    const enter = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    })
    await act(() => {
      listbox.dispatchEvent(enter)
    })
    expect(enter.defaultPrevented).toBe(true)
    expect(navigate).toHaveBeenCalledWith(
      expect.objectContaining({ value: "docs" })
    )
  })

  it("preserves keyboard modifiers when Enter activates a link option", async () => {
    const navigate = vi.fn()
    const container = await mount(
      <LinkSelect defaultHighlightedValue="docs" navigate={navigate} />
    )
    const listbox = container.querySelector<HTMLElement>('[role="listbox"]')
    const docs = container.querySelector<HTMLAnchorElement>(
      'a[role="option"][data-value="docs"]'
    )
    if (!listbox || !docs) {
      throw new Error("Link option not rendered")
    }
    const clickEvents: MouseEvent[] = []
    docs.addEventListener("click", (event) => {
      clickEvents.push(event as MouseEvent)
    })
    const enter = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
      ctrlKey: true,
      metaKey: true,
      shiftKey: true,
      altKey: true,
    })
    await act(() => {
      listbox.dispatchEvent(enter)
    })
    expect(enter.defaultPrevented).toBe(true)
    expect(clickEvents).toHaveLength(1)
    expect(clickEvents[0]?.ctrlKey).toBe(true)
    expect(clickEvents[0]?.metaKey).toBe(true)
    expect(clickEvents[0]?.shiftKey).toBe(true)
    expect(clickEvents[0]?.altKey).toBe(true)
    expect(clickEvents[0]?.defaultPrevented).toBe(false)
    expect(navigate).not.toHaveBeenCalled()
  })

  it("activates a highlighted link option inside a shadow root", async () => {
    const navigate = vi.fn()
    const host = document.createElement("div")
    document.body.append(host)
    const shadow = host.attachShadow({ mode: "open" })
    const container = document.createElement("div")
    shadow.append(container)
    const root = createRoot(container)
    try {
      await act(() => {
        root.render(
          <LinkSelect defaultHighlightedValue="docs" navigate={navigate} />
        )
      })
      const listbox = container.querySelector<HTMLElement>('[role="listbox"]')
      if (!listbox) {
        throw new Error("Listbox not rendered")
      }
      const enter = new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      })
      await act(() => {
        listbox.dispatchEvent(enter)
      })
      expect(enter.defaultPrevented).toBe(true)
      expect(navigate).toHaveBeenCalledWith(
        expect.objectContaining({ value: "docs" })
      )
    } finally {
      await act(() => {
        root.unmount()
      })
      host.remove()
    }
  })
})
