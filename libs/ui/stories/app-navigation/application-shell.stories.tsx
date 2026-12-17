import type { Meta, StoryObj } from "@storybook/react"
import { type CSSProperties, Fragment, type MouseEvent, type ReactNode, useState } from "react"

import { ActionIcon } from "../../src/atoms/action-icon"
import { Badge } from "../../src/atoms/badge"
import { Icon } from "../../src/atoms/icon"
import { Tooltip } from "../../src/atoms/tooltip"
import { Breadcrumb } from "../../src/molecules/breadcrumb"
import type { SelectItem } from "../../src/molecules/select"
import { VerticalNavigation } from "../../src/molecules/vertical-navigation"
import { Header } from "../../src/organisms/header"
import { Sidebar } from "../../src/organisms/sidebar"
import { type App, AppSwitch, apps, findApp, type Page, RecentApps } from "./app-switch"
import { DesignPreviewTokens } from "./design-preview"
import {
  DocumentsPanel,
  FiltersPanel,
  MessagesPanel,
  type PanelProps,
  type PanelState,
  PanelStateView,
  PeriodSelect,
  ReviewPage,
  ReviewPanel,
} from "./panels"

type MenuContent =
  | "menu"
  | "menu-with-control"
  | "review"
  | "messages"
  | "filters"
  | "documents"
  | "none"

const contentOf = (app: App): MenuContent => {
  if (app.layout === "none") {
    return "none"
  }
  if (app.layout === "custom") {
    return app.panel ?? "filters"
  }
  return app.value === "finance" ? "menu-with-control" : "menu"
}

/** A forced menu needs links even for an app that has none. */
const menuAppOf = (app: App) => (app.pages ? app : findApp("crm"))

/** The app whose pages a content shows; a forced panel borrows those of the app it comes from. */
const sourceOf = (app: App, content: MenuContent) => {
  if (content === "menu" || content === "menu-with-control") {
    return menuAppOf(app)
  }
  return contentOf(app) === content
    ? app
    : (apps.find((item) => contentOf(item) === content) ?? app)
}

const firstPage = (app: App, content: MenuContent) => {
  const source = sourceOf(app, content)
  return source.firstPage ?? source.pages?.[0]?.pages[0]?.label ?? source.label
}

// The panel starts below the top bar, as in the OntOs shell.
const belowTopBar = {
  "--spacing-sidebar-offset": "var(--spacing-700)",
  "--height-sidebar-viewport": "calc(100dvh - var(--spacing-700))",
} as CSSProperties

const tenants: SelectItem[] = [
  { label: "Northstar Group", value: "northstar", icon: "icon-[mdi--domain]" },
  { label: "Harbor Holding", value: "harbor", icon: "icon-[mdi--domain]" },
]

const companies: SelectItem[] = [
  { label: "Northstar Commerce", value: "commerce", description: "Prague" },
  { label: "Northstar Logistics", value: "logistics", description: "Brno" },
]

function preventNavigation(event: MouseEvent<HTMLElement>) {
  event.preventDefault()
}

const toHref = (label: string) => `#${label.toLowerCase().replaceAll(" ", "-")}`

function Count({ value }: { value?: number }) {
  return value === undefined ? null : (
    <VerticalNavigation.Trailing>
      <Badge severity="neutral" size="sm">
        {String(value)}
      </Badge>
    </VerticalNavigation.Trailing>
  )
}

function PageLink({
  current,
  onNavigate,
  page,
}: {
  current: string
  onNavigate: (label: string) => void
  page: Page
}) {
  return (
    <VerticalNavigation.Link
      current={current === page.label}
      href={toHref(page.label)}
      onClick={(event) => {
        event.preventDefault()
        onNavigate(page.label)
      }}
      tooltip={page.label}
    >
      {page.icon && <VerticalNavigation.Icon icon={page.icon} />}
      <VerticalNavigation.Label>{page.label}</VerticalNavigation.Label>
      <Count value={page.count} />
    </VerticalNavigation.Link>
  )
}

function AppMenu({
  app,
  collapsed,
  current,
  onNavigate,
}: {
  app: App
  collapsed: boolean
  current: string
  onNavigate: (label: string) => void
}) {
  return (
    <VerticalNavigation
      aria-label={app.label}
      className="grid gap-(--dimension-12)"
      collapsed={collapsed}
      size="sm"
    >
      {app.pages?.map((group) => (
        <VerticalNavigation.Group key={group.label}>
          <VerticalNavigation.GroupLabel>{group.label}</VerticalNavigation.GroupLabel>
          <VerticalNavigation.List>
            {group.pages.map((page) =>
              page.sections ? (
                <VerticalNavigation.Branch
                  containsCurrent={page.sections.some((section) =>
                    section.pages.some((child) => child.label === current),
                  )}
                  defaultOpen={group === app.pages?.[0]}
                  key={page.label}
                >
                  <VerticalNavigation.BranchTrigger tooltip={page.label}>
                    {page.icon && <VerticalNavigation.Icon icon={page.icon} />}
                    <VerticalNavigation.Label>{page.label}</VerticalNavigation.Label>
                    <VerticalNavigation.BranchIndicator />
                  </VerticalNavigation.BranchTrigger>
                  <VerticalNavigation.BranchContent>
                    {page.sections.map((section, sectionIndex) => (
                      <Fragment key={section.label}>
                      {sectionIndex > 0 && <VerticalNavigation.Separator />}
                      <VerticalNavigation.Group>
                        <VerticalNavigation.GroupLabel>{section.label}</VerticalNavigation.GroupLabel>
                        <VerticalNavigation.List>
                          {section.pages.map((child) => (
                            <VerticalNavigation.Item key={child.label}>
                              <PageLink current={current} onNavigate={onNavigate} page={child} />
                            </VerticalNavigation.Item>
                          ))}
                        </VerticalNavigation.List>
                      </VerticalNavigation.Group>
                      </Fragment>
                    ))}
                  </VerticalNavigation.BranchContent>
                </VerticalNavigation.Branch>
              ) : (
                <VerticalNavigation.Item key={page.label}>
                  <PageLink current={current} onNavigate={onNavigate} page={page} />
                </VerticalNavigation.Item>
              ),
            )}
          </VerticalNavigation.List>
        </VerticalNavigation.Group>
      ))}
    </VerticalNavigation>
  )
}

/** The app draws this space itself; the shell only gives it room. */
function AppPanel({ content, ...props }: PanelProps & { content: MenuContent }) {
  switch (content) {
    case "review":
      return <ReviewPanel {...props} />
    case "messages":
      return <MessagesPanel {...props} />
    case "documents":
      return <DocumentsPanel {...props} />
    default:
      return <FiltersPanel />
  }
}

function FootLinks({ collapsed }: { collapsed: boolean }) {
  return (
    <VerticalNavigation aria-label="Workspace" collapsed={collapsed} size="sm">
      <VerticalNavigation.List>
        {(
          [
            ["Home", "icon-[mdi--home-outline]"],
            ["Settings", "icon-[mdi--cog-outline]"],
          ] as const
        ).map(([label, icon]) => (
          <VerticalNavigation.Item key={label}>
            <VerticalNavigation.Link
              href={toHref(label)}
              onClick={preventNavigation}
              tooltip={label}
            >
              <VerticalNavigation.Icon icon={icon} />
              <VerticalNavigation.Label>{label}</VerticalNavigation.Label>
            </VerticalNavigation.Link>
          </VerticalNavigation.Item>
        ))}
      </VerticalNavigation.List>
    </VerticalNavigation>
  )
}

function LocationTrail({ app, compact, page }: { app: App; compact: boolean; page: string }) {
  const levels = [
    <Breadcrumb.Item key="organization">
      <Breadcrumb.Select defaultValue={["northstar"]} items={tenants} label="Organization" />
    </Breadcrumb.Item>,
    <Breadcrumb.Item key="company">
      <Breadcrumb.Select defaultValue={["commerce"]} items={companies} label="Company" />
    </Breadcrumb.Item>,
    <Breadcrumb.Item key="app">
      <Breadcrumb.Link href={toHref(app.label)} onClick={preventNavigation}>
        {app.label}
      </Breadcrumb.Link>
    </Breadcrumb.Item>,
  ]

  return (
    <Breadcrumb aria-label="Location" className="-ms-(--dimension-2) min-w-0 flex-1" size="md" truncate>
      <Breadcrumb.List>
        <Breadcrumb.Item>
          <Breadcrumb.Link aria-label="Home" href="#home" onClick={preventNavigation}>
            <span className="flex size-icon-control-lg shrink-0 items-center justify-center rounded-md bg-primary text-fg-primary">
              <Icon icon="icon-[mdi--hexagon-multiple-outline]" size="md" />
            </span>
          </Breadcrumb.Link>
        </Breadcrumb.Item>
        <Breadcrumb.Separator>/</Breadcrumb.Separator>
        {compact ? (
          <>
            <Breadcrumb.Overflow>{levels}</Breadcrumb.Overflow>
            <Breadcrumb.Separator>/</Breadcrumb.Separator>
          </>
        ) : (
          levels.map((level) => (
            <Fragment key={level.key}>
              {level}
              <Breadcrumb.Separator>/</Breadcrumb.Separator>
            </Fragment>
          ))
        )}
        <Breadcrumb.Item>
          <Breadcrumb.CurrentLink>{page}</Breadcrumb.CurrentLink>
        </Breadcrumb.Item>
      </Breadcrumb.List>
    </Breadcrumb>
  )
}

/** Stands in on the icon rail for content that needs the width. */
function ShowPanelButton({ label, onShow }: { label: string; onShow: () => void }) {
  return (
    <div className="flex justify-center">
      <Tooltip content={label} placement="right">
        <ActionIcon
          aria-label={label}
          icon="icon-[mdi--dock-left]"
          onClick={onShow}
          size="lg"
        />
      </Tooltip>
    </div>
  )
}

const recentLimit = 4

type AppShellProps = {
  /** Application selected first. */
  initialApp: string
  /** Whether the desktop panel starts expanded. */
  initialExpanded: boolean
  /** What fills the space below the switch. `app` follows the selected application. */
  menuContent: "app" | MenuContent
  /** The optional slot with recently used applications. */
  showRecent: boolean
  /** The panel width is saved in localStorage separately for each user. */
  user: string
  /** State of the content an app draws below the switch. */
  panelState: PanelState
  /** Proposed Dessn values for shared tokens; off shows today's kit defaults. */
  designPreview: boolean
}

function AppShell({
  designPreview,
  initialApp,
  initialExpanded,
  menuContent,
  panelState,
  showRecent,
  user,
}: AppShellProps) {
  const [app, setApp] = useState(() => findApp(initialApp))
  const contentFor = (target: App) => (menuContent === "app" ? contentOf(target) : menuContent)
  const content = contentFor(app)
  const [page, setPage] = useState(() => firstPage(app, content))
  const [recent, setRecent] = useState(() => ["finance", "messages", "review", "board", "crm"])
  const [expanded, setExpanded] = useState(initialExpanded)
  const [state, setState] = useState(panelState)
  // An app without a menu leaves only the rail; the saved choice returns with the next app.
  const hasMenu = content !== "none"
  const isMenu = content === "menu" || content === "menu-with-control"
  const menuApp = menuAppOf(app)
  const recentApps = recent
    .filter((value) => value !== app.value)
    .slice(0, recentLimit)
    .map(findApp)
  const openApp = (next: App) => {
    setRecent((previous) => [
      app.value,
      ...previous.filter((value) => value !== app.value),
    ])
    setApp(next)
    setPage(firstPage(next, contentFor(next)))
  }

  return (
    <Sidebar
      className="flex-col"
      expanded={expanded && hasMenu ? ["start"] : []}
      onExpandedChange={({ expanded: next }) => setExpanded(next.includes("start"))}
      style={belowTopBar}
      widthStorageKey={`storybook-app-shell-width:${user}`}
    >
      {designPreview && <DesignPreviewTokens />}
      <Header className="sticky top-0 z-20 h-700 w-full max-w-none border-border-primary border-b bg-fill-surface px-200">
        <div className="flex w-full min-w-0 items-center">
          <Sidebar.Context>
            {(api) => (
              <>
                {/* On small screens the drawer also holds the app switch, so it must open without a menu. */}
                <Sidebar.Trigger
                  aria-label="Toggle navigation"
                  disabled={!hasMenu && api.isDesktop}
                />
                <LocationTrail app={app} compact={!api.isDesktop} page={page} />
              </>
            )}
          </Sidebar.Context>
        </div>
      </Header>
      <div className="flex min-h-0 flex-1">
        <Sidebar.Panel aria-label="Application navigation">
          <Sidebar.Context>
            {(api): ReactNode => {
              const collapsed = api.isDesktop && !api.isExpanded("start")
              const goTo = (label: string) => {
                setPage(label)
                api.closeMobile()
              }
              return (
                <>
                  <Sidebar.Header className="bg-fill-overlay">
                    <div className="flex items-center gap-100">
                      <AppSwitch
                        app={app}
                        collapsed={collapsed}
                        onChange={openApp}
                        placement={api.isDesktop ? "right-start" : "bottom-start"}
                      />
                      <Sidebar.CloseTrigger aria-label="Close navigation" />
                    </div>
                    {showRecent && (
                      <RecentApps collapsed={collapsed} onChange={openApp} recent={recentApps} />
                    )}
                  </Sidebar.Header>
                  <Sidebar.Content>
                    {content === "menu-with-control" && (
                      <Sidebar.Expanded>
                        <PeriodSelect />
                      </Sidebar.Expanded>
                    )}
                    {isMenu && (
                      <AppMenu
                        app={menuApp}
                        collapsed={collapsed}
                        current={page}
                        key={menuApp.value}
                        onNavigate={goTo}
                      />
                    )}
                    {hasMenu && !isMenu && collapsed && (
                      <ShowPanelButton
                        label={`Show ${app.label}`}
                        onShow={() => api.setExpanded("start", true)}
                      />
                    )}
                    {hasMenu && !isMenu && (
                      <Sidebar.Expanded>
                        <PanelStateView onRetry={() => setState("ready")} state={state}>
                          <AppPanel content={content} current={page} onNavigate={goTo} />
                        </PanelStateView>
                      </Sidebar.Expanded>
                    )}
                  </Sidebar.Content>
                  <Sidebar.Footer>
                    <FootLinks collapsed={collapsed} />
                  </Sidebar.Footer>
                </>
              )
            }}
          </Sidebar.Context>
          {hasMenu && <Sidebar.Rail aria-label="Resize or collapse navigation" resizable />}
        </Sidebar.Panel>
        <Sidebar.Inset>
          <div className="grid content-start gap-100 p-300">
            <h1 className="font-semibold text-fg-primary text-xl">{page}</h1>
            <p className="text-fg-secondary">{app.label}</p>
            {content === "review" && <ReviewPage current={page} />}
          </div>
        </Sidebar.Inset>
      </div>
    </Sidebar>
  )
}

const meta = {
  title: "App Navigation/Application Shell",
  component: AppShell,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Application shell with an app switch above the navigation. The switch is a Select with a card trigger; whatever follows it is free content: VerticalNavigation links and sublinks by default, the app's own panel, or nothing at all.",
      },
    },
  },
  args: {
    designPreview: true,
    initialApp: "crm",
    initialExpanded: true,
    menuContent: "app",
    panelState: "ready",
    showRecent: true,
    user: "anna",
  },
  argTypes: {
    initialApp: {
      control: "select",
      options: apps.map((app) => app.value),
    },
    initialExpanded: { control: "boolean" },
    menuContent: {
      control: {
        type: "select",
        labels: {
          app: "Follow the selected app",
          menu: "Links and sublinks",
          "menu-with-control": "Links with a control above",
          review: "Git diff",
          messages: "Conversations",
          filters: "Filters",
          documents: "Folder tree",
          none: "No menu",
        },
      },
      options: [
        "app",
        "menu",
        "menu-with-control",
        "review",
        "messages",
        "filters",
        "documents",
        "none",
      ],
    },
    showRecent: { control: "boolean" },
    user: { control: "inline-radio", options: ["anna", "petr"] },
    panelState: {
      control: "inline-radio",
      options: ["ready", "loading", "empty", "error"],
    },
    designPreview: { control: "boolean" },
  },
  render: (args) => (
    <AppShell
      {...args}
      key={`${args.initialApp}-${args.initialExpanded}-${args.panelState}-${args.menuContent}`}
    />
  ),
} satisfies Meta<typeof AppShell>

export default meta

type Story = StoryObj<typeof meta>

export const Playground: Story = {
  parameters: {
    docs: {
      description: {
        story: "Pick another application to change everything below the switch.",
      },
    },
  },
}

export const IconRail: Story = {
  args: { initialExpanded: false },
  parameters: {
    docs: {
      description: {
        story:
          "Collapsed panel: labels become tooltips and sublinks open in a popover beside the icon.",
      },
    },
  },
}

export const CustomContent: Story = {
  args: { initialApp: "review" },
  parameters: {
    docs: {
      description: {
        story: "Git diff: branch, tabs and changed files replace the menu. Picking a file changes the page.",
      },
    },
  },
}

export const MenuWithControl: Story = {
  args: { initialApp: "finance" },
  parameters: {
    docs: {
      description: {
        story: "An ordinary menu with the app's own control above it.",
      },
    },
  },
}

export const Conversations: Story = {
  args: { initialApp: "messages" },
  parameters: {
    docs: {
      description: {
        story: "Search and a list with two-line rows and unread counts.",
      },
    },
  },
}

export const Filters: Story = {
  args: { initialApp: "report" },
  parameters: {
    docs: {
      description: {
        story: "A filter form instead of links.",
      },
    },
  },
}

export const FolderTree: Story = {
  args: { initialApp: "documents" },
  parameters: {
    docs: {
      description: {
        story: "A tree of folders and files.",
      },
    },
  },
}

export const LoadingContent: Story = {
  args: { initialApp: "messages", panelState: "loading" },
  parameters: {
    docs: {
      description: {
        story: "The app has not sent its content yet.",
      },
    },
  },
}

export const EmptyContent: Story = {
  args: { initialApp: "messages", panelState: "empty" },
  parameters: {
    docs: {
      description: {
        story: "The app has nothing to show yet.",
      },
    },
  },
}

export const FailedContent: Story = {
  args: { initialApp: "messages", panelState: "error" },
  parameters: {
    docs: {
      description: {
        story: "The app failed to load. The switch and the shared links keep working.",
      },
    },
  },
}

export const WithoutMenu: Story = {
  args: { initialApp: "board" },
  parameters: {
    docs: {
      description: {
        story: "An app without navigation keeps only the switch and the shared links as icons.",
      },
    },
  },
}
