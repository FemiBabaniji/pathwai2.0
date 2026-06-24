import type { CSSProperties, KeyboardEventHandler, MouseEventHandler, ReactNode } from "react";
import {
  workspaceShellClassNames,
  workspaceTableCellStyle,
  workspaceTableClassNames,
  workspaceTableColumnStyle,
  workspaceTableEntityToneStyles,
  workspaceTableInitialsToneStyles,
  workspaceTableRowStyle,
  workspaceTableRootStyle,
} from "./AcceleratorWorkspaceTokens";

export type AcceleratorWorkspaceTableColumn = {
  align?: "left" | "right" | "center";
  key: string;
  label?: ReactNode;
  width?: string;
};

export type AcceleratorWorkspaceTableTone = "accent" | "default" | "success" | "info";

function alignClass(align: AcceleratorWorkspaceTableColumn["align"]) {
  if (align === "right") return "text-right";
  if (align === "center") return "text-center";
  return "text-left";
}

export function AcceleratorWorkspaceTable({
  children,
  className = "",
  columns,
  emptyState = null,
  minWidth = "760px",
  mobileContent = null,
}: {
  children: ReactNode;
  className?: string;
  columns: readonly AcceleratorWorkspaceTableColumn[];
  emptyState?: ReactNode;
  minWidth?: string;
  mobileContent?: ReactNode;
}) {
  return (
    <div className={`${workspaceTableClassNames.shell} ${workspaceShellClassNames.pageSurface} ${workspaceShellClassNames.contentInset} ${className}`}>
      {emptyState ? (
        emptyState
      ) : (
        <>
          {mobileContent}
          <div className={mobileContent ? `${workspaceTableClassNames.scroller} hidden sm:block` : workspaceTableClassNames.scroller}>
            <table className={workspaceTableClassNames.table} style={workspaceTableRootStyle(minWidth)}>
              <colgroup>
                {columns.map((column) => (
                  <col key={column.key} style={workspaceTableColumnStyle(column.width)} />
                ))}
              </colgroup>
              <thead>
                <tr className={`${workspaceTableClassNames.theadRow} ${workspaceShellClassNames.pageSurface}`}>
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      className={`${workspaceTableClassNames.headerCell} ${alignClass(column.align)}`}
                    >
                      {column.label ?? ""}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>{children}</tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export function AcceleratorWorkspaceTableRow({
  children,
  className = "",
  onClick,
  onKeyDown,
  selected = false,
  style,
  tabIndex,
}: {
  children: ReactNode;
  className?: string;
  onClick?: MouseEventHandler<HTMLTableRowElement>;
  onKeyDown?: KeyboardEventHandler<HTMLTableRowElement>;
  selected?: boolean;
  style?: CSSProperties;
  tabIndex?: number;
}) {
  return (
    <tr
      className={`${workspaceTableClassNames.row} ${onClick ? workspaceTableClassNames.rowAction : ""} ${className}`}
      onClick={onClick}
      onKeyDown={onKeyDown}
      role={onClick ? "button" : undefined}
      style={workspaceTableRowStyle({ selected, style })}
      tabIndex={tabIndex}
    >
      {children}
    </tr>
  );
}

export function AcceleratorWorkspaceTableCell({
  align = "left",
  children,
  className = "",
  selectedAccent = false,
  style,
}: {
  align?: "left" | "right" | "center";
  children: ReactNode;
  className?: string;
  selectedAccent?: boolean;
  style?: CSSProperties;
}) {
  return (
    <td
      className={`${workspaceTableClassNames.cell} ${alignClass(align)} ${className}`}
      style={workspaceTableCellStyle({ selectedAccent, style })}
    >
      {children}
    </td>
  );
}

export function AcceleratorWorkspaceTableEmptyState({
  children,
}: {
  children: ReactNode;
}) {
  return <div className={workspaceTableClassNames.emptyState}>{children}</div>;
}

export function AcceleratorWorkspaceTableNoticeRow({
  children,
  colSpan,
}: {
  children: ReactNode;
  colSpan: number;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className={workspaceTableClassNames.noticeCell}>
        {children}
      </td>
    </tr>
  );
}

export function AcceleratorWorkspaceTableIconTile({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: AcceleratorWorkspaceTableTone;
}) {
  return (
    <span
      className={workspaceTableClassNames.iconTile}
      style={workspaceTableEntityToneStyles[tone]}
    >
      {children}
    </span>
  );
}

export function AcceleratorWorkspaceTableInitialsBadge({
  children,
  tone = "accent",
}: {
  children: ReactNode;
  tone?: AcceleratorWorkspaceTableTone;
}) {
  return (
    <span
      className={workspaceTableClassNames.initialsBadge}
      style={workspaceTableInitialsToneStyles[tone]}
    >
      {children}
    </span>
  );
}

export function AcceleratorWorkspaceTableEntity({
  icon,
  subtitle,
  title,
}: {
  icon?: ReactNode;
  subtitle?: ReactNode;
  title: ReactNode;
}) {
  return (
    <div className={workspaceTableClassNames.entityShell}>
      {icon}
      <div className={workspaceTableClassNames.entityInner}>
        <div className={workspaceTableClassNames.entityTitle}>{title}</div>
        {subtitle ? (
          <div className={workspaceTableClassNames.entitySubtitle}>{subtitle}</div>
        ) : null}
      </div>
    </div>
  );
}

export function AcceleratorWorkspaceTableInlineEntity({
  icon,
  label,
}: {
  icon?: ReactNode;
  label: ReactNode;
}) {
  return (
    <div className={workspaceTableClassNames.inlineEntityShell}>
      {icon}
      <span className={workspaceTableClassNames.inlineEntityLabel}>{label}</span>
    </div>
  );
}

export function AcceleratorWorkspaceTableValue({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: "mono" | "muted";
}) {
  const className =
    tone === "mono"
      ? workspaceTableClassNames.valueMono
      : workspaceTableClassNames.valueMuted;

  return <span className={className}>{children}</span>;
}

export function AcceleratorWorkspaceTableLink({
  children,
  href,
  tone = "muted",
}: {
  children: ReactNode;
  href: string;
  tone?: "mono" | "muted";
}) {
  const className =
    tone === "mono"
      ? workspaceTableClassNames.linkMono
      : workspaceTableClassNames.linkMuted;

  return <a className={className} href={href}>{children}</a>;
}
