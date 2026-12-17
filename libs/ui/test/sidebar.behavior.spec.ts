import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

const desktopViewport = { height: 800, width: 1280 }
const mobileViewport = { height: 800, width: 768 }
const phoneViewport = { height: 800, width: 390 }

async function openStory(page: Page, storyId: string) {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(`/iframe.html?id=${storyId}&viewMode=story`, {
    waitUntil: "domcontentloaded",
  })
  await page.locator("#storybook-root").waitFor()
  await expect(
    page.locator('[data-scope="sidebar"][data-part="root"]')
  ).toBeVisible()
}

async function waitForMode(page: Page, mode: "desktop" | "mobile") {
  const sentinel = page.locator(
    '[data-scope="sidebar"][data-part="breakpoint"]'
  )
  await expect
    .poll(() => sentinel.evaluate((node) => getComputedStyle(node).display))
    .toBe(mode === "desktop" ? "block" : "none")
}

test.describe("Sidebar responsive behavior", () => {
  test("keeps Playground Controls and panel expansion in sync", async ({
    page,
  }, testInfo) => {
    // Run this viewport-specific scenario only in its matching Playwright project.
    test.skip(
      testInfo.project.name !== "desktop",
      "Storybook Controls are covered once on desktop"
    )

    await page.setViewportSize({ height: 1000, width: 1600 })
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/?path=/story/organisms-sidebar--playground", {
      waitUntil: "domcontentloaded",
    })
    await page.getByRole("tab", { name: "Controls" }).click()

    const startControl = page.getByRole("checkbox", {
      name: "start",
      exact: true,
    })
    const preview = page.frameLocator("#storybook-preview-iframe")
    const panel = preview.getByRole("complementary", {
      name: "Primary navigation",
    })
    const trigger = preview.getByRole("button", {
      name: "Toggle start navigation",
    })

    await expect(startControl).toBeChecked()
    await expect(panel).toHaveAttribute("data-state", "expanded")
    await startControl.uncheck()
    await expect(panel).toHaveAttribute("data-state", "collapsed")

    await trigger.click()
    await expect(panel).toHaveAttribute("data-state", "expanded")
    await expect(startControl).toBeChecked()

    await trigger.click()
    await expect(panel).toHaveAttribute("data-state", "collapsed")
    await expect(startControl).not.toBeChecked()

    await startControl.check()
    await expect(panel).toHaveAttribute("data-state", "expanded")
  })

  test("preserves focus intent across repeated breakpoint changes", async ({
    page,
  }, testInfo) => {
    // Run this viewport-specific scenario only in its matching Playwright project.
    test.skip(
      testInfo.project.name !== "desktop",
      "Responsive behavior is covered once with explicit viewports"
    )

    await page.setViewportSize(desktopViewport)
    await openStory(page, "organisms-sidebar--breakpoint-focus-transfer")
    await waitForMode(page, "desktop")

    const primaryTrigger = page.getByRole("button", {
      name: "Toggle focus navigation primary",
    })
    const secondaryTrigger = page.getByRole("button", {
      name: "Toggle focus navigation secondary",
    })
    const panelControl = page.getByTestId("panel-focus-control")

    await panelControl.focus()
    await expect(panelControl).toBeFocused()

    await page.setViewportSize(mobileViewport)
    await waitForMode(page, "mobile")
    await expect(primaryTrigger).toBeFocused()

    await secondaryTrigger.click()
    await expect(
      page.getByRole("dialog", { name: "Focus test navigation" })
    ).toBeVisible()
    await panelControl.focus()

    await page.setViewportSize(desktopViewport)
    await waitForMode(page, "desktop")
    await expect(secondaryTrigger).toBeFocused()

    await page.setViewportSize(mobileViewport)
    await waitForMode(page, "mobile")
    await secondaryTrigger.click()
    await page.getByTestId("arm-replacement-autofocus").click()
    await panelControl.focus()

    await page.setViewportSize(desktopViewport)
    await waitForMode(page, "desktop")
    await expect(page.getByTestId("replacement-autofocus")).toBeFocused()

    await page.setViewportSize(mobileViewport)
    await waitForMode(page, "mobile")
    await expect(secondaryTrigger).toBeFocused()
  })

  test("falls back from a fixed panel to its mobile trigger", async ({
    page,
  }, testInfo) => {
    // Run this viewport-specific scenario only in its matching Playwright project.
    test.skip(
      testInfo.project.name !== "desktop",
      "Responsive behavior is covered once with explicit viewports"
    )

    await page.setViewportSize(mobileViewport)
    await openStory(page, "organisms-sidebar--left-and-right-sidebar-15")
    await waitForMode(page, "mobile")

    const endTrigger = page.getByRole("button", {
      name: "Toggle end navigation",
    })
    const endPanel = page.getByRole("complementary", {
      name: "Context navigation",
    })

    await endTrigger.focus()
    await page.setViewportSize(desktopViewport)
    await waitForMode(page, "desktop")
    await expect(endPanel).toBeFocused()
    await expect(endTrigger).toHaveCount(0)

    await page.setViewportSize(mobileViewport)
    await waitForMode(page, "mobile")
    await expect(endTrigger).toBeFocused()

    await endTrigger.click()
    await endPanel.getByRole("link", { name: "Orders" }).focus()

    await page.setViewportSize(desktopViewport)
    await waitForMode(page, "desktop")
    await expect(endPanel).toBeFocused()
    await expect(endTrigger).toHaveCount(0)

    await page.setViewportSize(mobileViewport)
    await waitForMode(page, "mobile")
    await expect(endTrigger).toBeFocused()
  })

  test("treats controlled null as closed despite a non-null default", async ({
    page,
  }, testInfo) => {
    // Run this viewport-specific scenario only in its matching Playwright project.
    test.skip(
      testInfo.project.name !== "desktop",
      "Responsive behavior is covered once with an explicit mobile viewport"
    )

    await page.setViewportSize(mobileViewport)
    await openStory(page, "organisms-sidebar--controlled-offcanvas")
    await waitForMode(page, "mobile")

    const trigger = page.getByRole("button", {
      name: "Toggle start navigation",
    })
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(
      page.getByRole("dialog", { name: "Primary navigation" })
    ).toHaveCount(0)

    await trigger.click()
    const dialog = page.getByRole("dialog", {
      name: "Primary navigation",
    })
    await expect(dialog).toBeVisible()
    await page.getByRole("button", { name: "Close primary navigation" }).click()
    await expect(dialog).toHaveCount(0)
  })

  test("updates controlled desktop state", async ({ page }, testInfo) => {
    // Run this viewport-specific scenario only in its matching Playwright project.
    test.skip(
      testInfo.project.name !== "desktop",
      "Desktop state is covered once"
    )

    await page.setViewportSize(desktopViewport)
    await openStory(page, "organisms-sidebar--controlled-offcanvas")
    await waitForMode(page, "desktop")

    const trigger = page.getByRole("button", {
      name: "Toggle start navigation",
    })
    const panel = page.locator(
      '[data-scope="sidebar"][data-part="panel"][data-side="start"]'
    )
    const state = page.getByTestId("controlled-state")

    await expect(state).toHaveText("Desktop: none; mobile: none")
    await expect(panel).toHaveAttribute("aria-hidden", "true")
    await trigger.click()
    await expect(state).toHaveText("Desktop: start; mobile: none")
    await expect(panel).not.toHaveAttribute("aria-hidden")
    await expect(panel).toHaveAttribute("data-state", "expanded")
  })

  test("toggles the icon-collapse panel", async ({ page }, testInfo) => {
    // Run this viewport-specific scenario only in its matching Playwright project.
    test.skip(
      testInfo.project.name !== "desktop",
      "Desktop collapse behavior is covered once"
    )

    await page.setViewportSize(desktopViewport)
    await openStory(page, "organisms-sidebar--icon-collapse-sidebar-07")
    await waitForMode(page, "desktop")

    const trigger = page.getByRole("button", {
      name: "Toggle start navigation",
    })
    const panel = page.getByRole("complementary", {
      name: "Primary navigation",
    })

    await expect(panel).toHaveAttribute("data-state", "collapsed")
    await trigger.click()
    await expect(panel).toHaveAttribute("data-state", "expanded")
    await trigger.click()
    await expect(panel).toHaveAttribute("data-state", "collapsed")
  })

  test("restores the detail pane when a rail item is selected", async ({
    page,
  }, testInfo) => {
    // Run this viewport-specific scenario only in its matching Playwright project.
    test.skip(
      testInfo.project.name !== "desktop",
      "Desktop two-pane behavior is covered once"
    )

    await page.setViewportSize(desktopViewport)
    await openStory(page, "organisms-sidebar--two-pane-sidebar-09")
    await waitForMode(page, "desktop")

    const trigger = page.getByRole("button", {
      name: "Toggle start navigation",
    })
    const detailPane = page.getByTestId("detail-pane")

    await expect(detailPane).not.toHaveAttribute("hidden")
    await trigger.click()
    await expect(detailPane).toHaveAttribute("hidden")

    await page.getByRole("link", { name: "Projects" }).click()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(detailPane).not.toHaveAttribute("hidden")
    await expect(
      detailPane.getByText("Projects", { exact: true })
    ).toBeVisible()
  })

  test("toggles a right sidebar independently", async ({ page }, testInfo) => {
    // Run this viewport-specific scenario only in its matching Playwright project.
    test.skip(
      testInfo.project.name !== "desktop",
      "Desktop end-panel behavior is covered once"
    )

    await page.setViewportSize(desktopViewport)
    await openStory(page, "organisms-sidebar--right-sidebar-14")
    await waitForMode(page, "desktop")

    const trigger = page.getByRole("button", {
      name: "Toggle end navigation",
    })
    const panel = page.getByRole("complementary", {
      name: "Order navigation",
    })

    await expect(panel).toHaveAttribute("data-side", "end")
    await trigger.click()
    await expect(panel).toHaveAttribute("data-state", "collapsed")
    await trigger.click()
    await expect(panel).toHaveAttribute("data-state", "expanded")
  })

  test("keeps a fixed end panel expanded", async ({ page }, testInfo) => {
    // Run this viewport-specific scenario only in its matching Playwright project.
    test.skip(
      testInfo.project.name !== "desktop",
      "Desktop fixed-panel behavior is covered once"
    )

    await page.setViewportSize(desktopViewport)
    await openStory(page, "organisms-sidebar--left-and-right-sidebar-15")
    await waitForMode(page, "desktop")

    const startTrigger = page.getByRole("button", {
      name: "Toggle start navigation",
    })
    const startPanel = page.getByRole("complementary", {
      name: "Primary navigation",
    })
    const endPanel = page.getByRole("complementary", {
      name: "Context navigation",
    })

    await expect(
      page.getByRole("button", { name: "Toggle end navigation" })
    ).toHaveCount(0)
    await startTrigger.click()
    await expect(startPanel).toHaveAttribute("data-state", "collapsed")
    await expect(endPanel).toHaveAttribute("data-state", "expanded")
  })

  test("maps logical RTL edges on desktop and mobile", async ({
    page,
  }, testInfo) => {
    // Run this viewport-specific scenario only in its matching Playwright project.
    test.skip(
      testInfo.project.name !== "desktop",
      "Logical edge behavior is covered once with explicit viewports"
    )

    await page.setViewportSize(desktopViewport)
    await openStory(page, "organisms-sidebar--logical-edges-rtl")
    await waitForMode(page, "desktop")

    const root = page.locator('[data-scope="sidebar"][data-part="root"]')
    const startPanel = page.getByRole("complementary", {
      name: "Primary navigation",
    })
    const endPanel = page.getByRole("complementary", {
      name: "Context navigation",
    })
    await expect
      .poll(async () => {
        const [rootBox, startBox, endBox] = await Promise.all([
          root.boundingBox(),
          startPanel.boundingBox(),
          endPanel.boundingBox(),
        ])
        return {
          endLeft: endBox?.x,
          rootLeft: rootBox?.x,
          // The stable scrollbar gutter reduces the root's content area even
          // when clientWidth includes the reserved, currently empty track.
          rootRightOffset:
            (rootBox?.x ?? 0) +
            (rootBox?.width ?? 0) -
            (await page.evaluate(
              () => document.documentElement.getBoundingClientRect().right
            )),
          startRightOffset:
            (startBox?.x ?? 0) +
            (startBox?.width ?? 0) -
            ((rootBox?.x ?? 0) + (rootBox?.width ?? 0)),
        }
      })
      .toMatchObject({
        endLeft: 0,
        rootLeft: 0,
        rootRightOffset: 0,
        startRightOffset: 0,
      })

    await page.setViewportSize(mobileViewport)
    await waitForMode(page, "mobile")
    const startTrigger = page.getByRole("button", {
      name: "Toggle start navigation",
    })
    await startTrigger.click()

    const drawer = page
      .getByRole("complementary", { name: "Primary navigation" })
      .locator('xpath=ancestor::*[@data-scope="drawer"][@data-part="content"]')
    await expect(drawer).toHaveAttribute("data-swipe-direction", "right")
    await expect(drawer).toHaveAttribute("dir", "rtl")
  })

  test("keeps the site header outside the sidebar row", async ({
    page,
  }, testInfo) => {
    // Run this viewport-specific scenario only in its matching Playwright project.
    test.skip(
      testInfo.project.name !== "desktop",
      "Sticky header layout is covered once"
    )

    await page.setViewportSize(desktopViewport)
    await openStory(page, "organisms-sidebar--sticky-site-header-sidebar-16")

    const root = page.locator('[data-scope="sidebar"][data-part="root"]')
    const header = page.getByTestId("site-header")
    const applicationRow = page.getByTestId("application-row")

    await expect(header).toHaveCSS("position", "sticky")
    await expect
      .poll(async () =>
        Promise.all([
          header.evaluate((node) => node.parentElement?.dataset.part),
          applicationRow.evaluate((node) => node.parentElement?.dataset.part),
        ])
      )
      .toEqual(["root", "root"])

    const [rootBox, headerBox] = await Promise.all([
      root.boundingBox(),
      header.boundingBox(),
    ])
    expect(rootBox).not.toBeNull()
    expect(headerBox).not.toBeNull()
    expect(Math.abs((headerBox?.x ?? 0) - (rootBox?.x ?? 0))).toBeLessThan(1)
    expect(
      Math.abs(
        (headerBox?.x ?? 0) +
          (headerBox?.width ?? 0) -
          ((rootBox?.x ?? 0) + (rootBox?.width ?? 0))
      )
    ).toBeLessThan(1)
  })
})

async function openAppStory(
  page: Page,
  name: string,
  viewport = desktopViewport,
  args = ""
) {
  await page.setViewportSize(viewport)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(
    `/iframe.html?id=app-navigation-application-shell--${name}&viewMode=story&embed=true&args=${args}`
  )
  await expect(
    page.locator('[data-scope="sidebar"][data-part="root"]')
  ).toBeVisible()
}

const appSwitch = (page: Page) =>
  page.getByRole("combobox", { name: /Application/ })

test.describe("Sidebar app switch", () => {
  test("switches the content below the app switch", async ({ page }) => {
    await openAppStory(page, "playground")
    await expect(
      page.getByRole("navigation", { name: "Sales and CRM" })
    ).toBeVisible()

    await appSwitch(page).click()
    await page.getByRole("option", { name: "Finance" }).click()
    await expect(
      page.getByRole("navigation", { name: "Finance" })
    ).toBeVisible()
    await expect(
      page.getByRole("navigation", { name: "Sales and CRM" })
    ).toHaveCount(0)

    await appSwitch(page).click()
    await page.getByRole("option", { name: "Code review" }).click()
    await expect(
      page.getByRole("region", { name: "Changed files" })
    ).toBeVisible()
  })

  test("lets each app fill the menu with its own content", async ({ page }) => {
    await openAppStory(page, "playground")
    const choose = async (name: string) => {
      await appSwitch(page).click()
      await page.getByRole("option", { name }).click()
    }
    const heading = page.getByRole("heading", { level: 1 })

    await choose("Code review")
    await page.getByRole("link", { name: /vat-rates\.ts/ }).click()
    await expect(heading).toHaveText("vat-rates.ts")

    await choose("Messages")
    await page
      .getByRole("searchbox", { name: "Find a conversation" })
      .fill("petra")
    await expect(page.getByRole("link", { name: /Warehouse/ })).toHaveCount(0)
    await page.getByRole("link", { name: /Petra Novak/ }).click()
    await expect(heading).toHaveText("Petra Novak")

    await choose("Documents")
    await page.getByRole("treeitem", { name: "Supplier terms.pdf" }).click()
    await expect(heading).toHaveText("Supplier terms.pdf")

    await choose("Invoice report")
    await page.getByRole("button", { name: "Clear filters" }).click()
    await expect(page.getByRole("checkbox", { name: "Sent" })).not.toBeChecked()

    await choose("Finance")
    await expect(page.getByRole("combobox", { name: /Period/ })).toBeVisible()
    await expect(page.getByRole("link", { name: "Payments" })).toBeVisible()
  })

  test("keeps the switch usable when the content of an app fails", async ({
    page,
  }) => {
    await openAppStory(page, "failed-content")
    await expect(appSwitch(page)).toBeEnabled()
    await page.getByRole("button", { name: "Try again" }).click()
    await expect(page.getByRole("link", { name: /Petra Novak/ })).toBeVisible()
  })

  test("reaches the footer of the switch by keyboard and closes from it", async ({
    page,
  }) => {
    await openAppStory(page, "playground")
    const footerLink = page.getByRole("link", { name: "Manage applications" })

    await appSwitch(page).focus()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("listbox")).toBeFocused()
    await expect(page.getByRole("listbox").getByRole("link")).toHaveCount(0)

    await page.keyboard.press("Tab")
    await expect(footerLink).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(footerLink).toBeHidden()

    await appSwitch(page).click()
    await expect(page.getByRole("listbox")).toBeFocused()
    await page.keyboard.press("Tab")
    await page.keyboard.press("Escape")
    await expect(footerLink).toBeHidden()
    await expect(appSwitch(page)).toBeFocused()

    // Back in the list after visiting the footer, closing still returns to the switch.
    await page.keyboard.press("Enter")
    await expect(page.getByRole("listbox")).toBeFocused()
    await page.keyboard.press("Tab")
    await page.keyboard.press("Shift+Tab")
    await expect(page.getByRole("listbox")).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(footerLink).toBeHidden()
    await expect(appSwitch(page)).toBeFocused()

    // An outside click keeps the focus the user gave it.
    await page.keyboard.press("Enter")
    await expect(page.getByRole("listbox")).toBeFocused()
    await page.keyboard.press("Tab")
    const toggle = page.getByRole("button", { name: "Toggle navigation" })
    await toggle.click()
    await expect(footerLink).toBeHidden()
    await expect(toggle).toBeFocused()
  })

  test("hides the value of a collapsed switch without a caption", async ({
    page,
  }) => {
    await page.goto(
      "/iframe.html?id=app-navigation-app-switch--trigger-appearances&viewMode=story"
    )
    const card = page.getByRole("combobox", { name: /^Collapsed card/ })
    await expect(card).toBeVisible()
    // Screen-reader-only text keeps a 1px box.
    expect(
      (await card.locator('[data-part="value-text"]').boundingBox())?.width
    ).toBeLessThanOrEqual(1)
  })

  test("opens sublinks in a popover on the icon rail", async ({ page }) => {
    await openAppStory(page, "icon-rail")
    const trigger = page.getByRole("button", { name: "Deals" })
    const popover = page.getByRole("dialog", { name: "Deals" })

    await expect(page.getByRole("link", { name: "Customers" })).toBeVisible()
    await expect(page.getByRole("link", { name: "Quotes" })).toBeHidden()

    await trigger.focus()
    await page.keyboard.press("Enter")
    await expect(popover).toBeVisible()
    await expect(
      popover.getByRole("heading", { name: "Archive" })
    ).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(popover).toBeHidden()
    await expect(trigger).toBeFocused()

    await trigger.click()
    await popover.getByRole("link", { name: /Quotes/ }).click()
    await expect(popover).toBeHidden()
    await expect(
      page.getByRole("heading", { level: 1, name: "Quotes" })
    ).toBeVisible()
    await expect(trigger).toHaveAttribute("data-current-path", "true")
  })

  test("keeps an open branch open across collapsing the panel", async ({
    page,
  }) => {
    await openAppStory(page, "playground")
    const toggle = page.getByRole("button", { name: "Toggle navigation" })
    const branch = page.getByRole("button", { name: "Catalog" })

    await branch.click()
    await expect(branch).toHaveAttribute("aria-expanded", "true")
    await toggle.click()
    await expect(page.getByRole("link", { name: "Products" })).toBeHidden()
    await toggle.click()
    await expect(page.getByRole("link", { name: "Products" })).toBeVisible()
  })

  test("names every control of the icon rail in a tooltip", async ({
    page,
  }) => {
    await openAppStory(page, "icon-rail")
    const panel = page.getByRole("complementary", {
      name: "Application navigation",
    })
    const controls = panel.locator("a, button:not([data-part=rail])")
    // App switch, four recent apps, four menu items and two shared links.
    await expect(controls).toHaveCount(11)

    for (const control of await controls.all()) {
      await control.hover()
      await expect(page.getByRole("tooltip")).toHaveCount(1)
      await expect(page.getByRole("tooltip")).not.toBeEmpty()
      await page.mouse.move(900, 600)
      await expect(page.getByRole("tooltip")).toHaveCount(0)
    }
  })

  test("resizes by dragging the edge and remembers the width per user", async ({
    page,
  }) => {
    const panel = page.getByRole("complementary", {
      name: "Application navigation",
    })
    const rail = page.getByRole("button", {
      name: "Resize or collapse navigation",
    })
    const width = async () => (await panel.boundingBox())?.width
    const dragTo = async (x: number) => {
      const box = await rail.boundingBox()
      await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, 500)
      await page.mouse.down()
      await page.mouse.move(x, 500, { steps: 8 })
      await page.mouse.up()
    }

    await openAppStory(page, "playground", desktopViewport, "user:anna")
    await expect.poll(width).toBe(272)
    await dragTo(700)
    await expect.poll(width).toBe(320)

    await openAppStory(page, "playground", desktopViewport, "user:petr")
    await expect.poll(width).toBe(272)
    await openAppStory(page, "playground", desktopViewport, "user:anna")
    await expect.poll(width).toBe(320)

    await dragTo(40)
    await expect(panel).toHaveAttribute("data-state", "collapsed")
    // Collapsing by drag keeps the width chosen before.
    await rail.click()
    await expect.poll(width).toBe(320)
    await dragTo(40)
    await expect(panel).toHaveAttribute("data-state", "collapsed")
    await dragTo(300)
    await expect(panel).toHaveAttribute("data-state", "expanded")

    // A click without dragging still toggles, and arrow keys resize.
    await rail.click()
    await expect(panel).toHaveAttribute("data-state", "collapsed")
    await rail.press("ArrowRight")
    await expect(panel).toHaveAttribute("data-state", "expanded")
    const before = (await width()) ?? 0
    await rail.press("ArrowLeft")
    await expect.poll(width).toBeLessThan(before)
  })

  test("finishes an interrupted resize and follows a held arrow key", async ({
    page,
  }) => {
    await openAppStory(page, "playground", desktopViewport, "user:anna")
    const panel = page.getByRole("complementary", {
      name: "Application navigation",
    })
    const rail = page.getByRole("button", {
      name: "Resize or collapse navigation",
    })
    const width = async () => (await panel.boundingBox())?.width
    const startDrag = async () => {
      const box = await rail.boundingBox()
      await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, 500)
      await page.mouse.down()
      await page.mouse.move(300, 500, { steps: 4 })
      await expect(panel).toHaveAttribute("data-resizing", "true")
    }

    // The rail unmounts mid-drag when the layout turns mobile.
    await startDrag()
    await page.setViewportSize(phoneViewport)
    await expect(rail).toHaveCount(0)
    await page.setViewportSize(desktopViewport)
    await expect(panel).toBeVisible()
    await expect(panel).not.toHaveAttribute("data-resizing")
    await page.mouse.up()
    const kept = (await width()) ?? 0
    expect(kept).toBeGreaterThan(290)
    await openAppStory(page, "playground", desktopViewport, "user:anna")
    await expect.poll(width).toBe(kept)

    // Each press counts, also while the panel still animates from the last one.
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await rail.focus()
    for (const _ of [1, 2, 3]) {
      await page.keyboard.press("ArrowLeft")
    }
    await expect.poll(width).toBe(kept - 48)
  })

  test("lines up the icons of the collapsed rail", async ({ page }) => {
    for (const story of ["icon-collapse-sidebar-07", "two-pane-sidebar-09"]) {
      await page.setViewportSize(desktopViewport)
      await openStory(page, `organisms-sidebar--${story}`)
      const centre = async (name: string) => {
        const box = await page
          .getByRole("link", { name })
          .locator('[class*="icon-["]')
          .first()
          .boundingBox()
        return (box?.x ?? 0) + (box?.width ?? 0) / 2
      }
      const item = story.startsWith("icon") ? "Orders" : "Projects"
      const header = await centre("Commerce workspace")
      expect(Math.abs((await centre(item)) - header)).toBeLessThan(1)
    }
  })

  test("keeps an interrupted drag with the user who started it", async ({
    page,
  }) => {
    await openAppStory(page, "playground", desktopViewport, "user:anna")
    const panel = page.getByRole("complementary", {
      name: "Application navigation",
    })
    const width = async () => (await panel.boundingBox())?.width ?? 0
    const switchUser = (user: string) =>
      page.evaluate((name) => {
        const { __STORYBOOK_ADDONS_CHANNEL__: channel } =
          window as unknown as Window & {
            __STORYBOOK_ADDONS_CHANNEL__: {
              emit: (event: string, value: unknown) => void
            }
          }
        channel.emit("updateStoryArgs", {
          storyId: "app-navigation-application-shell--playground",
          updatedArgs: { user: name },
        })
      }, user)
    const box = await page
      .getByRole("button", { name: "Resize or collapse navigation" })
      .boundingBox()
    await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, 500)
    await page.mouse.down()
    await page.mouse.move(290, 500, { steps: 4 })
    await expect(panel).toHaveAttribute("data-resizing", "true")
    const reached = await width()
    expect(reached).toBeGreaterThan(272)

    await switchUser("petr")
    await expect.poll(width).toBe(272)
    await expect(panel).not.toHaveAttribute("data-resizing")

    // Back with the first user and the button still held, the old drag must not resume.
    await switchUser("anna")
    await expect.poll(width).toBe(reached)
    await page.mouse.move(250, 500, { steps: 4 })
    await page.mouse.up()
    await expect(panel).not.toHaveAttribute("data-resizing")
    expect(await width()).toBe(reached)
    expect(
      await page.evaluate(() => [
        localStorage.getItem("storybook-app-shell-width:petr"),
        localStorage.getItem("storybook-app-shell-width:anna"),
      ])
    ).toEqual([null, JSON.stringify({ start: reached })])
  })

  test("resizes one panel at a time", async ({ page }) => {
    await page.setViewportSize(desktopViewport)
    await openStory(page, "organisms-sidebar--resizable-panels")
    const start = page.getByRole("complementary", {
      name: "Primary navigation",
    })
    const end = page.getByRole("complementary", { name: "Context navigation" })
    const startRail = page.getByRole("button", {
      name: "Toggle primary navigation",
    })
    const endRail = page.getByRole("button", {
      name: "Toggle context navigation",
    })
    const box = await startRail.boundingBox()
    await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, 500)
    await page.mouse.down()
    await page.mouse.move(290, 500, { steps: 4 })
    await expect(start).toHaveAttribute("data-resizing", "true")

    // A second finger, on the other rail or on this one, neither takes over nor ends the drag.
    for (const rail of [endRail, startRail]) {
      for (const [type, clientX] of [
        ["pointerdown", 900],
        ["pointermove", 840],
        ["pointerup", 840],
      ] as const) {
        await rail.dispatchEvent(type, {
          bubbles: true,
          button: 0,
          clientX,
          pointerId: 99,
          pointerType: "touch",
        })
      }
      await expect(start).toHaveAttribute("data-resizing", "true")
      await expect(end).not.toHaveAttribute("data-resizing")
    }
    expect((await end.boundingBox())?.width).toBe(272)

    await page.mouse.move(310, 500, { steps: 4 })
    await page.mouse.up()
    await expect(start).not.toHaveAttribute("data-resizing")
    expect((await start.boundingBox())?.width).toBeGreaterThan(300)
  })

  test("opens the switch on small screens for an app without a menu", async ({
    page,
  }) => {
    await openAppStory(page, "without-menu", phoneViewport)
    await page.getByRole("button", { name: "Toggle navigation" }).click()
    await expect(appSwitch(page)).toBeVisible()
  })

  test("fits narrow screens with the switch open", async ({ page }) => {
    for (const width of [320, 390, 768]) {
      await openAppStory(page, "playground", { height: 800, width })
      await page.getByRole("button", { name: "Toggle navigation" }).click()
      await appSwitch(page).click()
      const listbox = page.getByRole("listbox")
      await expect(listbox).toBeFocused()
      const box = await listbox.boundingBox()
      expect(box?.x).toBeGreaterThanOrEqual(0)
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width)
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      )
      expect(overflow).toBeLessThanOrEqual(0)

      await page.getByRole("option", { name: "Finance" }).click()
      await page.getByRole("link", { name: "Payments" }).click()
      await expect(page.getByRole("dialog")).toBeHidden()
      await expect(
        page.getByRole("heading", { level: 1, name: "Payments" })
      ).toBeVisible()
    }
  })

  test("returns to a recent app and works without the recent slot", async ({
    page,
  }) => {
    await openAppStory(page, "playground")
    const recent = page.getByRole("navigation", { name: "Recent applications" })
    await recent.getByRole("button", { name: "Finance" }).click()
    await expect(appSwitch(page)).toContainText("Finance")
    await expect(
      recent.getByRole("button", { name: "Sales and CRM" })
    ).toBeVisible()
    await expect(recent.getByRole("button", { name: "Finance" })).toHaveCount(0)

    await openAppStory(
      page,
      "playground",
      desktopViewport,
      "showRecent:!false;menuContent:review"
    )
    await expect(recent).toHaveCount(0)
    await expect(appSwitch(page)).toContainText("Sales and CRM")
    await expect(
      page.getByRole("region", { name: "Changed files" })
    ).toBeVisible()
  })

  test("switches the company from the trail", async ({ page }) => {
    await openAppStory(page, "playground")
    const trigger = page.getByRole("button", { name: /Tenant and company/ })
    await trigger.click()
    await page.getByRole("option", { name: "Northstar Logistics" }).click()
    await expect(trigger).toContainText("Northstar Logistics")
  })

  test("shortens breadcrumb labels with an ellipsis", async ({ page }) => {
    await page.setViewportSize(phoneViewport)
    await page.goto(
      "/iframe.html?id=app-navigation-breadcrumb--playground&viewMode=story&args=size:lg"
    )
    const label = page.getByText("Customers", { exact: true })
    await expect(label).toBeVisible()
    const shortened = await label.evaluate((element) => ({
      // An ellipsis needs a block that overflows; a flex row only clips.
      clipped: element.scrollWidth > element.clientWidth,
      display: getComputedStyle(element).display,
      overflow: getComputedStyle(element).textOverflow,
    }))
    expect(shortened).toEqual({
      clipped: true,
      display: "block",
      overflow: "ellipsis",
    })
  })

  test("keeps breadcrumb options at the text size of the trail", async ({
    page,
  }) => {
    await page.setViewportSize(desktopViewport)
    for (const size of ["sm", "md", "lg"]) {
      await page.goto(
        `/iframe.html?id=app-navigation-breadcrumb--independent-levels&viewMode=story&embed=true&args=size:${size}`
      )
      const organization = page.getByRole("combobox", { name: /Organization/ })
      await organization.click()
      const fontSize = await organization.evaluate(
        (element) => getComputedStyle(element).fontSize
      )
      await expect(
        page
          .getByRole("option", { name: /Harbor Holding/ })
          .locator('[data-part="item-text"]')
      ).toHaveCSS("font-size", fontSize)
    }
  })

  test("keeps collapsed breadcrumb levels reachable on small screens", async ({
    page,
  }) => {
    await page.setViewportSize(phoneViewport)
    await page.goto(
      "/iframe.html?id=app-navigation-breadcrumb--collapsed-levels&viewMode=story"
    )
    const overflow = page.getByRole("button", { name: "Show hidden levels" })
    const company = page.getByRole("combobox", { name: /Company/ })
    await expect(overflow).toBeVisible()
    await expect(company).toBeHidden()

    await overflow.click()
    await company.click()
    await page.getByRole("option", { name: /Northstar Logistics/ }).click()
    // The nested listbox must not dismiss the popover it lives in.
    await expect(company).toContainText("Northstar Logistics")

    await page.getByRole("link", { name: "Sales and CRM" }).click()
    await expect(company).toBeHidden()
  })

  test("keeps the company switch visible on small screens", async ({
    page,
  }) => {
    await openAppStory(page, "playground", phoneViewport)
    const trigger = page.getByRole("button", { name: /Tenant and company/ })
    await trigger.click()
    await page.getByRole("option", { name: "Northstar Logistics" }).click()
    await expect(trigger).toHaveAccessibleName(/Northstar Logistics/)
  })

  test("closes the drawer after choosing a page on small screens", async ({
    page,
  }) => {
    await openAppStory(page, "playground", phoneViewport)
    await page.getByRole("button", { name: "Toggle navigation" }).click()
    await page.getByRole("link", { name: /Customers/ }).click()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(
      page.getByRole("heading", { level: 1, name: "Customers" })
    ).toBeVisible()
  })

  test("keeps the disclosure of a split row at its end", async ({ page }) => {
    await page.setViewportSize(desktopViewport)
    await page.goto(
      "/iframe.html?id=app-navigation-menu--playground&viewMode=story&embed=true"
    )
    const row = page
      .locator('[data-part="row"]')
      .filter({ has: page.getByRole("link", { name: "Customers" }) })
    const toggle = page.getByRole("button", { name: "More in Customers" })
    await expect(toggle).toBeVisible()
    const rowBox = await row.boundingBox()
    const toggleBox = await toggle.boundingBox()
    expect((toggleBox?.x ?? 0) + (toggleBox?.width ?? 0)).toBeCloseTo(
      (rowBox?.x ?? 0) + (rowBox?.width ?? 0),
      0
    )
  })
})

const openSwitcher = async (page: Page, args = "") => {
  await page.goto(
    `/iframe.html?id=app-navigation-breadcrumb--playground&viewMode=story&args=${args}`
  )
  const trigger = page.getByRole("button", { name: /Tenant and company/ })
  await expect(trigger).toBeVisible()
  return {
    option: (name: string) => page.getByRole("option", { name }),
    panel: page.getByRole("dialog", { name: "Tenant and company" }),
    search: page.getByRole("combobox", { name: /Companies in/ }),
    tenant: (name: string) => page.getByRole("button", { exact: true, name }),
    trigger,
  }
}

test.describe("Breadcrumb switcher", () => {
  test("names both levels and opens on the search with the current choices", async ({
    page,
  }) => {
    const { option, panel, search, tenant, trigger } = await openSwitcher(page)
    await expect(trigger).toHaveAccessibleName(
      /Tenant and company:.*Northstar Group.*Northstar Commerce s\.r\.o\./
    )
    await trigger.click()
    await expect(panel).toBeVisible()
    await expect(search).toBeFocused()
    await expect(tenant("Northstar Group")).toHaveAttribute(
      "aria-current",
      "true"
    )
    await expect(option("Northstar Commerce")).toHaveAttribute(
      "aria-selected",
      "true"
    )
    await expect(page.getByRole("option", { selected: true })).toHaveCount(1)
  })

  test("picks a company with the mouse and returns focus", async ({ page }) => {
    const { option, panel, trigger } = await openSwitcher(page)
    await trigger.click()
    await option("Northstar Logistics").click()
    await expect(panel).toBeHidden()
    await expect(trigger).toContainText("Northstar Logistics s.r.o.")
    await expect(trigger).toBeFocused()
  })

  test("searches and picks with the keyboard", async ({ page }) => {
    const { option, panel, search, trigger } = await openSwitcher(page)
    await trigger.press("Enter")
    await expect(search).toBeFocused()
    // Arrow keys continue from the current company.
    await page.keyboard.press("ArrowDown")
    await expect(option("Northstar Distribution")).toHaveAttribute(
      "data-highlighted"
    )

    await search.fill("gmbh")
    await expect(page.getByRole("option")).toHaveCount(2)
    await search.fill("27604977")
    await expect(page.getByRole("option")).toHaveCount(1)
    await search.fill("xyz")
    await expect(page.getByText("No company matches “xyz”.")).toBeVisible()
    await search.fill("austria")
    await page.keyboard.press("Enter")
    await expect(panel).toBeHidden()
    await expect(trigger).toContainText("Northstar Austria GmbH")
    await expect(trigger).toBeFocused()

    await trigger.press("Enter")
    await expect(search).toHaveValue("")
  })

  test("switches the tenant and starts without a company", async ({ page }) => {
    const { option, panel, search, tenant, trigger } = await openSwitcher(page)
    await trigger.click()
    await expect(search).toBeFocused()
    await page.keyboard.press("Shift+Tab")
    await expect(tenant("Northstar Group")).toBeFocused()
    await page.keyboard.press("ArrowUp")
    await expect(tenant("Sandbox (training)")).toBeFocused()
    await page.keyboard.press("Home")
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("Enter")
    await expect(panel).toBeHidden()
    await expect(trigger).toContainText("Northstar Labs")
    await expect(trigger).toContainText("No company selected")

    await trigger.click()
    await expect(option("No company selected")).toHaveAttribute(
      "aria-selected",
      "true"
    )
    await expect(page.getByText("Companies in Northstar Labs")).toBeVisible()
  })

  test("works without a company", async ({ page }) => {
    const { option, panel, trigger } = await openSwitcher(page)
    await trigger.click()
    await option("No company selected").click()
    await expect(panel).toBeHidden()
    await expect(trigger).toContainText("No company selected")
  })

  test("closes on Escape, outside click and the current choice", async ({
    page,
  }) => {
    const { option, panel, search, trigger } = await openSwitcher(page)
    await trigger.click()
    await search.fill("gmbh")
    await page.keyboard.press("Escape")
    await expect(panel).toBeHidden()
    await expect(trigger).toBeFocused()

    await trigger.click()
    await expect(panel).toBeVisible()
    await page.mouse.click(900, 600)
    await expect(panel).toBeHidden()

    await trigger.click()
    await option("Northstar Commerce").click()
    await expect(panel).toBeHidden()
    await expect(trigger).toContainText("Northstar Commerce s.r.o.")
  })

  test("locks every option while a switch is running", async ({ page }) => {
    const { option, panel, tenant, trigger } = await openSwitcher(
      page,
      "state:pending"
    )
    await expect(
      page
        .locator("[aria-live=polite]")
        .filter({ hasText: "Switching company…" })
    ).toHaveCount(1)
    await trigger.click()
    await expect(tenant("Northstar Labs")).toBeDisabled()
    await expect(option("Northstar Logistics")).toHaveAttribute(
      "aria-disabled",
      "true"
    )
    await option("Northstar Logistics").click({ force: true })
    await expect(panel).toBeVisible()
    await expect(trigger).toContainText("Northstar Commerce s.r.o.")
  })

  test("reports a failed switch and lets the user retry", async ({ page }) => {
    const { option, panel, trigger } = await openSwitcher(page, "state:error")
    const message = "The company could not be switched. Try again."
    await expect(
      page.locator("[aria-live=polite]").filter({ hasText: message })
    ).toHaveCount(1)
    await trigger.click()
    await expect(panel.getByText(message)).toBeVisible()
    await option("Northstar Logistics").click()
    await expect(trigger).toContainText("Northstar Logistics")
  })

  test("keeps tenants usable when companies are unavailable", async ({
    page,
  }) => {
    const { panel, search, tenant, trigger } = await openSwitcher(
      page,
      "state:unavailable"
    )
    await trigger.click()
    await expect(
      panel.getByText("Companies could not be loaded.")
    ).toBeVisible()
    await expect(search).toHaveCount(0)
    await expect(page.getByRole("option")).toHaveCount(0)
    await expect(tenant("Northstar Group")).toBeFocused()
    await tenant("Northstar Labs").click()
    await expect(trigger).toContainText("Northstar Labs")
  })

  test("collapses to the chip with a tooltip", async ({ page }) => {
    const { panel, trigger } = await openSwitcher(page, "collapsed:!true")
    const box = await trigger.boundingBox()
    expect(box?.width).toBe(box?.height)
    await expect(trigger).toHaveAccessibleName(/Northstar Commerce s\.r\.o\./)
    await trigger.hover()
    await expect(page.getByRole("tooltip")).toContainText(
      "Northstar Group / Northstar Commerce s.r.o."
    )
    await trigger.click()
    await expect(panel).toBeVisible()
  })

  test("shows a failed switch on the collapsed chip", async ({ page }) => {
    const { trigger } = await openSwitcher(page, "collapsed:!true;state:error")
    const box = await trigger.boundingBox()
    expect(box?.width).toBeGreaterThan(box?.height ?? 0)
  })

  test("fits narrow and short screens", async ({ page }) => {
    for (const [width, height] of [
      [320, 568],
      [390, 800],
      [844, 390],
    ] as const) {
      await page.setViewportSize({ height, width })
      const { option, panel, trigger } = await openSwitcher(page)
      await trigger.click()
      const box = await panel.boundingBox()
      expect(box?.x).toBeGreaterThanOrEqual(0)
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width)
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(height)
      await option("Northstar Ventures").click()
      await expect(trigger).toContainText("Northstar Ventures")
    }
  })

  test.describe("touch", () => {
    test.use({ hasTouch: true, isMobile: true })

    test("does not open the keyboard over the panel", async ({ page }) => {
      const { tenant, trigger } = await openSwitcher(page)
      await trigger.tap()
      await expect(tenant("Northstar Group")).toBeFocused()
    })

    test("rests on the panel while no tenant can be picked", async ({
      page,
    }) => {
      const { panel, trigger } = await openSwitcher(page, "state:pending")
      await trigger.tap()
      await expect(panel).toBeFocused()
    })
  })
})
