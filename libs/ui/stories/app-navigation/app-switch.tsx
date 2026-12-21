import type { MouseEvent } from "react"

import { ActionIcon } from "../../src/atoms/action-icon"
import type { IconType } from "../../src/atoms/icon"
import { LinkButton } from "../../src/atoms/link-button"
import { Tooltip } from "../../src/atoms/tooltip"
import { Select } from "../../src/molecules/select"
import type {
  SelectItem,
  SelectNavigateDetails,
} from "../../src/molecules/select"

export type Page = {
  label: string
  icon?: IconType
  count?: number
  sections?: PageGroup[]
}
export type PageGroup = { label: string; pages: Page[] }

export type App = SelectItem & {
  label: string
  value: string
  href: string
  group: string
  icon: IconType
  /** Text colour the icon chip tints itself from. */
  tint: string
  /** The same tint for a standalone icon button. */
  chip: string
  /** `menu` draws links, `custom` replaces them, `none` leaves only the icon rail. */
  layout: "menu" | "custom" | "none"
  /** Test content of a `custom` layout. */
  panel?: "review" | "messages" | "filters" | "documents"
  /** Page shown first when there is no menu to take it from. */
  firstPage?: string
  pages?: PageGroup[]
}

export const apps: App[] = [
  {
    label: "Sales and CRM",
    value: "crm",
    href: "/apps/crm",
    description: "Customers, deals and quotes",
    group: "Business",
    icon: "icon-[mdi--handshake-outline]",
    tint: "text-tag-purple",
    chip: "bg-tag-purple/15 text-tag-purple",
    layout: "menu",
    pages: [
      {
        label: "Sales",
        pages: [
          { label: "Overview", icon: "icon-[mdi--view-dashboard-outline]" },
          {
            label: "Customers",
            icon: "icon-[mdi--account-group-outline]",
            count: 128,
          },
          {
            label: "Deals",
            icon: "icon-[mdi--chart-timeline-variant]",
            sections: [
              {
                label: "Active",
                pages: [{ label: "Pipeline" }, { label: "Quotes", count: 7 }],
              },
              {
                label: "Archive",
                pages: [{ label: "Won deals" }, { label: "Lost deals" }],
              },
            ],
          },
        ],
      },
      {
        label: "Setup",
        pages: [
          {
            label: "Catalog",
            icon: "icon-[mdi--package-variant-closed]",
            sections: [
              {
                label: "Offer",
                pages: [{ label: "Products" }, { label: "Price lists" }],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    label: "Finance",
    value: "finance",
    href: "/apps/finance",
    description: "Invoices and payments",
    group: "Business",
    icon: "icon-[mdi--cash-multiple]",
    tint: "text-tag-green",
    chip: "bg-tag-green/15 text-tag-green",
    layout: "menu",
    pages: [
      {
        label: "Finance",
        pages: [
          {
            label: "Invoices",
            icon: "icon-[mdi--receipt-text-outline]",
            count: 12,
          },
          { label: "Payments", icon: "icon-[mdi--bank-outline]" },
        ],
      },
    ],
  },
  {
    label: "Invoice report",
    value: "report",
    href: "/apps/invoice-report",
    description: "Filters in the menu",
    group: "Business",
    icon: "icon-[mdi--chart-box-outline]",
    tint: "text-tag-orange",
    chip: "bg-tag-orange/15 text-tag-orange",
    layout: "custom",
    panel: "filters",
    firstPage: "Invoices by status",
  },
  {
    label: "Messages",
    value: "messages",
    href: "/apps/messages",
    description: "Conversations in the menu",
    group: "Team",
    icon: "icon-[mdi--forum-outline]",
    tint: "text-tag-blue",
    chip: "bg-tag-blue/15 text-tag-blue",
    layout: "custom",
    panel: "messages",
    firstPage: "Accounting",
  },
  {
    label: "Documents",
    value: "documents",
    href: "/apps/documents",
    description: "Folder tree in the menu",
    group: "Team",
    icon: "icon-[mdi--folder-outline]",
    tint: "text-tag-yellow",
    chip: "bg-tag-yellow/15 text-tag-yellow",
    layout: "custom",
    panel: "documents",
    firstPage: "Lease 2026.pdf",
  },
  {
    label: "Code review",
    value: "review",
    href: "/apps/code-review",
    description: "Git diff in the menu",
    group: "Development",
    icon: "icon-[mdi--source-pull]",
    tint: "text-tag-pink",
    chip: "bg-tag-pink/15 text-tag-pink",
    layout: "custom",
    panel: "review",
    firstPage: "vat.ts",
  },
  {
    label: "Planning board",
    value: "board",
    href: "/apps/planning-board",
    description: "Full width, no menu",
    group: "Development",
    icon: "icon-[mdi--view-column-outline]",
    tint: "text-tag-red",
    chip: "bg-tag-red/15 text-tag-red",
    layout: "none",
    firstPage: "Board",
  },
]

const appGroups = [...new Set(apps.map((app) => app.group))]
const [firstApp] = apps as [App, ...App[]]

export const findApp = (value: string) =>
  apps.find((app) => app.value === value) ?? firstApp

function preventNavigation(event: MouseEvent<HTMLElement>) {
  event.preventDefault()
}

export function AppSwitch({
  app,
  collapsed,
  onChange,
  navigate,
  placement = "bottom-start",
}: {
  app: App
  collapsed: boolean
  onChange: (app: App) => void
  navigate?: (details: SelectNavigateDetails) => void
  placement?: "bottom-start" | "right-start"
}) {
  return (
    <Select
      items={apps}
      navigate={navigate}
      onValueChange={({ value }) => {
        const next = apps.find((item) => item.value === value[0])
        if (next) {
          onChange(next)
        }
      }}
      positioning={{ placement }}
      size="sm"
      value={[app.value]}
    >
      <Select.Label className="sr-only">Application</Select.Label>
      <Select.Control>
        <Select.Trigger
          appearance="card"
          collapsed={collapsed}
          tooltip={app.label}
        >
          <Select.ValueIcon className={app.tint} />
          <Select.ValueText caption="Application" />
        </Select.Trigger>
      </Select.Control>
      <Select.Positioner>
        <Select.Content
          appearance="subtle"
          columns={2}
          footer={
            <LinkButton
              className="self-start"
              href="#manage-apps"
              icon="icon-[mdi--cog-outline]"
              onClick={preventNavigation}
              size="sm"
            >
              Manage applications
            </LinkButton>
          }
        >
          {appGroups.map((group) => (
            <Select.ItemGroup id={group} key={group}>
              <Select.ItemGroupLabel htmlFor={group}>
                {group}
              </Select.ItemGroupLabel>
              {apps
                .filter((item) => item.group === group)
                .map((item) => (
                  <Select.Item item={item} key={item.value}>
                    <Select.ItemIcon className={item.tint} />
                    <span className="flex min-w-0 flex-grow flex-col">
                      <Select.ItemText />
                      <Select.ItemDescription />
                    </span>
                    <Select.ItemIndicator />
                  </Select.Item>
                ))}
            </Select.ItemGroup>
          ))}
        </Select.Content>
      </Select.Positioner>
    </Select>
  )
}

/** Optional slot under the switch: one click back to an app used before. */
export function RecentApps({
  collapsed,
  onChange,
  recent,
}: {
  collapsed: boolean
  onChange: (app: App) => void
  recent: App[]
}) {
  return (
    <nav
      aria-label="Recent applications"
      className={`flex items-center ${collapsed ? "flex-col gap-(--dimension-8)" : "gap-(--dimension-6)"}`}
    >
      {!collapsed && (
        <span className="me-(--dimension-4) text-fg-secondary text-xs">
          Recent
        </span>
      )}
      {recent.map((app) => (
        <Tooltip
          content={app.label}
          key={app.value}
          placement={collapsed ? "right" : "bottom"}
        >
          <ActionIcon
            aria-label={app.label}
            className={`${app.chip} ${collapsed ? "" : "text-(length:--dimension-14)"}`}
            icon={app.icon}
            onClick={() => onChange(app)}
            size={collapsed ? "md" : "sm"}
          />
        </Tooltip>
      ))}
    </nav>
  )
}
