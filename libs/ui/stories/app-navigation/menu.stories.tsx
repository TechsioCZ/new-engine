import type { Meta, StoryObj } from "@storybook/react"
import { type MouseEvent, useState } from "react"

import { Badge } from "../../src/atoms/badge"
import { VerticalNavigation } from "../../src/molecules/vertical-navigation"

function preventNavigation(event: MouseEvent<HTMLElement>) {
  event.preventDefault()
}

type MenuStoryProps = {
  collapsed: boolean
  size: "sm" | "md" | "lg"
}

function Menu({ collapsed, size }: MenuStoryProps) {
  const [current, setCurrent] = useState("Overview")
  const go = (label: string) => (event: MouseEvent<HTMLElement>) => {
    event.preventDefault()
    setCurrent(label)
  }

  return (
    <div className={collapsed ? "w-700" : "w-3xs max-w-full"}>
      <VerticalNavigation aria-label="Sales" collapsed={collapsed} size={size}>
        <VerticalNavigation.List>
          <VerticalNavigation.Item>
            <VerticalNavigation.Link
              current={current === "Overview"}
              href="#overview"
              onClick={go("Overview")}
              tooltip="Overview"
            >
              <VerticalNavigation.Icon icon="icon-[mdi--view-dashboard-outline]" />
              <VerticalNavigation.Label>Overview</VerticalNavigation.Label>
            </VerticalNavigation.Link>
          </VerticalNavigation.Item>
          <VerticalNavigation.Branch containsCurrent={["Pipeline", "Quotes", "Lost deals", "By quarter"].includes(current)} defaultOpen>
            <VerticalNavigation.BranchTrigger tooltip="Deals">
              <VerticalNavigation.Icon icon="icon-[mdi--chart-timeline-variant]" />
              <VerticalNavigation.Label>Deals</VerticalNavigation.Label>
              <VerticalNavigation.BranchIndicator />
            </VerticalNavigation.BranchTrigger>
            <VerticalNavigation.BranchContent data-testid="deals-content">
              <VerticalNavigation.Group>
                <VerticalNavigation.GroupLabel>Active</VerticalNavigation.GroupLabel>
                <VerticalNavigation.List>
                  <VerticalNavigation.Item>
                    <VerticalNavigation.Link current={current === "Pipeline"} href="#pipeline" onClick={go("Pipeline")}>
                      Pipeline
                    </VerticalNavigation.Link>
                  </VerticalNavigation.Item>
                  <VerticalNavigation.Item>
                    <VerticalNavigation.Link current={current === "Quotes"} href="#quotes" onClick={go("Quotes")}>
                      <VerticalNavigation.Label>Quotes</VerticalNavigation.Label>
                      <VerticalNavigation.Trailing>
                        <Badge severity="neutral" size="sm">7</Badge>
                      </VerticalNavigation.Trailing>
                    </VerticalNavigation.Link>
                  </VerticalNavigation.Item>
                </VerticalNavigation.List>
              </VerticalNavigation.Group>
              <VerticalNavigation.Separator />
              <VerticalNavigation.Group>
                <VerticalNavigation.GroupLabel>Archive</VerticalNavigation.GroupLabel>
                <VerticalNavigation.List>
                  <VerticalNavigation.Item>
                    <VerticalNavigation.Link current={current === "Lost deals"} href="#lost-deals" onClick={go("Lost deals")}>
                      Lost deals
                    </VerticalNavigation.Link>
                  </VerticalNavigation.Item>
                  <VerticalNavigation.Branch containsCurrent={current === "By quarter"} id="deal-reports">
                    <VerticalNavigation.BranchTrigger>
                      <VerticalNavigation.Label>Reports</VerticalNavigation.Label>
                      <VerticalNavigation.BranchIndicator />
                    </VerticalNavigation.BranchTrigger>
                    <VerticalNavigation.BranchContent>
                      <VerticalNavigation.List>
                        <VerticalNavigation.Item>
                          <VerticalNavigation.Link current={current === "By quarter"} href="#by-quarter" onClick={go("By quarter")}>
                            By quarter
                          </VerticalNavigation.Link>
                        </VerticalNavigation.Item>
                      </VerticalNavigation.List>
                    </VerticalNavigation.BranchContent>
                  </VerticalNavigation.Branch>
                </VerticalNavigation.List>
              </VerticalNavigation.Group>
            </VerticalNavigation.BranchContent>
          </VerticalNavigation.Branch>
          <VerticalNavigation.Branch containsCurrent={current === "Segments"}>
            <VerticalNavigation.Row>
              <VerticalNavigation.Link
                current={current === "Customers"}
                href="#customers"
                onClick={go("Customers")}
                tooltip="Customers"
              >
                <VerticalNavigation.Icon icon="icon-[mdi--account-group-outline]" />
                <VerticalNavigation.Label>Customers</VerticalNavigation.Label>
              </VerticalNavigation.Link>
              <VerticalNavigation.BranchTrigger aria-label="More in Customers" tooltip="More in Customers">
                <VerticalNavigation.BranchIndicator />
              </VerticalNavigation.BranchTrigger>
            </VerticalNavigation.Row>
            <VerticalNavigation.BranchContent>
              <VerticalNavigation.List>
                <VerticalNavigation.Item>
                  <VerticalNavigation.Link current={current === "Segments"} href="#segments" onClick={go("Segments")}>
                    Segments
                  </VerticalNavigation.Link>
                </VerticalNavigation.Item>
              </VerticalNavigation.List>
            </VerticalNavigation.BranchContent>
          </VerticalNavigation.Branch>
          <VerticalNavigation.Item>
            <VerticalNavigation.Link as="button" onClick={preventNavigation} tooltip="Find a record" type="button">
              <VerticalNavigation.Icon icon="icon-[mdi--magnify]" />
              <VerticalNavigation.Label>Find a record</VerticalNavigation.Label>
            </VerticalNavigation.Link>
          </VerticalNavigation.Item>
        </VerticalNavigation.List>
      </VerticalNavigation>
    </div>
  )
}

const meta = {
  title: "App Navigation/Menu",
  component: Menu,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "The default content below the app switch: links, buttons and collapsible sublinks, divided into labelled sections.",
      },
    },
  },
  args: { collapsed: false, size: "sm" },
  argTypes: {
    collapsed: { control: "boolean" },
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
  },
} satisfies Meta<typeof Menu>

export default meta

type Story = StoryObj<typeof meta>

export const Playground: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Deals opens its sublinks. Customers is a page of its own with a separate button for its sublinks. Find a record is a button, not a link.",
      },
    },
  },
}

export const IconRail: Story = {
  args: { collapsed: true },
  parameters: {
    docs: {
      description: {
        story: "Labels move to tooltips, and sublinks open in a popover divided into sections.",
      },
    },
  },
}
