import type { ReactNode } from "react";
import {
  workspaceShellClassNames,
  workspaceSidebarClassNames,
  workspaceSidebarItemStyle,
} from "./AcceleratorWorkspaceTokens";

type SidebarItem = {
  active?: boolean;
  count?: ReactNode;
  href?: string;
  icon?: ReactNode;
  label: ReactNode;
  onClick?: () => void;
  variant?: "default" | "sub";
};

export function AcceleratorWorkspaceReferenceSidebar({
  footer = null,
  groups,
  icon,
  presentation = "desktop",
  showHeader = true,
  subtitle,
  title,
}: {
  footer?: ReactNode;
  groups: readonly { items: readonly SidebarItem[]; label: ReactNode }[];
  icon?: ReactNode;
  presentation?: "desktop" | "drawer";
  showHeader?: boolean;
  subtitle?: ReactNode;
  title: ReactNode;
}) {
  const shellClassName = presentation === "drawer"
    ? workspaceSidebarClassNames.drawerShell
    : `${workspaceSidebarClassNames.shell} ${workspaceShellClassNames.dividerBorder}`;

  return (
    <aside className={shellClassName}>
      {showHeader ? (
        <div className={workspaceSidebarClassNames.header}>
          {icon ? <span className={workspaceSidebarClassNames.headerIcon}>{icon}</span> : null}
          <div className={workspaceSidebarClassNames.headerText}>
            <div className={workspaceSidebarClassNames.title}>{title}</div>
            {subtitle ? <div className={workspaceSidebarClassNames.subtitle}>{subtitle}</div> : null}
          </div>
        </div>
      ) : null}
      <div className={workspaceSidebarClassNames.groups}>
        {groups.map((group, groupIndex) => (
          <AcceleratorWorkspaceSidebarGroup key={groupIndex} items={group.items} label={group.label} />
        ))}
      </div>
      {footer ? <div className={workspaceSidebarClassNames.footer}>{footer}</div> : null}
    </aside>
  );
}

export function AcceleratorWorkspaceSidebarGroup({
  items,
  label,
}: {
  items: readonly SidebarItem[];
  label: ReactNode;
}) {
  return (
    <div>
      <div className={workspaceSidebarClassNames.groupLabel}>{label}</div>
      <div className={workspaceSidebarClassNames.groupGrid}>
        {items.map((item, itemIndex) => (
          item.href ? (
            <a
              className={item.variant === "sub" ? workspaceSidebarClassNames.subItem : workspaceSidebarClassNames.item}
              href={item.href}
              key={itemIndex}
              style={workspaceSidebarRenderedItemStyle(item)}
            >
              {item.icon ? <span className={item.variant === "sub" ? workspaceSidebarClassNames.subItemIcon : workspaceSidebarClassNames.itemIcon}>{item.icon}</span> : null}
              <span className={workspaceSidebarClassNames.itemLabel}>{item.label}</span>
              {item.count ? <span className={workspaceSidebarClassNames.count}>{item.count}</span> : null}
            </a>
          ) : (
            <button
              className={item.variant === "sub" ? workspaceSidebarClassNames.subItem : workspaceSidebarClassNames.item}
              key={itemIndex}
              onClick={item.onClick}
              style={workspaceSidebarRenderedItemStyle(item)}
              type="button"
            >
              {item.icon ? <span className={item.variant === "sub" ? workspaceSidebarClassNames.subItemIcon : workspaceSidebarClassNames.itemIcon}>{item.icon}</span> : null}
              <span className={workspaceSidebarClassNames.itemLabel}>{item.label}</span>
              {item.count ? <span className={workspaceSidebarClassNames.count}>{item.count}</span> : null}
            </button>
          )
        ))}
      </div>
    </div>
  );
}

function workspaceSidebarRenderedItemStyle(item: SidebarItem) {
  return {
    ...workspaceSidebarItemStyle(item.active),
    marginLeft: item.variant === "sub" ? 28 : undefined,
  };
}

export function AcceleratorWorkspaceSidebarNote({
  children,
  icon,
  label,
}: {
  children: ReactNode;
  icon?: ReactNode;
  label: ReactNode;
}) {
  return (
    <div className={workspaceSidebarClassNames.note}>
      <div className={workspaceSidebarClassNames.noteHeader}>
        {icon}
        {label}
      </div>
      <div className={workspaceSidebarClassNames.noteBody}>{children}</div>
    </div>
  );
}
