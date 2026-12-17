import type { MouseEvent, ReactNode } from "react"
import { useState } from "react"

import { Badge } from "../../src/atoms/badge"
import { Button } from "../../src/atoms/button"
import { Icon } from "../../src/atoms/icon"
import { Skeleton } from "../../src/atoms/skeleton"
import { EmptyState } from "../../src/molecules/empty-state"
import { FormCheckbox } from "../../src/molecules/form-checkbox"
import { SearchForm } from "../../src/molecules/search-form"
import { Select } from "../../src/molecules/select"
import { Tabs } from "../../src/molecules/tabs"
import { TreeView } from "../../src/molecules/tree-view"
import type { TreeNode } from "../../src/molecules/tree-view"
import { VerticalNavigation } from "../../src/molecules/vertical-navigation"

/** Test content for the space below the app switch. Each panel belongs to one sample app. */
export type PanelProps = {
  current: string
  onNavigate: (label: string) => void
}

const navigate =
  (label: string, onNavigate: PanelProps["onNavigate"]) =>
  (event: MouseEvent<HTMLElement>) => {
    event.preventDefault()
    onNavigate(label)
  }

const toId = (label: string) =>
  label.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")

type DiffLine = { kind: "added" | "removed" | "context"; text: string }
type ChangedFile = {
  name: string
  status: "A" | "M" | "D"
  added: number
  removed: number
  lines: DiffLine[]
}

const changedFiles: ChangedFile[] = [
  {
    name: "vat.ts",
    status: "M",
    added: 2,
    removed: 1,
    lines: [
      {
        kind: "added",
        text: 'import { vatRates } from "@northstar/vat-rates"',
      },
      {
        kind: "context",
        text: "export const vatFor = (line: InvoiceLine) => {",
      },
      { kind: "removed", text: "  const rate = line.reduced ? 0.12 : 0.21" },
      { kind: "added", text: "  const rate = vatRates[line.category]" },
      { kind: "context", text: "  return line.net * rate" },
      { kind: "context", text: "}" },
    ],
  },
  {
    name: "vat-rates.ts",
    status: "A",
    added: 4,
    removed: 0,
    lines: [
      { kind: "added", text: "export const vatRates = {" },
      { kind: "added", text: "  standard: 0.21," },
      { kind: "added", text: "  reduced: 0.12," },
      { kind: "added", text: "}" },
    ],
  },
  {
    name: "legacy-vat.ts",
    status: "D",
    added: 0,
    removed: 1,
    lines: [{ kind: "removed", text: "export const legacyRate = 0.15" }],
  },
]

const statusTone = {
  A: "bg-tag-green/20",
  M: "bg-tag-orange/20",
  D: "bg-tag-red/20",
} as const
const statusName = { A: "Added", M: "Modified", D: "Deleted" } as const
const lineTone = {
  added: "bg-tag-green/10",
  removed: "bg-tag-red/10",
  context: "",
} as const
const lineSign = { added: "+", removed: "−", context: " " } as const

/** Git diff: branch, tabs and changed files replace the menu. */
export function ReviewPanel({ current, onNavigate }: PanelProps) {
  return (
    <section aria-label="Changed files" className="grid gap-150">
      <div className="grid gap-50 rounded-md border border-border-primary p-100 font-mono text-xs">
        <span className="flex items-center gap-100">
          <Icon icon="icon-[mdi--source-branch]" size="sm" />
          feature/vat-rates
        </span>
        <span className="flex items-center gap-100 text-fg-secondary">
          <Icon icon="icon-[mdi--arrow-right]" size="sm" />
          main
        </span>
      </div>
      <Tabs appearance="solid" defaultValue="files" fitted size="sm">
        <Tabs.List aria-label="Pull request">
          <Tabs.Trigger value="files">Files {changedFiles.length}</Tabs.Trigger>
          <Tabs.Trigger value="commits">Commits 2</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content className="px-0" value="files">
          <VerticalNavigation aria-label="Files" size="sm">
            <VerticalNavigation.List>
              {changedFiles.map((file) => (
                <VerticalNavigation.Item key={file.name}>
                  <VerticalNavigation.Link
                    className="font-mono"
                    current={current === file.name}
                    href={`#${toId(file.name)}`}
                    onClick={navigate(file.name, onNavigate)}
                  >
                    <abbr
                      className={`me-100 rounded-sm px-50 no-underline ${statusTone[file.status]}`}
                      title={statusName[file.status]}
                    >
                      {file.status}
                    </abbr>
                    <VerticalNavigation.Label>
                      {file.name}
                    </VerticalNavigation.Label>
                    <VerticalNavigation.Trailing className="gap-50 text-xs">
                      <span>+{file.added}</span>
                      <span>−{file.removed}</span>
                    </VerticalNavigation.Trailing>
                  </VerticalNavigation.Link>
                </VerticalNavigation.Item>
              ))}
            </VerticalNavigation.List>
          </VerticalNavigation>
        </Tabs.Content>
        <Tabs.Content className="px-0" value="commits">
          <ul className="grid gap-150 text-sm">
            <li>Read VAT rates from one table</li>
            <li>Remove the legacy rate</li>
          </ul>
        </Tabs.Content>
      </Tabs>
    </section>
  )
}

/** Page of the code review app: the diff of the file picked in the panel. */
export function ReviewPage({ current }: { current: string }) {
  const file = changedFiles.find((item) => item.name === current)
  if (!file) {
    return null
  }
  return (
    <div className="overflow-x-auto rounded-md border border-border-primary font-mono text-sm">
      {file.lines.map((line) => (
        <div
          className={`flex gap-200 px-200 py-50 ${lineTone[line.kind]}`}
          key={line.text}
        >
          <span aria-hidden="true">{lineSign[line.kind]}</span>
          <code className="whitespace-pre">{line.text}</code>
        </div>
      ))}
    </div>
  )
}

const conversations = [
  { name: "Accounting", preview: "The March invoices are ready", unread: 2 },
  {
    name: "Petra Novak",
    preview: "Can we move the visit to Friday?",
    unread: 1,
  },
  { name: "Warehouse Brno", preview: "Delivery confirmed", unread: 0 },
]

/** Search and a list of conversations with two-line rows. */
export function MessagesPanel({ current, onNavigate }: PanelProps) {
  const [query, setQuery] = useState("")
  const found = conversations.filter((item) =>
    item.name.toLowerCase().includes(query.trim().toLowerCase())
  )
  return (
    <section aria-label="Conversations" className="grid gap-150">
      <SearchForm onValueChange={setQuery} size="sm" value={query}>
        <SearchForm.Control>
          <SearchForm.Input
            aria-label="Find a conversation"
            placeholder="Find a conversation"
          />
        </SearchForm.Control>
      </SearchForm>
      <VerticalNavigation aria-label="Conversations" size="sm">
        <VerticalNavigation.List>
          {found.map((item) => (
            <VerticalNavigation.Item key={item.name}>
              <VerticalNavigation.Link
                current={current === item.name}
                href={`#${toId(item.name)}`}
                onClick={navigate(item.name, onNavigate)}
              >
                <VerticalNavigation.Label className="grid">
                  <span className="truncate">{item.name}</span>
                  <span className="truncate font-normal text-fg-secondary text-xs">
                    {item.preview}
                  </span>
                </VerticalNavigation.Label>
                {item.unread > 0 && (
                  <VerticalNavigation.Trailing>
                    <Badge severity="neutral" size="sm">
                      {String(item.unread)}
                    </Badge>
                  </VerticalNavigation.Trailing>
                )}
              </VerticalNavigation.Link>
            </VerticalNavigation.Item>
          ))}
        </VerticalNavigation.List>
      </VerticalNavigation>
      {found.length === 0 && (
        <p className="text-fg-secondary text-sm">No conversation found.</p>
      )}
    </section>
  )
}

const statuses = ["Draft", "Sent", "Paid", "Overdue"]

/** A filter form: controls instead of links. */
export function FiltersPanel() {
  const [selected, setSelected] = useState(["Sent", "Overdue"])
  return (
    <section aria-label="Filters" className="grid gap-200">
      <PeriodSelect />
      <fieldset className="grid gap-100">
        <legend className="mb-100 font-semibold text-fg-secondary text-xs">
          Status
        </legend>
        {statuses.map((status) => (
          <FormCheckbox
            checked={selected.includes(status)}
            key={status}
            label={status}
            onCheckedChange={(checked) =>
              setSelected((previous) =>
                checked
                  ? [...previous, status]
                  : previous.filter((item) => item !== status)
              )
            }
            size="sm"
          />
        ))}
      </fieldset>
      <Button
        appearance="outline"
        disabled={selected.length === 0}
        onClick={() => setSelected([])}
        severity="secondary"
        size="sm"
      >
        Clear filters
      </Button>
    </section>
  )
}

const periods = [
  { label: "This month", value: "month" },
  { label: "This quarter", value: "quarter" },
  { label: "This year", value: "year" },
]

/** A control of the app; Finance shows it above its ordinary menu. */
export function PeriodSelect() {
  return (
    <Select defaultValue={["month"]} items={periods} size="sm">
      <Select.Label>Period</Select.Label>
      <Select.Control>
        <Select.Trigger>
          <Select.ValueText />
        </Select.Trigger>
      </Select.Control>
      <Select.Positioner>
        <Select.Content>
          {periods.map((item) => (
            <Select.Item item={item} key={item.value} />
          ))}
        </Select.Content>
      </Select.Positioner>
    </Select>
  )
}

const folders: TreeNode[] = [
  {
    id: "contracts",
    name: "Contracts",
    children: [
      { id: "lease", name: "Lease 2026.pdf" },
      { id: "supplier", name: "Supplier terms.pdf" },
    ],
  },
  {
    id: "invoices",
    name: "Invoices",
    children: [{ id: "march", name: "March.xlsx" }],
  },
]

/** Folders and files. */
export function DocumentsPanel({ current, onNavigate }: PanelProps) {
  const files = folders.flatMap((folder) => folder.children ?? [])
  const selected = files.find((item) => item.name === current)
  return (
    <TreeView
      data={folders}
      defaultExpandedValue={["contracts"]}
      onSelectionChange={({ selectedValue }) => {
        const file = files.find((item) => item.id === selectedValue[0])
        if (file) {
          onNavigate(file.name)
        }
      }}
      selectedValue={selected ? [selected.id] : []}
      selectionBehavior="leaf-only"
      selectionMode="single"
      size="sm"
    >
      <TreeView.Label>Documents</TreeView.Label>
      <TreeView.Tree>
        {folders.map((node, index) => (
          <TreeView.Node indexPath={[index]} key={node.id} node={node} />
        ))}
      </TreeView.Tree>
    </TreeView>
  )
}

export type PanelState = "ready" | "loading" | "empty" | "error"

/** What the same space shows before the app has anything to draw. */
export function PanelStateView({
  children,
  onRetry,
  state,
}: {
  children: ReactNode
  onRetry: () => void
  state: PanelState
}) {
  if (state === "loading") {
    return <Skeleton.Text noOfLines={6} size="lg" />
  }
  if (state === "empty") {
    return (
      <EmptyState
        description="Items appear here once the app has some."
        icon="icon-[mdi--inbox-outline]"
        title="Nothing here yet"
      />
    )
  }
  if (state === "error") {
    return (
      <EmptyState
        action={
          <Button onClick={onRetry} size="sm">
            Try again
          </Button>
        }
        description="The app did not send its navigation."
        icon="icon-[mdi--cloud-off-outline]"
        title="Menu unavailable"
      />
    )
  }
  return children
}
