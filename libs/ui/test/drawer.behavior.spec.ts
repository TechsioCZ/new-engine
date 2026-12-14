import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

async function openStory(page: Page, storyId: string) {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(`/iframe.html?id=${storyId}&viewMode=story`, {
    waitUntil: "domcontentloaded",
  })
  await page.locator("#storybook-root").waitFor()
  // The story remounts when Storybook finishes rendering; acting before that
  // loses the state the test just created.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (
            window as Window & {
              __STORYBOOK_PREVIEW__?: { currentRender?: { phase?: string } }
            }
          ).__STORYBOOK_PREVIEW__?.currentRender?.phase
      )
    )
    .toBe("finished")
}

// Storybook's render phase says nothing about the drawer. The trigger can be
// painted while Zag's trigger props - its click handler among them - are not on
// that node yet, and the click is then swallowed with no drawer to show for it.
// Open on the machine's own trigger part and wait for the state the drawer
// publishes, so a lost click fails as a lost click and not as a missing dialog.
async function openDrawer(trigger: Locator, dialog: Locator) {
  await expect(trigger).toHaveAttribute("data-part", "trigger")
  await trigger.click()
  await expect(dialog).toHaveAttribute("data-state", "open")
}

// A fast machine reaches Escape before the drawer takes focus and starts
// listening for it; press it only once focus is inside.
async function pressEscapeOnceFocused(page: Page, dialog: Locator) {
  await expect
    .poll(() =>
      dialog.evaluate((node) => node.contains(document.activeElement))
    )
    .toBe(true)
  await page.keyboard.press("Escape")
}

test.describe("Drawer behavior", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
  })

  test("keeps close actions in the visible detent and accepts touch dragging", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 740 })
    await openStory(page, "molecules-drawer--snap-points-and-swipe")
    await page.getByRole("button", { name: "Open snap drawer" }).click()
    const dialog = page.getByRole("dialog", { name: "Product filters" })
    for (const detent of ["25%", "50%", "100%"]) {
      await dialog.getByRole("button", { name: detent, exact: true }).click()
      const close = dialog.getByRole("button", { name: "Close", exact: true })
      await expect(close).toBeInViewport()
    }
    const grabber = dialog.locator('[data-part="grabber"]')
    await grabber.evaluate(async (element) => {
      const rect = element.getBoundingClientRect()
      const x = rect.left + rect.width / 2
      const y = rect.top + rect.height / 2
      const dispatch = (target: EventTarget, type: string, clientY: number) =>
        target.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 7,
            pointerType: "touch",
            isPrimary: true,
            buttons: type === "pointerup" ? 0 : 1,
            button: 0,
            clientX: x,
            clientY,
          })
        )
      dispatch(element, "pointerdown", y)
      for (let step = 1; step <= 12; step++) {
        dispatch(element, "pointermove", y + step * 20)
        await new Promise((resolve) => setTimeout(resolve, 20))
      }
      dispatch(element, "pointerup", y + 240)
    })
    await expect(dialog.getByText("Active height: 0.5")).toBeVisible()
    await expect(
      dialog.getByRole("button", { name: "Close", exact: true })
    ).toBeInViewport()
  })

  test("opens, closes with Escape, and restores trigger focus", async ({
    page,
  }) => {
    await openStory(page, "molecules-drawer--playground")

    const trigger = page.getByRole("button", { name: "Open drawer" })
    const dialog = page.getByRole("dialog", { name: "Playground drawer" })
    await openDrawer(trigger, dialog)
    await expect(dialog).toBeVisible()

    await pressEscapeOnceFocused(page, dialog)
    await expect(dialog).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  test("reports controlled state changes", async ({ page }) => {
    await openStory(page, "molecules-drawer--controlled")

    await expect(page.getByText("Drawer state: closed")).toBeVisible()
    await page.getByRole("button", { name: "Open controlled drawer" }).click()

    const dialog = page.getByRole("dialog", { name: "Controlled drawer" })
    await expect(dialog).toBeVisible()
    await expect(page.getByText("Drawer state: open")).toBeVisible()

    await dialog.getByRole("button", { name: "Close" }).click()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByText("Drawer state: closed")).toBeVisible()
  })

  test("edits the active profile, persists saves, discards cancelled drafts and restores focus", async ({
    page,
  }) => {
    await openStory(page, "molecules-drawer--multiple-triggers")

    const adaTrigger = page.getByRole("button", { name: "Edit Ada" })
    await adaTrigger.click()
    let dialog = page.getByRole("dialog", { name: "Edit profile" })
    await expect(
      dialog.getByRole("textbox", { name: "Full name" })
    ).toHaveValue("Ada Lovelace")
    await expect(
      dialog.getByRole("textbox", { name: "Email address" })
    ).toHaveValue("ada@example.com")
    const nameInput = dialog.getByRole("textbox", { name: "Full name" })
    await nameInput.fill("   ")
    await dialog.getByRole("button", { name: "Save changes" }).click()
    await expect(dialog).toBeVisible()
    await expect(nameInput).toHaveAttribute("pattern", String.raw`.*\S.*`)
    expect(
      await nameInput.evaluate(
        (input: HTMLInputElement) => input.validity.patternMismatch
      )
    ).toBe(true)
    await nameInput.fill("Ada Lovelace")
    await dialog
      .getByRole("textbox", { name: "Email address" })
      .fill("ada@northstar.example")
    await dialog.getByRole("button", { name: "Save changes" }).click()
    await expect(dialog).toHaveCount(0)
    await expect(adaTrigger).toBeFocused()
    await expect(page.getByRole("status")).toHaveText(
      "Profile saved for Ada Lovelace."
    )

    await adaTrigger.click()
    dialog = page.getByRole("dialog", { name: "Edit profile" })
    await expect(
      dialog.getByRole("textbox", { name: "Email address" })
    ).toHaveValue("ada@northstar.example")
    await dialog
      .getByRole("textbox", { name: "Full name" })
      .fill("Unsaved draft")
    await dialog.getByRole("button", { name: "Cancel" }).click()
    await expect(dialog).toHaveCount(0)
    await adaTrigger.click()
    await expect(
      dialog.getByRole("textbox", { name: "Full name" })
    ).toHaveValue("Ada Lovelace")
    await pressEscapeOnceFocused(page, dialog)
    await expect(dialog).toHaveCount(0)

    const graceTrigger = page.getByRole("button", { name: "Edit Grace" })
    await graceTrigger.click()
    dialog = page.getByRole("dialog", { name: "Edit profile" })
    await expect(
      dialog.getByRole("textbox", { name: "Email address" })
    ).toHaveValue("grace@example.com")
    await pressEscapeOnceFocused(page, dialog)
    await expect(dialog).toHaveCount(0)
    await expect(graceTrigger).toBeFocused()
  })

  test("wraps narrow-screen footer actions without clipping button labels", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 740 })
    await openStory(page, "molecules-drawer--multiple-triggers")
    await page.getByRole("button", { name: "Edit Ada" }).click()
    const dialog = page.getByRole("dialog", { name: "Edit profile" })
    const save = dialog.getByRole("button", { name: "Save changes" })
    await expect(save).toBeVisible()
    await expect(save.locator("..")).toHaveCSS("flex-wrap", "wrap")
    expect(
      await save.evaluate(
        (button) => button.scrollHeight <= button.clientHeight
      )
    ).toBe(true)
    await dialog.getByRole("button", { name: "Cancel" }).click()
    await expect(dialog).toHaveCount(0)
  })

  test("keeps background controls interactive when non-modal", async ({
    page,
  }) => {
    await openStory(page, "molecules-drawer--non-modal")

    await page.getByRole("button", { name: "Open activity panel" }).click()
    const dialog = page.getByRole("dialog", { name: "Recent activity" })
    await expect(dialog).toBeVisible()

    await page.getByRole("button", { name: "Refresh results" }).click()
    await expect(page.getByText("Refreshes: 1")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
  })
})
