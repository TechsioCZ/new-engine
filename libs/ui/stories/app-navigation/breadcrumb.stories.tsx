import type { Meta, StoryObj } from "@storybook/react"
import type { MouseEvent } from "react"

import { Breadcrumb } from "../../src/molecules/breadcrumb"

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
}

const meta = {
  title: "App Navigation/Breadcrumb",
  component: Breadcrumb,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "The application trail. The tenant and company are levels switched in place; collapsed levels open from a button.",
      },
    },
  },
  args: { size: "sm", truncate: true },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
    truncate: { control: "boolean" },
  },
} satisfies Meta<TrailProps>

export default meta

type Story = StoryObj<TrailProps>

export const Playground: Story = {
  render: (args) => (
    <Breadcrumb {...args} aria-label="Location">
      <Breadcrumb.List>
        <Breadcrumb.Item>
          <Breadcrumb.Select defaultValue={["northstar"]} items={tenants} label="Organization" />
        </Breadcrumb.Item>
        <Breadcrumb.Separator>/</Breadcrumb.Separator>
        <Breadcrumb.Item>
          <Breadcrumb.Select defaultValue={["commerce"]} items={companies} label="Company" />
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
    docs: { description: { story: "Switch the organization or the company in place." } },
  },
}

export const CollapsedLevels: Story = {
  render: (args) => (
    <Breadcrumb {...args} aria-label="Location">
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
