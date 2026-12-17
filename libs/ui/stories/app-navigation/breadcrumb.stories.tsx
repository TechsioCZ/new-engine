import type { Meta, StoryObj } from "@storybook/react"
import type { MouseEvent } from "react"
import { expect, fn, waitFor } from "storybook/test"

import { Breadcrumb } from "../../src/molecules/breadcrumb"
import { CompanySwitcher, type SwitcherState } from "./company-switcher"

function preventNavigation(event: MouseEvent<HTMLElement>) {
  event.preventDefault()
}

const tenants = [
  { label: "Northstar Group", value: "northstar", icon: "icon-[mdi--domain]" as const },
  { label: "Harbor Holding", value: "harbor", icon: "icon-[mdi--domain]" as const },
]

const companies = [
  { label: "Northstar Commerce", value: "commerce", description: "Prague" },
  { label: "Northstar Logistics", value: "logistics", description: "Brno" },
]

type TrailProps = {
  size: "sm" | "md" | "lg"
  truncate: boolean
  /** State of the last tenant or company switch. */
  state: SwitcherState
  /** Show only the chip. */
  collapsed: boolean
  onTenantChange: (value: string) => void
  onCompanyChange: (value: string | null) => void
}

const meta = {
  title: "App Navigation/Breadcrumb",
  component: Breadcrumb,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "The application trail. The tenant and company share one button with a two-column panel; a single independent level uses a select; collapsed levels open from a button.",
      },
    },
  },
  args: {
    size: "md",
    truncate: true,
    state: "ready",
    collapsed: false,
    onTenantChange: fn(),
    onCompanyChange: fn(),
  },
  argTypes: {
    state: {
      control: "inline-radio",
      options: ["ready", "pending", "error", "unavailable"],
    },
    collapsed: { control: "boolean" },
    onTenantChange: { table: { disable: true } },
    onCompanyChange: { table: { disable: true } },
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
    truncate: { control: "boolean" },
  },
} satisfies Meta<TrailProps>

export default meta

type Story = StoryObj<TrailProps>

const switcherArgs = ({ collapsed, onCompanyChange, onTenantChange, state }: TrailProps) => ({
  collapsed,
  onCompanyChange,
  onTenantChange,
  state,
})

export const Playground: Story = {
  render: (args) => (
    <Breadcrumb aria-label="Location" size={args.size} truncate={args.truncate}>
      <Breadcrumb.List>
        <Breadcrumb.Item>
          <CompanySwitcher {...switcherArgs(args)} />
        </Breadcrumb.Item>
        <Breadcrumb.Separator>/</Breadcrumb.Separator>
        <Breadcrumb.Item>
          <Breadcrumb.Link href="#sales" onClick={preventNavigation}>
            Sales and CRM
          </Breadcrumb.Link>
        </Breadcrumb.Item>
        <Breadcrumb.Separator>/</Breadcrumb.Separator>
        <Breadcrumb.Item>
          <Breadcrumb.CurrentLink>Customers</Breadcrumb.CurrentLink>
        </Breadcrumb.Item>
      </Breadcrumb.List>
    </Breadcrumb>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "One button for two dependent levels. Picking a tenant or a company closes the panel and calls its callback.",
      },
    },
  },
}

const openSwitcher: Story["play"] = async ({ canvas, canvasElement, userEvent }) => {
  await userEvent.click(canvas.getByRole("button", { name: /Tenant and company/ }))
  const panel = canvasElement.ownerDocument.querySelector('[role="dialog"]')
  await waitFor(() => expect(panel).toBeVisible())
}

export const SwitcherOpen: Story = {
  render: Playground.render,
  play: openSwitcher,
  parameters: {
    docs: { description: { story: "Tenants on the left, the companies of the current one on the right." } },
  },
}

export const FailedSwitch: Story = {
  args: { state: "error" },
  render: Playground.render,
  play: openSwitcher,
  parameters: {
    docs: {
      description: {
        story:
          "After a failed switch the button shows an error icon, the column explains it and the user can try again.",
      },
    },
  },
}

export const IndependentLevels: Story = {
  render: ({ size, truncate }) => (
    <Breadcrumb aria-label="Location" size={size} truncate={truncate}>
      <Breadcrumb.List>
        <Breadcrumb.Item>
          <Breadcrumb.Select defaultValue={["northstar"]} items={tenants} label="Organization" />
        </Breadcrumb.Item>
        <Breadcrumb.Separator>/</Breadcrumb.Separator>
        <Breadcrumb.Item>
          <Breadcrumb.CurrentLink>Customers</Breadcrumb.CurrentLink>
        </Breadcrumb.Item>
      </Breadcrumb.List>
    </Breadcrumb>
  ),
  parameters: {
    docs: { description: { story: "A short list without a dependent level fits a select." } },
  },
}

export const CollapsedLevels: Story = {
  render: ({ size, truncate }) => (
    <Breadcrumb aria-label="Location" size={size} truncate={truncate}>
      <Breadcrumb.List>
        <Breadcrumb.Overflow>
          <Breadcrumb.Item>
            <Breadcrumb.Select defaultValue={["northstar"]} items={tenants} label="Organization" />
          </Breadcrumb.Item>
          <Breadcrumb.Item>
            <Breadcrumb.Select defaultValue={["commerce"]} items={companies} label="Company" />
          </Breadcrumb.Item>
          <Breadcrumb.Item>
            <Breadcrumb.Link href="#sales" onClick={preventNavigation}>
              Sales and CRM
            </Breadcrumb.Link>
          </Breadcrumb.Item>
        </Breadcrumb.Overflow>
        <Breadcrumb.Separator>/</Breadcrumb.Separator>
        <Breadcrumb.Item>
          <Breadcrumb.CurrentLink>Customers</Breadcrumb.CurrentLink>
        </Breadcrumb.Item>
      </Breadcrumb.List>
    </Breadcrumb>
  ),
  parameters: {
    docs: {
      description: {
        story: "On small screens the levels, switches included, move behind one button.",
      },
    },
  },
}
