/**
 * Breadcrumb — @techsio/ui-kit template.
 *
 * @component Breadcrumb
 * @componentVersion v2.1.0
 * @skill breadcrumb-usage
 * @changelog libs/ui/stories/changelog/changelog.stories.tsx
 *
 * Versioning is enforced at commit by scripts/check-skill-sync.mjs: @componentVersion must match
 * the breadcrumb-usage skill's component_version and a changelog entry. Bump all three together.
 */
import { Fragment } from "react"
import type { ElementType, ReactElement, ReactNode, Ref } from "react"

import type { IconProps, IconType } from "../atoms/icon"
import { Breadcrumb } from "../molecules/breadcrumb"
import type {
  BreadcrumbLinkProps,
  BreadcrumbRootProps,
} from "../molecules/breadcrumb"

export type BreadcrumbTemplateLinkProps<T extends ElementType> = Omit<
  BreadcrumbLinkProps<T>,
  "as" | "href" | "children" | "className"
>

type BreadcrumbTemplateRenderLinkProps = BreadcrumbLinkProps<ElementType>

const BreadcrumbTemplateLink = Breadcrumb.Link as (
  props: BreadcrumbTemplateRenderLinkProps
) => ReactElement

export type BreadcrumbTemplateItem = {
  label: ReactNode
  href?: string
  icon?: IconType
  iconSize?: IconProps["size"]
  separatorIcon?: IconType
  separatorIconSize?: IconProps["size"]
  isCurrent?: boolean
  value?: string
}

export type BreadcrumbTemplateProps<T extends ElementType = "a"> = Omit<
  BreadcrumbRootProps,
  "children" | "ref"
> & {
  items: BreadcrumbTemplateItem[]
  maxItems?: number
  linkAs?: T
  linkProps?: BreadcrumbTemplateLinkProps<T>
  separator?: ReactNode
  separatorIcon?: IconType
  iconSize?: IconProps["size"]
  separatorIconSize?: IconProps["size"]
  ellipsisIconSize?: IconProps["size"]
  ref?: Ref<HTMLElement>
}

type BreadcrumbDisplayItem =
  | BreadcrumbTemplateItem
  | { hidden: BreadcrumbTemplateItem[] }

const isOverflow = (
  item: BreadcrumbDisplayItem
): item is { hidden: BreadcrumbTemplateItem[] } => "hidden" in item

function getDisplayItems(
  items: BreadcrumbTemplateItem[],
  maxItems: number
): BreadcrumbDisplayItem[] {
  if (maxItems <= 0 || items.length <= maxItems) {
    return items
  }

  if (maxItems === 1) {
    const lastItem = items.at(-1)
    return lastItem ? [lastItem] : []
  }

  const firstItem = items[0]
  return firstItem
    ? [
        firstItem,
        { hidden: items.slice(1, -(maxItems - 1)) },
        ...items.slice(-(maxItems - 1)),
      ]
    : []
}

function getItemKey(item: BreadcrumbDisplayItem, index: number) {
  if (isOverflow(item)) {
    return `overflow-${index}`
  }

  return item.value ?? `${index}-${String(item.label)}`
}

export function BreadcrumbTemplate<T extends ElementType = "a">({
  items,
  maxItems = 0,
  linkAs,
  linkProps,
  separator,
  separatorIcon = "token-icon-breadcrumb-separator",
  iconSize,
  separatorIconSize,
  ellipsisIconSize,
  ref,
  ...breadcrumbProps
}: BreadcrumbTemplateProps<T>) {
  const explicitCurrentIndex = items.findIndex((item) => item.isCurrent)
  // A breadcrumb describes the path *to* the current page, never its descendants.
  // Trim before collapsing, otherwise a hidden current ancestor becomes a false
  // current descendant (and two different pages can be announced as current).
  const pathItems =
    explicitCurrentIndex === -1
      ? items
      : items.slice(0, explicitCurrentIndex + 1)
  const itemLimit = Number.isFinite(maxItems)
    ? Math.max(0, Math.floor(maxItems))
    : 0
  const displayItems = getDisplayItems(pathItems, itemLimit)
  const hasExplicitCurrent = displayItems.some(
    (item) => !isOverflow(item) && item.isCurrent
  )

  const renderContent = (item: BreadcrumbTemplateItem) => (
    <>
      {item.icon && (
        <Breadcrumb.Icon icon={item.icon} size={item.iconSize ?? iconSize} />
      )}
      <span
        className={
          breadcrumbProps.truncate
            ? "min-w-0 truncate"
            : "wrap-anywhere min-w-0"
        }
      >
        {item.label}
      </span>
    </>
  )
  const renderLink = (item: BreadcrumbTemplateItem) => (
    <BreadcrumbTemplateLink
      {...(linkProps as BreadcrumbTemplateLinkProps<ElementType> | undefined)}
      as={linkAs}
      href={item.href || "#"}
    >
      {renderContent(item)}
    </BreadcrumbTemplateLink>
  )

  return (
    <Breadcrumb ref={ref} {...breadcrumbProps}>
      <Breadcrumb.List>
        {displayItems.map((item, index) => {
          const isLastItem = index === displayItems.length - 1

          if (isOverflow(item)) {
            return (
              <Fragment key={getItemKey(item, index)}>
                <Breadcrumb.Overflow iconSize={ellipsisIconSize}>
                  {item.hidden.map((hiddenItem, hiddenIndex) => (
                    <Breadcrumb.Item key={getItemKey(hiddenItem, hiddenIndex)}>
                      {renderLink(hiddenItem)}
                    </Breadcrumb.Item>
                  ))}
                </Breadcrumb.Overflow>
                {!isLastItem && (
                  <Breadcrumb.Separator
                    icon={separatorIcon}
                    iconSize={separatorIconSize}
                  >
                    {separator}
                  </Breadcrumb.Separator>
                )}
              </Fragment>
            )
          }

          const isCurrent = hasExplicitCurrent ? item.isCurrent : isLastItem

          return (
            <Fragment key={getItemKey(item, index)}>
              <Breadcrumb.Item>
                {isCurrent ? (
                  <Breadcrumb.CurrentLink>
                    {renderContent(item)}
                  </Breadcrumb.CurrentLink>
                ) : (
                  renderLink(item)
                )}
              </Breadcrumb.Item>

              {!isLastItem && (
                <Breadcrumb.Separator
                  icon={item.separatorIcon ?? separatorIcon}
                  iconSize={item.separatorIconSize ?? separatorIconSize}
                >
                  {separator}
                </Breadcrumb.Separator>
              )}
            </Fragment>
          )
        })}
      </Breadcrumb.List>
    </Breadcrumb>
  )
}
