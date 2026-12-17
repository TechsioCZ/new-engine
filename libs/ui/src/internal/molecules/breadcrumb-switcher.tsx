import { useEffect, useId, useRef, useState } from "react"
import type { KeyboardEvent, Ref, RefObject } from "react"

import { Icon } from "../../atoms/icon"
import type { IconType } from "../../atoms/icon"
import { StatusText } from "../../atoms/status-text"
import { Tooltip } from "../../atoms/tooltip"
import { useUiMessages } from "../../messages/ui-messages-provider"
import { Command } from "../../molecules/command"
import { Popover } from "../../molecules/popover"
import { tv } from "../../utils"

export type BreadcrumbSwitcherOption = {
  value: string
  label: string
  disabled?: boolean
  /** Shown in the chip instead of the initials. */
  icon?: IconType
  /** Replaces the initials derived from the label. */
  initials?: string
  /** Extra words the search matches, e.g. a registration number. */
  keywords?: string[]
}

export type BreadcrumbSwitcherLevel = {
  /** Heading of the column, e.g. "Tenants". */
  label: string
  options: BreadcrumbSwitcherOption[]
  /** The current option; `null` when there is none. */
  value: string | null
  /** Called only when the choice differs from `value`. */
  onValueChange: (value: string) => void
  /** Shown in the trail while no option is current. */
  placeholder?: string
  /**
   * `pending`: the switch is running and no option can be picked.
   * `error`: the last switch failed and can be tried again.
   * `unavailable`: the options could not be loaded.
   */
  status?: "pending" | "error" | "unavailable"
  /** Text of `status`, also announced to screen readers. */
  statusText?: string
}

export type BreadcrumbSwitcherChildLevel = BreadcrumbSwitcherLevel & {
  /** An option above the list for working without a child; current while `value` is `null`. */
  none?: { label: string; icon?: IconType; onSelect: () => void }
  searchPlaceholder?: string
  /** Message when the search matches nothing. */
  noMatchText?: (query: string) => string
}

export type BreadcrumbSwitcherProps = {
  /** Accessible name of the button and its panel, e.g. "Tenant and company". */
  label: string
  parent: BreadcrumbSwitcherLevel
  child: BreadcrumbSwitcherChildLevel
  /** Show only the chip, plus an icon while a switch runs or after it failed; the names move to a tooltip. */
  collapsed?: boolean
  className?: string
  onOpenChange?: (open: boolean) => void
  ref?: Ref<HTMLButtonElement>
  size: "sm" | "md" | "lg"
}

const switcherVariants = tv({
  slots: {
    trigger: [
      "group/switcher inline-flex min-w-0 max-w-full cursor-pointer items-center gap-breadcrumb-switcher",
      "rounded-breadcrumb-link py-breadcrumb-switcher-trigger-y",
      "text-breadcrumb-item",
      "hover:bg-breadcrumb-switcher-bg-hover",
      "data-[state=open]:bg-breadcrumb-switcher-bg-hover",
      "focus-visible:breadcrumb-focus",
      "transition-colors duration-200 motion-reduce:transition-none",
    ],
    // The muted name lacks contrast on the hover fill, so it takes the full text color there.
    triggerParent: [
      "truncate text-breadcrumb-switcher-parent-fg max-sm:sr-only",
      "group-hover/switcher:text-breadcrumb-item group-data-[state=open]/switcher:text-breadcrumb-item",
    ],
    triggerSeparator: [
      "shrink-0 text-breadcrumb-switcher-parent-fg max-sm:hidden",
      "group-hover/switcher:text-breadcrumb-item group-data-[state=open]/switcher:text-breadcrumb-item",
    ],
    triggerChild: "truncate font-breadcrumb-switcher-selected",
    triggerIcon: "shrink-0 text-breadcrumb-switcher-trigger-icon-sm",
    content: "breadcrumb-switcher-content",
    columns: "breadcrumb-switcher-columns",
    parents: [
      "flex min-h-0 min-w-0 flex-col p-breadcrumb-switcher-column",
      "border-breadcrumb-switcher-parents-border border-b bg-breadcrumb-switcher-parents-bg",
      "sm:border-e sm:border-b-0",
    ],
    children: "flex min-h-0 min-w-0 flex-col p-breadcrumb-switcher-column",
    heading: [
      "wrap-anywhere px-breadcrumb-switcher-heading pb-breadcrumb-switcher-heading",
      "font-breadcrumb-switcher-heading text-breadcrumb-switcher-heading-fg text-breadcrumb-switcher-heading-sm uppercase",
    ],
    parentList: [
      "flex max-h-breadcrumb-switcher-parents min-h-0 min-w-0 flex-col gap-breadcrumb-switcher-options",
      "overflow-y-auto overscroll-contain sm:max-h-command-list-max",
    ],
    parentOption: [
      "px-breadcrumb-switcher-option-x py-breadcrumb-switcher-option-y",
      "cursor-pointer disabled:cursor-not-allowed disabled:text-breadcrumb-switcher-option-fg-disabled",
      "enabled:hover:bg-breadcrumb-switcher-option-bg-hover",
      "focus-visible:breadcrumb-switcher-option-focus",
    ],
    option: [
      "group/switcher-option flex w-full min-w-0 shrink-0 items-center text-start",
      "gap-breadcrumb-switcher-option rounded-breadcrumb-switcher-option",
    ],
    childOption:
      "not-data-highlighted:data-[state=checked]:bg-breadcrumb-switcher-option-bg-selected",
    optionLabel: "min-w-0 flex-1 truncate",
    chip: [
      "inline-flex size-breadcrumb-switcher-chip shrink-0 items-center justify-center",
      "rounded-breadcrumb-switcher-chip bg-breadcrumb-switcher-chip-bg",
      "font-breadcrumb-switcher-chip text-breadcrumb-switcher-chip-fg text-breadcrumb-switcher-chip-sm",
    ],
    icon: "text-breadcrumb-switcher-icon-sm",
    status: "px-breadcrumb-switcher-heading pb-breadcrumb-switcher-heading",
    command: "breadcrumb-switcher-command min-h-0",
    list: "flex min-h-breadcrumb-switcher-list-min flex-col gap-breadcrumb-switcher-options",
    empty: "text-start",
  },
  variants: {
    size: {
      sm: {
        trigger: "text-breadcrumb-sm",
        columns: "text-breadcrumb-sm",
        command: "text-breadcrumb-sm",
      },
      md: {
        trigger: "text-breadcrumb-md",
        columns: "text-breadcrumb-md",
        command: "text-breadcrumb-md",
      },
      lg: {
        trigger: "text-breadcrumb-lg",
        columns: "text-breadcrumb-lg",
        command: "text-breadcrumb-lg",
      },
    },
    collapsed: {
      true: {
        trigger: "px-breadcrumb-switcher-trigger-y",
        triggerParent: "sr-only",
        triggerChild: "sr-only",
      },
      false: { trigger: "px-breadcrumb-switcher-trigger-x" },
    },
    selected: {
      true: { optionLabel: "font-breadcrumb-switcher-selected" },
    },
    none: {
      true: {
        chip: [
          "border border-breadcrumb-switcher-chip-border-none bg-transparent",
          "text-breadcrumb-switcher-chip-fg-none",
        ],
      },
      false: {
        chip: [
          "group-hover/switcher-option:bg-breadcrumb-switcher-chip-bg-hover",
          "group-data-highlighted/switcher-option:bg-breadcrumb-switcher-chip-bg-hover",
        ],
      },
    },
    failed: {
      true: { triggerIcon: "text-breadcrumb-switcher-error-fg" },
    },
  },
  defaultVariants: { none: false },
})

const WORD_START = /^[\p{L}\p{N}]/u
const WHITESPACE = /\s+/u

/** "Northstar Commerce s.r.o." → "NC", "Sandbox (training)" → "S". */
function initialsOf(label: string) {
  return label
    .split(WHITESPACE)
    .slice(0, 2)
    .filter((word) => WORD_START.test(word))
    .map((word) => [...word][0])
    .join("")
    .toLocaleUpperCase()
}

const ARROW_STEPS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 }

/** Arrow keys, Home and End move through the parent options; Tab moves on to the search. */
function moveParentFocus(event: KeyboardEvent<HTMLButtonElement>) {
  const button = event.currentTarget
  const buttons = [
    ...(button
      .closest("ul")
      ?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []),
  ]
  const step = ARROW_STEPS[event.key]
  let next: number | undefined
  if (step !== undefined) {
    next = (buttons.indexOf(button) + step + buttons.length) % buttons.length
  } else if (event.key === "Home") {
    next = 0
  } else if (event.key === "End") {
    next = buttons.length - 1
  }
  if (next !== undefined) {
    event.preventDefault()
    buttons[next]?.focus()
  }
}

// The "none" option shares the list with real values, so neither may collide.
const NONE_VALUE = "none"
const VALUE_PREFIX = "option:"

function Chip({
  none,
  option,
}: {
  none?: boolean
  option: Pick<BreadcrumbSwitcherOption, "icon" | "initials" | "label">
}) {
  return (
    <span aria-hidden="true" className={switcherVariants().chip({ none })}>
      {option.icon ? (
        <Icon
          className={switcherVariants().icon()}
          icon={option.icon}
          size="current"
        />
      ) : (
        (option.initials ?? initialsOf(option.label))
      )}
    </span>
  )
}

const statusSeverity = {
  pending: "default",
  error: "error",
  unavailable: "warning",
} as const

function LevelStatus({ level }: { level: BreadcrumbSwitcherLevel }) {
  if (!(level.status && level.statusText)) {
    return null
  }
  return (
    <StatusText
      className={switcherVariants().status()}
      // The live region next to the button announces it, open or closed.
      role={undefined}
      size="sm"
      status={statusSeverity[level.status]}
    >
      {level.statusText}
    </StatusText>
  )
}

function ParentColumn({
  level,
  locked,
  onSelect,
}: {
  level: BreadcrumbSwitcherLevel
  locked: boolean
  onSelect: (value: string) => void
}) {
  const styles = switcherVariants()
  const headingId = useId()
  const hasCurrent = level.options.some(
    (option) => option.value === level.value && !option.disabled
  )
  const firstEnabled = level.options.find((option) => !option.disabled)
  const tabStop = hasCurrent ? level.value : firstEnabled?.value

  return (
    <div className={styles.parents()}>
      <div className={styles.heading()} id={headingId}>
        {level.label} · {level.options.length}
      </div>
      <LevelStatus level={level} />
      {level.status !== "unavailable" && (
        <ul aria-labelledby={headingId} className={styles.parentList()}>
          {level.options.map((option) => {
            const selected = option.value === level.value
            return (
              <li className="shrink-0" key={option.value}>
                <button
                  aria-current={selected || undefined}
                  className={styles.option({
                    className: styles.parentOption(),
                  })}
                  disabled={locked || option.disabled}
                  onClick={() => onSelect(option.value)}
                  onKeyDown={moveParentFocus}
                  tabIndex={option.value === tabStop ? 0 : -1}
                  type="button"
                >
                  <Chip option={option} />
                  <span className={styles.optionLabel({ selected })}>
                    {option.label}
                  </span>
                  {selected && (
                    <Icon
                      className={styles.icon()}
                      icon="token-icon-breadcrumb-switcher-check"
                      size="current"
                    />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function ChildColumn({
  level,
  locked,
  onClose,
  onSelect,
  searchRef,
  size,
}: {
  level: BreadcrumbSwitcherChildLevel
  locked: boolean
  onClose: () => void
  onSelect: (value: string | null) => void
  searchRef: Ref<HTMLInputElement>
  size: BreadcrumbSwitcherProps["size"]
}) {
  const messages = useUiMessages()
  const styles = switcherVariants({ size })
  const { none } = level
  const entries = [
    ...(none
      ? [
          {
            none: true,
            option: {
              icon: none.icon ?? "token-icon-breadcrumb-switcher-none",
              label: none.label,
            } satisfies Pick<BreadcrumbSwitcherOption, "icon" | "label">,
            item: { label: none.label, value: NONE_VALUE, disabled: locked },
          },
        ]
      : []),
    ...level.options.map((option) => ({
      none: false,
      option,
      item: {
        label: option.label,
        value: `${VALUE_PREFIX}${option.value}`,
        keywords: option.keywords,
        disabled: locked || option.disabled,
      },
    })),
  ]
  const current = level.value === null ? null : `${VALUE_PREFIX}${level.value}`
  const value = current ?? (none ? NONE_VALUE : null)

  return (
    <div className={styles.children()}>
      <Command
        className={styles.command()}
        items={entries.map((entry) => entry.item)}
        onEscape={onClose}
        onSelect={({ itemValue }) =>
          onSelect(
            itemValue === NONE_VALUE
              ? null
              : itemValue.slice(VALUE_PREFIX.length)
          )
        }
        value={value}
      >
        <div>
          <Command.Label className={styles.heading()} size="current">
            {level.label} · {level.options.length}
          </Command.Label>
          <LevelStatus level={level} />
          {level.status !== "unavailable" && (
            <Command.Control>
              <Command.Input
                placeholder={
                  level.searchPlaceholder ?? messages.breadcrumb.search
                }
                ref={searchRef}
                size="sm"
              />
            </Command.Control>
          )}
        </div>
        {level.status !== "unavailable" && (
          <Command.Context>
            {(api) => (
              <>
                <Command.List className={styles.list()}>
                  {entries
                    .filter(({ item }) => api.collection.has(item.value))
                    .map(({ item, none: isNone, option }) => {
                      const selected = item.value === value
                      return (
                        <Command.Item
                          className={styles.option({
                            className: styles.childOption(),
                          })}
                          item={item}
                          key={item.value}
                        >
                          <Chip none={isNone} option={option} />
                          <Command.ItemText
                            className={styles.optionLabel({ selected })}
                          />
                          {selected && (
                            <Icon
                              className={styles.icon()}
                              icon="token-icon-breadcrumb-switcher-check"
                              size="current"
                            />
                          )}
                        </Command.Item>
                      )
                    })}
                </Command.List>
                <Command.Empty className={styles.empty()}>
                  {(level.noMatchText ?? messages.breadcrumb.noMatch)(
                    api.inputValue
                  )}
                </Command.Empty>
              </>
            )}
          </Command.Context>
        )}
      </Command>
    </div>
  )
}

const triggerIconOf = (pending: boolean, failed: boolean): IconType => {
  if (pending) {
    return "token-icon-breadcrumb-switcher-pending"
  }
  return failed
    ? "token-icon-breadcrumb-switcher-error"
    : "token-icon-breadcrumb-switcher"
}

const currentOf = (level: BreadcrumbSwitcherLevel) =>
  level.options.find((option) => option.value === level.value)

/** The parent list's tab stop; the panel itself while no parent can be picked. */
const parentFocusTarget = (panel: HTMLElement | null) =>
  panel?.querySelector<HTMLElement>('ul button[tabindex="0"]:not(:disabled)') ??
  panel?.closest<HTMLElement>('[role="dialog"]') ??
  null

/**
 * A focused search opens the on-screen keyboard over the panel, so touch starts on the
 * parents instead. Command focuses its input on the first frame; this follows it.
 */
function useTouchFocus(open: boolean, panel: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!(open && window.matchMedia("(pointer: coarse)").matches)) {
      return
    }
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() =>
        parentFocusTarget(panel.current)?.focus()
      )
    })
    return () => cancelAnimationFrame(frame)
  }, [open, panel])
}

/** What the button reads: the current names, or what stands in for them. */
function trailOf(
  label: string,
  parent: BreadcrumbSwitcherLevel,
  child: BreadcrumbSwitcherChildLevel
) {
  const parentOption = currentOf(parent)
  const childOption = currentOf(child)
  const noChildName =
    child.value === null && child.none ? child.none.label : child.placeholder
  const parentName = parentOption?.label ?? parent.placeholder
  return {
    childName: childOption?.label ?? noChildName,
    chip: childOption ?? parentOption ?? { label: parentName ?? label },
    parentName,
  }
}

export function BreadcrumbSwitcher({
  child,
  className,
  collapsed = false,
  label,
  onOpenChange,
  parent,
  ref,
  size,
}: BreadcrumbSwitcherProps) {
  const [open, setOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  useTouchFocus(open, panelRef)
  const pending = parent.status === "pending" || child.status === "pending"
  const failed = !pending && Boolean(parent.status ?? child.status)
  const styles = switcherVariants({ size, collapsed, failed })

  const { childName, chip, parentName } = trailOf(label, parent, child)
  const names = [parentName, childName].filter(Boolean).join(" / ")

  const changeOpen = (next: boolean) => {
    setOpen(next)
    onOpenChange?.(next)
  }
  const selectParent = (value: string) => {
    changeOpen(false)
    if (value !== parent.value) {
      parent.onValueChange(value)
    }
  }
  const selectChild = (value: string | null) => {
    changeOpen(false)
    if (value === child.value) {
      return
    }
    if (value === null) {
      child.none?.onSelect()
    } else {
      child.onValueChange(value)
    }
  }

  const trigger = (
    <Popover.Trigger
      className={styles.trigger({ className })}
      ref={ref}
      unstyled
    >
      <span className="sr-only">{label}: </span>
      <Chip option={chip} />
      {parentName && (
        <>
          <span className={styles.triggerParent()}>{parentName}</span>
          {!collapsed && childName && (
            <span aria-hidden="true" className={styles.triggerSeparator()}>
              /
            </span>
          )}
        </>
      )}
      {childName && <span className={styles.triggerChild()}>{childName}</span>}
      {(!collapsed || pending || failed) && (
        <Icon
          className={styles.triggerIcon()}
          icon={triggerIconOf(pending, failed)}
          size="current"
        />
      )}
    </Popover.Trigger>
  )

  return (
    <>
      <Popover
        initialFocusEl={() =>
          searchRef.current ?? parentFocusTarget(panelRef.current)
        }
        onOpenChange={(details) => changeOpen(details.open)}
        open={open}
        placement="bottom-start"
        size="sm"
      >
        {collapsed ? (
          <Tooltip content={names} disabled={open}>
            {trigger}
          </Tooltip>
        ) : (
          trigger
        )}
        <Popover.Positioner>
          <Popover.Content aria-label={label} className={styles.content()}>
            <div className={styles.columns()} ref={panelRef}>
              <ParentColumn
                level={parent}
                locked={pending}
                onSelect={selectParent}
              />
              <ChildColumn
                level={child}
                locked={pending}
                onClose={() => changeOpen(false)}
                onSelect={selectChild}
                searchRef={searchRef}
                size={size}
              />
            </div>
          </Popover.Content>
        </Popover.Positioner>
      </Popover>
      <span aria-live="polite" className="sr-only">
        {[parent, child]
          .filter((level) => level.status)
          .map((level) => level.statusText)
          .filter(Boolean)
          .join(" ")}
      </span>
    </>
  )
}
