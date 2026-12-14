/**
 * Table — @techsio/ui-kit organism.
 *
 * @component Table
 * @componentVersion v2.0.0
 * @skill table-usage
 * @changelog libs/ui/stories/changelog/changelog.stories.tsx
 *
 * Versioning is enforced at commit by scripts/check-skill-sync.mjs: @componentVersion must match
 * the table-usage skill's component_version and a changelog entry. Bump all three together.
 */
import {
  type ComponentPropsWithoutRef,
  createContext,
  type Ref,
  useContext,
} from "react"
import type { VariantProps } from "tailwind-variants"

import { useUIDefaults } from "../theme/ui-provider"
import { tv } from "../utils"

const tableVariants = tv({
  slots: {
    root: ["isolate w-full border-collapse", "bg-table-bg text-table-fg"],
    caption: ["text-table-caption-fg", "text-start font-table-caption"],
    header: ["bg-table-header-bg", "font-table-header text-table-header-fg"],
    body: "",
    footer: ["bg-table-footer-bg", "font-table-footer text-table-footer-fg"],
    row: [
      "group",
      "border-b-(length:--border-table-width) border-table-border",
      /* Selection is a filled brand colour, so the row's text and any
       * currentColor glyphs inside it invert with it. */
      "data-[selected=true]:bg-table-row-bg-selected",
      "data-[selected=true]:text-table-row-fg-selected",
      "transition-colors duration-200 motion-reduce:transition-none",
    ],
    /* `numeric` states that a value *is* a number; `data-align` is a pure
     * presentation choice. Set one or the other — combining `numeric` with a
     * conflicting `data-align` leaves the winner up to stylesheet order. */
    columnHeader: [
      "text-start data-[numeric=true]:text-end",
      "data-[align=center]:text-center data-[align=start]:text-start data-[align=end]:text-end",
      "font-table-header",
    ],
    cell: [
      "text-start data-[numeric=true]:text-end",
      "data-[align=center]:text-center data-[align=start]:text-start data-[align=end]:text-end",
    ],
  },
  variants: {
    appearance: {
      line: {
        root: "",
        row: "border-b-(length:--border-table-width) border-table-border",
      },
      outline: {
        root: "border-(length:--border-table-width) rounded-table border-table-border shadow-table-outline",
      },
      striped: {
        row: "table-row-striped odd:bg-table-row-striped-primary even:bg-table-row-striped-secondary",
      },
    },
    interactive: {
      true: {
        row: [
          "table-row-interactive cursor-pointer hover:bg-table-row-bg-hover",
          "focus-visible:outline-(style:--default-ring-style) focus-visible:outline-(length:--default-ring-width)",
          "focus-visible:-outline-offset-(length:--default-ring-width) focus-visible:outline-table-ring",
        ],
      },
    },
    size: {
      sm: {
        cell: "p-table-cell-sm text-table-sm",
        columnHeader: "p-table-cell-sm text-table-sm",
        caption: "p-table-caption-sm text-table-caption-sm",
      },
      md: {
        cell: "p-table-cell-md text-table-md",
        columnHeader: "p-table-cell-md text-table-md",
        caption: "p-table-caption-md text-table-caption-md",
      },
      lg: {
        cell: "p-table-cell-lg text-table-lg",
        columnHeader: "p-table-cell-lg text-table-lg",
        caption: "p-table-caption-lg text-table-caption-lg",
      },
    },
    stickyHeader: {
      true: {
        columnHeader: "sticky top-0 z-10 bg-table-header-bg",
      },
    },
    stickyFirstColumn: {
      true: {
        columnHeader: [
          "first:sticky first:inset-s-0 first:z-20",
          "bg-table-header-bg",
        ],
        cell: [
          "first:sticky first:inset-s-0 first:z-10",
          /* The sticky cell paints its own background to stay opaque over
           * scrolled content, which would otherwise hide the row's selected
           * fill behind it — mirror that state here via the row's `group`. */
          "first:table-frozen-cell",
        ],
      },
    },
    showColumnBorder: {
      true: {
        columnHeader:
          "border-e-(length:--border-table-width) border-table-border",
        cell: "border-e-(length:--border-table-width) border-table-border",
      },
    },
    captionPlacement: {
      top: {
        caption: "caption-top",
      },
      bottom: {
        caption: "caption-bottom",
      },
    },
  },
  defaultVariants: {
    appearance: "line",
    size: "md",
    interactive: false,
    stickyHeader: false,
    stickyFirstColumn: false,
    showColumnBorder: false,
    captionPlacement: "top",
  },
})

// Context for sharing state between sub-components
type TableContextValue = {
  appearance?: "line" | "outline" | "striped"
  size?: "sm" | "md" | "lg"
  interactive?: boolean
  stickyHeader?: boolean
  stickyFirstColumn?: boolean
  showColumnBorder?: boolean
  captionPlacement?: "top" | "bottom"
  styles: ReturnType<typeof tableVariants>
}

const TableContext = createContext<TableContextValue | null>(null)

function useTableContext() {
  const context = useContext(TableContext)
  if (!context) {
    throw new Error("Table components must be used within Table")
  }
  return context
}

// Root component
interface TableProps
  extends
    VariantProps<typeof tableVariants>,
    ComponentPropsWithoutRef<"table"> {
  ref?: Ref<HTMLTableElement>
}

export function Table({
  appearance: appearanceProp,
  size: sizeProp,
  interactive,
  stickyHeader,
  stickyFirstColumn,
  showColumnBorder,
  captionPlacement,
  children,
  ref,
  className,
  ...props
}: TableProps) {
  const { size, appearance } = useUIDefaults(
    "Table",
    { size: sizeProp, appearance: appearanceProp },
    tableVariants
  )
  const styles = tableVariants({
    appearance,
    size,
    interactive,
    stickyHeader,
    stickyFirstColumn,
    showColumnBorder,
    captionPlacement,
  })

  return (
    <TableContext.Provider
      value={{
        appearance,
        size,
        interactive,
        stickyHeader,
        stickyFirstColumn,
        showColumnBorder,
        captionPlacement,
        styles,
      }}
    >
      <table className={styles.root({ className })} ref={ref} {...props}>
        {children}
      </table>
    </TableContext.Provider>
  )
}

// Caption component
interface TableCaptionProps extends ComponentPropsWithoutRef<"caption"> {
  ref?: Ref<HTMLTableCaptionElement>
}

Table.Caption = function TableCaption({
  children,
  ref,
  className,
  ...props
}: TableCaptionProps) {
  const { styles } = useTableContext()

  return (
    <caption className={styles.caption({ className })} ref={ref} {...props}>
      {children}
    </caption>
  )
}

// Header component
interface TableHeaderProps extends ComponentPropsWithoutRef<"thead"> {
  ref?: Ref<HTMLTableSectionElement>
}

Table.Header = function TableHeader({
  children,
  ref,
  className,
  ...props
}: TableHeaderProps) {
  const { styles } = useTableContext()

  return (
    <thead className={styles.header({ className })} ref={ref} {...props}>
      {children}
    </thead>
  )
}

// Body component
interface TableBodyProps extends ComponentPropsWithoutRef<"tbody"> {
  ref?: Ref<HTMLTableSectionElement>
}

Table.Body = function TableBody({
  children,
  ref,
  className,
  ...props
}: TableBodyProps) {
  const { styles } = useTableContext()

  return (
    <tbody className={styles.body({ className })} ref={ref} {...props}>
      {children}
    </tbody>
  )
}

// Footer component
interface TableFooterProps extends ComponentPropsWithoutRef<"tfoot"> {
  ref?: Ref<HTMLTableSectionElement>
}

Table.Footer = function TableFooter({
  children,
  ref,
  className,
  ...props
}: TableFooterProps) {
  const { styles } = useTableContext()

  return (
    <tfoot className={styles.footer({ className })} ref={ref} {...props}>
      {children}
    </tfoot>
  )
}

// Row component
interface TableRowProps extends ComponentPropsWithoutRef<"tr"> {
  ref?: Ref<HTMLTableRowElement>
  selected?: boolean
}

Table.Row = function TableRow({
  children,
  ref,
  className,
  selected,
  onClick,
  onKeyDown,
  tabIndex,
  ...props
}: TableRowProps) {
  const { styles, interactive } = useTableContext()
  const actionable = Boolean(interactive && onClick)

  return (
    <tr
      aria-selected={selected}
      className={styles.row({ className })}
      data-selected={selected}
      onClick={onClick}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (
          !event.defaultPrevented &&
          actionable &&
          event.target === event.currentTarget &&
          (event.key === "Enter" || event.key === " ")
        ) {
          event.preventDefault()
          event.currentTarget.click()
        }
      }}
      ref={ref}
      tabIndex={tabIndex ?? (actionable ? 0 : undefined)}
      {...props}
    >
      {children}
    </tr>
  )
}

/**
 * Horizontal alignment of a header or body cell. Typed so a misspelling like
 * `"centre"` fails the build instead of silently rendering unaligned — passing
 * `data-align` through the prop spread still works for existing call sites.
 */
export type TableAlign = "start" | "center" | "end"

// ColumnHeader component
// `align` is a deprecated HTML attribute typed as a bare string on th/td;
// omitting it lets the typed prop above take the name.
type TableColumnHeaderProps = Omit<ComponentPropsWithoutRef<"th">, "align"> & {
  ref?: Ref<HTMLTableCellElement>
  numeric?: boolean
  align?: TableAlign
}

Table.ColumnHeader = function TableColumnHeader({
  children,
  ref,
  className,
  numeric,
  align,
  ...props
}: TableColumnHeaderProps) {
  const { styles } = useTableContext()

  return (
    <th
      className={styles.columnHeader({ className })}
      data-align={align}
      data-numeric={numeric}
      ref={ref}
      scope="col"
      {...props}
    >
      {children}
    </th>
  )
}

// Cell component
type TableCellProps = Omit<ComponentPropsWithoutRef<"td">, "align"> & {
  ref?: Ref<HTMLTableCellElement>
  numeric?: boolean
  align?: TableAlign
}

Table.Cell = function TableCell({
  children,
  ref,
  className,
  numeric,
  align,
  ...props
}: TableCellProps) {
  const { styles, stickyFirstColumn } = useTableContext()

  return (
    <td
      className={styles.cell({ className, stickyFirstColumn })}
      data-align={align}
      data-numeric={numeric}
      ref={ref}
      {...props}
    >
      {children}
    </td>
  )
}

// Display name
Table.displayName = "Table"
