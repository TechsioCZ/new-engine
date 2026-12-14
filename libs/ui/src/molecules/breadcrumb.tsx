/**
 * Breadcrumb — @techsio/ui-kit molecule.
 *
 * @component Breadcrumb
 * @componentVersion v2.0.0
 * @skill breadcrumb-usage
 * @changelog libs/ui/stories/changelog/changelog.stories.tsx
 *
 * Versioning is enforced at commit by scripts/check-skill-sync.mjs: @componentVersion must match
 * the breadcrumb-usage skill's component_version and a changelog entry. Bump all three together.
 */
import { createContext, useContext } from "react"
import type { ComponentPropsWithoutRef, ElementType, Ref } from "react"
import type { VariantProps } from "tailwind-variants"

import { Icon as IconComponent } from "../atoms/icon"
import type { IconProps, IconType } from "../atoms/icon"
import { Link } from "../atoms/link"
import type { LinkProps } from "../atoms/link"
import { useUIDefaults } from "../theme/ui-provider"
import { tv } from "../utils"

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
  },
  variants: {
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
    ref?: Ref<HTMLElement>
  }

export function Breadcrumb({
  children,
  className,
  ref,
  size: sizeProp,
  appearance: appearanceProp,
  "aria-label": ariaLabel = "breadcrumb",
  ...props
}: BreadcrumbRootProps) {
  const { size, appearance } = useUIDefaults(
    "Breadcrumb",
    { size: sizeProp, appearance: appearanceProp },
    breadcrumbVariants
  )
  const styles = breadcrumbVariants({ size, appearance })

  return (
    <BreadcrumbContext.Provider value={{ styles }}>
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
  const { styles } = useBreadcrumbContext()

  return (
    <Link
      className={styles.link({ className })}
      {...(props as LinkProps<T>)}
      size={size}
    >
      {children}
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
  const { styles } = useBreadcrumbContext()

  return (
    <span
      aria-current="page"
      className={styles.currentLink({ className })}
      ref={ref}
      {...props}
    >
      {children}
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

// Keep native TypeScript declarations from hiding siblings behind a Root export alias.
Breadcrumb.Root = Breadcrumb satisfies typeof Breadcrumb
Breadcrumb.displayName = "Breadcrumb"
