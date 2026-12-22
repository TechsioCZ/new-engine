import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { expect, fn, waitFor } from "storybook/test"

import { Select } from "../../src/molecules/select"
import { AppSwitch, apps, findApp } from "./app-switch"

const onAppChange = fn()
const onAppNavigate = fn()

type AppSwitchStoryProps = {
  /** Application selected first. */
  initialApp: string
  /** Icon-only trigger for a collapsed sidebar. */
  collapsed: boolean
}

function AppSwitchExample({ collapsed, initialApp }: AppSwitchStoryProps) {
  const [app, setApp] = useState(() => findApp(initialApp))
  return (
    <div className={collapsed ? "w-fit" : "max-w-3xs"}>
      <AppSwitch
        app={app}
        collapsed={collapsed}
        navigate={onAppNavigate}
        onChange={(next) => {
          setApp(next)
          onAppChange(next.value)
        }}
      />
    </div>
  )
}

const meta = {
  title: "App Navigation/App Switch",
  component: AppSwitchExample,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "A Select with a card trigger. Options carry an optional icon, description and href so they render as native links, sit in two columns by group, and links below the list stay outside the listbox.",
      },
    },
  },
  args: { collapsed: false, initialApp: "crm" },
  argTypes: {
    collapsed: { control: "boolean" },
    initialApp: { control: "select", options: apps.map((app) => app.value) },
  },
  render: (args) => <AppSwitchExample {...args} key={args.initialApp} />,
} satisfies Meta<typeof AppSwitchExample>

export default meta

type Story = StoryObj<typeof meta>

export const Playground: Story = {
  parameters: {
    docs: { description: { story: "Open the switch and choose another application." } },
  },
}

export const Open: Story = {
  parameters: {
    docs: {
      description: {
        story: "The open list with groups, icons, descriptions and the link below it.",
      },
    },
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: /Application/ }))
    const listbox = canvasElement.ownerDocument.querySelector('[role="listbox"]')
    await waitFor(() => expect(listbox).toBeVisible())
    const options = [...(listbox?.querySelectorAll('[role="option"]') ?? [])]
    expect(options.length).toBeGreaterThan(0)
    for (const option of options) {
      expect(option.tagName).toBe("A")
      await expect(option).toHaveAttribute("href")
    }
  },
}

export const Collapsed: Story = {
  args: { collapsed: true },
  parameters: {
    docs: {
      description: {
        story: "Icon-only trigger. Its name and value stay available to assistive technology.",
      },
    },
  },
}

export const TriggerAppearances: Story = {
  render: () => (
    <div className="grid max-w-3xs gap-300">
      {(
        [
          { label: "Outline", appearance: "outline" },
          { label: "Ghost", appearance: "ghost" },
          { label: "Card", appearance: "card", caption: "Application" },
          { label: "Collapsed card", appearance: "card", collapsed: true },
        ] as const
      ).map(({ label, appearance, ...options }) => (
        <Select defaultValue={["finance"]} items={apps} key={label}>
          <Select.Label>{label}</Select.Label>
          <Select.Control>
            <Select.Trigger appearance={appearance} collapsed={"collapsed" in options}>
              <Select.ValueIcon />
              <Select.ValueText caption={"caption" in options ? options.caption : undefined} />
            </Select.Trigger>
          </Select.Control>
          <Select.Positioner>
            <Select.Content>
              {apps.map((item) => (
                <Select.Item item={item} key={item.value} />
              ))}
            </Select.Content>
          </Select.Positioner>
        </Select>
      ))}
    </div>
  ),
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        story:
          "The outline trigger is the form field. Ghost and card are for switching context, not for forms.",
      },
    },
  },
}
