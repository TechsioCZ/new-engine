/**
 * Breadcrumb — @techsio/ui-kit molecule.
 *
 * @component Breadcrumb
 * @componentVersion v2.2.0
 * @skill breadcrumb-usage
 * @changelog libs/ui/stories/changelog/changelog.stories.tsx
 *
 * Versioning is enforced at commit by scripts/check-skill-sync.mjs: @componentVersion must match
 * the breadcrumb-usage skill's component_version and a changelog entry. Bump all three together.
 */
import { Children, createContext, useContext, useState } from "react"
import type {
  ComponentPropsWithoutRef,
  ElementType,
  ReactNode,
  Ref,
} from "react"
import type { VariantProps } from "tailwind-variants"

import { Icon as IconComponent } from "../atoms/icon"
import type { IconProps, IconType } from "../atoms/icon"
import { Link } from "../atoms/link"
import type { LinkProps } from "../atoms/link"
import { BreadcrumbSwitcher } from "../internal/molecules/breadcrumb-switcher"
import type { BreadcrumbSwitcherProps as SwitcherProps } from "../internal/molecules/breadcrumb-switcher"
import { useUiMessages } from "../messages/ui-messages-provider"
import { useUIDefaults } from "../theme/ui-provider"
import { tv } from "../utils"
import { Popover } from "./popover"
import { Select } from "./select"
import type { SelectProps } from "./select"

const breadcrumbVariants = tv({
  slots: {
    root: [
      "inline-flex min-w-0 max-w-full flex-wrap items-center",
      "bg-breadcrumb-bg",
    ],
    list: [
      "flex min-w-0 max-w-full flex-wrap items-center",
      "wrap-anywhere",
      "list-none",
      "text-breadcrumb-item",
    ],
    item: [
      "wrap-anywhere inline-flex min-w-0 max-w-full items-center",
      "text-breadcrumb-item",
    ],
    link: [
      "wrap-anywhere inline-flex min-w-0 max-w-full items-center",
      "rounded-breadcrumb-link",
      "text-breadcrumb-item",
      "no-underline",
      "cursor-pointer",
      "hover:text-breadcrumb-item-hover",
      "focus-visible:breadcrumb-focus",
      "transition-colors duration-200 motion-reduce:transition-none",
    ],
    currentLink: [
      "wrap-anywhere inline-flex min-w-0 max-w-full items-center",
      "rounded-breadcrumb-link",
      "text-breadcrumb-item-current",
      "cursor-default",
    ],
    icon: ["inline-flex shrink-0 items-center justify-center"],
    iconSize: "",
    separator: [
      "inline-flex shrink-0 items-center justify-center",
      "text-breadcrumb-separator",
      "rtl:rotate-180",
    ],
    separatorIcon: ["inline-flex items-center justify-center"],
    separatorIconSize: "",
    ellipsis: [
      "inline-flex shrink-0 items-center justify-center",
      "text-breadcrumb-ellipsis",
    ],
    ellipsisIcon: ["inline-flex items-center justify-center"],
    ellipsisIconSize: "",
    select: "w-auto min-w-0 max-w-full",
    selectTrigger: [
      "rounded-breadcrumb-link p-breadcrumb-select text-breadcrumb-item",
      "hover:bg-breadcrumb-select-bg-hover hover:text-breadcrumb-item-hover",
      "data-[state=open]:bg-breadcrumb-select-bg-hover",
    ],
    selectIcon: "breadcrumb-select-icon",
    selectValue: "font-breadcrumb-select",
    overflowTrigger: [
      "rounded-breadcrumb-link p-breadcrumb-select text-breadcrumb-ellipsis",
      "hover:bg-breadcrumb-select-bg-hover hover:text-breadcrumb-item-hover",
      "focus-visible:breadcrumb-focus",
    ],
    overflowList: "flex min-w-0 list-none flex-col",
  },
  variants: {
    truncate: {
      true: {
        root: "flex-nowrap",
        list: "flex-nowrap",
        item: "truncate",
        link: "truncate",
        currentLink: "truncate",
      },
    },
    appearance: {
      plain: {},
      underline: {
        link: "underline",
        currentLink: "underline",
      },
    },
    size: {
      sm: {
        root: "p-breadcrumb-sm text-breadcrumb-sm",
        list: "gap-breadcrumb-sm",
        link: "gap-breadcrumb-link-sm",
        currentLink: "gap-breadcrumb-link-sm",
        iconSize: "text-breadcrumb-icon-sm",
        separator: "gap-breadcrumb-separator-sm",
        separatorIconSize: "text-breadcrumb-separator-icon-sm",
        ellipsisIconSize: "text-breadcrumb-ellipsis-icon-sm",
        selectTrigger: "gap-breadcrumb-link-sm text-breadcrumb-sm",
        selectValue: "text-breadcrumb-sm",
        overflowTrigger: "text-breadcrumb-ellipsis-icon-sm",
        overflowList: "gap-breadcrumb-sm text-breadcrumb-sm",
      },
      md: {
        root: "p-breadcrumb-md text-breadcrumb-md",
        list: "gap-breadcrumb-md",
        link: "gap-breadcrumb-link-md",
        currentLink: "gap-breadcrumb-link-md",
        iconSize: "text-breadcrumb-icon-md",
        separator: "gap-breadcrumb-separator-md",
        separatorIconSize: "text-breadcrumb-separator-icon-md",
        ellipsisIconSize: "text-breadcrumb-ellipsis-icon-md",
        selectTrigger: "gap-breadcrumb-link-md text-breadcrumb-md",
        selectValue: "text-breadcrumb-md",
        overflowTrigger: "text-breadcrumb-ellipsis-icon-md",
        overflowList: "gap-breadcrumb-md text-breadcrumb-md",
      },
      lg: {
        root: "p-breadcrumb-lg text-breadcrumb-lg",
        list: "gap-breadcrumb-lg",
        link: "gap-breadcrumb-link-lg",
        currentLink: "gap-breadcrumb-link-lg",
        iconSize: "text-breadcrumb-icon-lg",
        separator: "gap-breadcrumb-separator-lg",
        separatorIconSize: "text-breadcrumb-separator-icon-lg",
        ellipsisIconSize: "text-breadcrumb-ellipsis-icon-lg",
        selectTrigger: "gap-breadcrumb-link-lg text-breadcrumb-lg",
        selectValue: "text-breadcrumb-lg",
        overflowTrigger: "text-breadcrumb-ellipsis-icon-lg",
        overflowList: "gap-breadcrumb-lg text-breadcrumb-lg",
      },
    },
  },
  defaultVariants: {
    size: "md",
    appearance: "plain",
  },
})

export type BreadcrumbSize = NonNullable<
  VariantProps<typeof breadcrumbVariants>["size"]
>

export type BreadcrumbVariant = NonNullable<
  VariantProps<typeof breadcrumbVariants>["appearance"]
>

type BreadcrumbContextValue = {
  size: BreadcrumbSize
  truncate: boolean
  styles: ReturnType<typeof breadcrumbVariants>
}

const BreadcrumbContext = createContext<BreadcrumbContextValue | null>(null)

function useBreadcrumbContext() {
  const context = useContext(BreadcrumbContext)

  if (!context) {
    throw new Error("Breadcrumb components must be used within Breadcrumb.Root")
  }

  return context
}

/** A flex row clips bare text without an ellipsis, so each run of text gets its own box. */
function wrapLabelText(children: ReactNode) {
  const parts: ReactNode[] = []
  let text = ""
  const flush = () => {
    if (text.trim()) {
      parts.push(
        <span className="min-w-0 truncate" key={`text-${parts.length}`}>
          {text}
        </span>
      )
    }
    text = ""
  }
  for (const child of Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") {
      text += child
    } else {
      flush()
      parts.push(child)
    }
  }
  flush()
  return parts
}

function getContextualIconClassName({
  className,
  defaultClassName,
  useDefaultClassName,
}: {
  className?: string
  defaultClassName: string
  useDefaultClassName: boolean
}) {
  if (!useDefaultClassName) {
    return className
  }

  return [defaultClassName, className].filter(Boolean).join(" ")
}

export type BreadcrumbRootProps = ComponentPropsWithoutRef<"nav"> &
  VariantProps<typeof breadcrumbVariants> & {
    /** Keep the trail on one line and shorten long labels, e.g. in an application header. */
    truncate?: boolean
    ref?: Ref<HTMLElement>
  }

export function Breadcrumb({
  children,
  className,
  ref,
  size: sizeProp,
  appearance: appearanceProp,
  truncate = false,
  "aria-label": ariaLabel = "breadcrumb",
  ...props
}: BreadcrumbRootProps) {
  const { size = "md", appearance } = useUIDefaults(
    "Breadcrumb",
    { size: sizeProp, appearance: appearanceProp },
    breadcrumbVariants
  )
  const styles = breadcrumbVariants({ size, appearance, truncate })

  return (
    <BreadcrumbContext.Provider value={{ size, styles, truncate }}>
      <nav
        aria-label={ariaLabel}
        className={styles.root({ className })}
        ref={ref}
        {...props}
      >
        {children}
      </nav>
    </BreadcrumbContext.Provider>
  )
}

export type BreadcrumbListProps = ComponentPropsWithoutRef<"ol"> & {
  ref?: Ref<HTMLOListElement>
}

Breadcrumb.List = function BreadcrumbList({
  children,
  className,
  ref,
  ...props
}: BreadcrumbListProps) {
  const { styles } = useBreadcrumbContext()

  return (
    <ol className={styles.list({ className })} ref={ref} {...props}>
      {children}
    </ol>
  )
}

export type BreadcrumbItemProps = ComponentPropsWithoutRef<"li"> & {
  ref?: Ref<HTMLLIElement>
}

Breadcrumb.Item = function BreadcrumbItem({
  children,
  className,
  ref,
  ...props
}: BreadcrumbItemProps) {
  const { styles } = useBreadcrumbContext()

  return (
    <li className={styles.item({ className })} ref={ref} {...props}>
      {children}
    </li>
  )
}

type BreadcrumbLinkHref<T extends ElementType> =
  ComponentPropsWithoutRef<T> extends { href?: infer H } ? H : string

export type BreadcrumbLinkProps<T extends ElementType = "a"> = LinkProps<T> & {
  href?: BreadcrumbLinkHref<T>
}

Breadcrumb.Link = function BreadcrumbLink<T extends ElementType = "a">({
  size = "current",
  children,
  className,
  ...props
}: BreadcrumbLinkProps<T>) {
  const { styles, truncate } = useBreadcrumbContext()

  return (
    <Link
      className={styles.link({ className })}
      {...(props as LinkProps<T>)}
      size={size}
    >
      {truncate ? wrapLabelText(children) : children}
    </Link>
  )
}

export type BreadcrumbCurrentLinkProps = ComponentPropsWithoutRef<"span"> & {
  ref?: Ref<HTMLSpanElement>
}

Breadcrumb.CurrentLink = function BreadcrumbCurrentLink({
  children,
  className,
  ref,
  ...props
}: BreadcrumbCurrentLinkProps) {
  const { styles, truncate } = useBreadcrumbContext()

  return (
    <span
      aria-current="page"
      className={styles.currentLink({ className })}
      ref={ref}
      {...props}
    >
      {truncate ? wrapLabelText(children) : children}
    </span>
  )
}

export type BreadcrumbIconProps = IconProps

Breadcrumb.Icon = function BreadcrumbIcon({
  className,
  size,
  ...props
}: BreadcrumbIconProps) {
  const { styles } = useBreadcrumbContext()

  return (
    <IconComponent
      className={styles.icon({
        className: getContextualIconClassName({
          className,
          defaultClassName: styles.iconSize(),
          useDefaultClassName: !size,
        }),
      })}
      size={size}
      {...props}
    />
  )
}

export type BreadcrumbSeparatorProps = ComponentPropsWithoutRef<"li"> & {
  icon?: IconType
  iconProps?: Omit<IconProps, "icon" | "size">
  iconSize?: IconProps["size"]
  ref?: Ref<HTMLLIElement>
}

Breadcrumb.Separator = function BreadcrumbSeparator({
  children,
  className,
  icon = "token-icon-breadcrumb-separator",
  iconProps,
  iconSize,
  ref,
  ...props
}: BreadcrumbSeparatorProps) {
  const { styles } = useBreadcrumbContext()
  const { className: iconClassName, ...restIconProps } = iconProps ?? {}

  return (
    <li
      aria-hidden="true"
      className={styles.separator({ className })}
      ref={ref}
      {...props}
    >
      {children ?? (
        <IconComponent
          className={styles.separatorIcon({
            className: getContextualIconClassName({
              className: iconClassName,
              defaultClassName: styles.separatorIconSize(),
              useDefaultClassName: !iconSize,
            }),
          })}
          icon={icon}
          size={iconSize}
          {...restIconProps}
        />
      )}
    </li>
  )
}

export type BreadcrumbEllipsisProps = ComponentPropsWithoutRef<"li"> & {
  icon?: IconType
  iconProps?: Omit<IconProps, "icon" | "size">
  iconSize?: IconProps["size"]
  ref?: Ref<HTMLLIElement>
}

Breadcrumb.Ellipsis = function BreadcrumbEllipsis({
  children,
  className,
  icon = "token-icon-breadcrumb-ellipsis",
  iconProps,
  iconSize,
  ref,
  ...props
}: BreadcrumbEllipsisProps) {
  const { styles } = useBreadcrumbContext()
  const { className: iconClassName, ...restIconProps } = iconProps ?? {}

  return (
    <li
      aria-hidden="true"
      className={styles.ellipsis({ className })}
      ref={ref}
      role="presentation"
      {...props}
    >
      {children ?? (
        <IconComponent
          className={styles.ellipsisIcon({
            className: getContextualIconClassName({
              className: iconClassName,
              defaultClassName: styles.ellipsisIconSize(),
              useDefaultClassName: !iconSize,
            }),
          })}
          icon={icon}
          size={iconSize}
          {...restIconProps}
        />
      )}
    </li>
  )
}

export type BreadcrumbSelectProps = Omit<
  SelectProps,
  "children" | "multiple" | "size"
> & {
  /** Accessible name of the switch, e.g. "Company". */
  label: string
  placeholder?: string
}

// Select's type scale runs one step larger, so options keep the trail's text size.
const selectSizes = { sm: "xs", md: "sm", lg: "md" } as const

/** A level the user can switch in place, e.g. the tenant or company. Render it inside `Breadcrumb.Item`. */
Breadcrumb.Select = function BreadcrumbSelect({
  className,
  items,
  label,
  placeholder,
  ...props
}: BreadcrumbSelectProps) {
  const { size, styles } = useBreadcrumbContext()

  return (
    <Select
      {...props}
      className={styles.select({ className })}
      items={items}
      size={selectSizes[size]}
    >
      <Select.Label className="sr-only">{label}</Select.Label>
      <Select.Control className="w-auto min-w-0">
        <Select.Trigger
          appearance="ghost"
          className={styles.selectTrigger()}
          iconSize="xs"
        >
          <Select.ValueIcon className={styles.selectIcon()} />
          <Select.ValueText
            className={styles.selectValue()}
            placeholder={placeholder}
          />
        </Select.Trigger>
      </Select.Control>
      <Select.Positioner>
        <Select.Content>
          {items.map((item) => (
            <Select.Item item={item} key={item.value} />
          ))}
        </Select.Content>
      </Select.Positioner>
    </Select>
  )
}

export type {
  BreadcrumbSwitcherChildLevel,
  BreadcrumbSwitcherLevel,
  BreadcrumbSwitcherOption,
} from "../internal/molecules/breadcrumb-switcher"
export type BreadcrumbSwitcherProps = Omit<SwitcherProps, "size">

/**
 * Two dependent levels behind one button, e.g. the tenant and its company.
 * Render it inside `Breadcrumb.Item`.
 */
Breadcrumb.Switcher = function BreadcrumbSwitcherPart(
  props: BreadcrumbSwitcherProps
) {
  const { size } = useBreadcrumbContext()
  return <BreadcrumbSwitcher {...props} size={size} />
}

export type BreadcrumbOverflowProps = ComponentPropsWithoutRef<"li"> & {
  /** Accessible name of the button. Falls back to the message catalog. */
  label?: string
  icon?: IconType
  iconSize?: IconProps["size"]
  ref?: Ref<HTMLLIElement>
}

/** Collapsed levels behind a button. Pass the hidden `Breadcrumb.Item`s as children. */
Breadcrumb.Overflow = function BreadcrumbOverflow({
  children,
  className,
  icon = "token-icon-breadcrumb-ellipsis",
  iconSize,
  label,
  ref,
  ...props
}: BreadcrumbOverflowProps) {
  const { styles } = useBreadcrumbContext()
  const messages = useUiMessages()
  const [open, setOpen] = useState(false)
  const name = label ?? messages.breadcrumb.showHidden

  return (
    <li className={styles.item({ className })} ref={ref} {...props}>
      <Popover
        onOpenChange={(details) => setOpen(details.open)}
        open={open}
        placement="bottom-start"
        size="sm"
      >
        <Popover.Trigger
          aria-label={name}
          className={styles.overflowTrigger()}
          unstyled
        >
          <IconComponent icon={icon} size={iconSize ?? "current"} />
        </Popover.Trigger>
        <Popover.Positioner>
          <Popover.Content
            aria-label={name}
            onClick={(event) => {
              if ((event.target as Element).closest("a")) {
                setOpen(false)
              }
            }}
          >
            <ol className={styles.overflowList()}>{children}</ol>
          </Popover.Content>
        </Popover.Positioner>
      </Popover>
    </li>
  )
}

// Keep native TypeScript declarations from hiding siblings behind a Root export alias.
Breadcrumb.Root = Breadcrumb satisfies typeof Breadcrumb
Breadcrumb.displayName = "Breadcrumb"
