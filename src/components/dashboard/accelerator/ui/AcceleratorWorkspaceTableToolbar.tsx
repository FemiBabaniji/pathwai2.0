import type { InputHTMLAttributes, ReactNode } from "react";
import { ChevronDown, Search } from "lucide-react";
import {
  workspaceShellClassNames,
  workspaceTableFilterButtonCountStyle,
  workspaceTableFilterButtonStyle,
  workspaceTableFilterCountStyle,
  workspaceTableFilterTabStyle,
  workspaceTableToolbarClassNames,
} from "./AcceleratorWorkspaceTokens";

export type AcceleratorWorkspaceTableFilterTab<T extends string> = {
  count?: number | string;
  icon?: ReactNode;
  id: T;
  label: ReactNode;
};

export function AcceleratorWorkspaceTableToolbar({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`${workspaceTableToolbarClassNames.shell} ${workspaceShellClassNames.dividerBorder} ${workspaceShellClassNames.pageSurface} ${workspaceShellClassNames.contentInset} ${className}`}>
      {children}
    </div>
  );
}

export function AcceleratorWorkspaceTableControls<T extends string>({
  actions = null,
  activeFilterId,
  children = null,
  filters,
  onFilterChange,
  onSearchChange,
  searchPlaceholder,
  searchValue,
}: {
  actions?: ReactNode;
  activeFilterId?: T;
  children?: ReactNode;
  filters?: readonly AcceleratorWorkspaceTableFilterTab<T>[];
  onFilterChange?: (id: T) => void;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchValue?: string;
}) {
  return (
    <AcceleratorWorkspaceTableToolbar>
      {filters && activeFilterId && onFilterChange ? (
        <AcceleratorWorkspaceTableFilterTabs<T>
          activeId={activeFilterId}
          items={filters}
          onChange={onFilterChange}
        />
      ) : null}
      {children}
      <div className={workspaceTableToolbarClassNames.actions}>
        {onSearchChange ? (
          <AcceleratorWorkspaceTableSearchField
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={searchPlaceholder}
            value={searchValue ?? ""}
          />
        ) : null}
        {actions}
      </div>
    </AcceleratorWorkspaceTableToolbar>
  );
}

export function AcceleratorWorkspaceTableFilterTabs<T extends string>({
  activeId,
  items,
  onChange,
}: {
  activeId: T;
  items: readonly AcceleratorWorkspaceTableFilterTab<T>[];
  onChange: (id: T) => void;
}) {
  return (
    <div className={workspaceTableToolbarClassNames.filterShell}>
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(item.id)}
            className={workspaceTableToolbarClassNames.filterTab}
            style={workspaceTableFilterTabStyle(active)}
          >
            {item.icon ? <span className={workspaceTableToolbarClassNames.filterIcon}>{item.icon}</span> : null}
            <span>{item.label}</span>
            {item.count === undefined ? null : (
              <span className={workspaceTableToolbarClassNames.filterCount} style={workspaceTableFilterCountStyle(active)}>
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function AcceleratorWorkspaceTableFilterButton({
  active = false,
  label,
  onClick,
  value,
}: {
  active?: boolean;
  label: string;
  onClick: () => void;
  value: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={workspaceTableToolbarClassNames.filterButton}
      style={workspaceTableFilterButtonStyle(active)}
    >
      <span>{label}</span>
      <span className={workspaceTableToolbarClassNames.filterCount} style={workspaceTableFilterButtonCountStyle(active)}>
        {value}
      </span>
      <ChevronDown className={workspaceTableToolbarClassNames.filterButtonChevron} strokeWidth={1.7} />
    </button>
  );
}

export function AcceleratorWorkspaceTableFilterGroup({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className={workspaceTableToolbarClassNames.filterGroup}>
      {children}
    </div>
  );
}

export function AcceleratorWorkspaceTableSearchField({
  className = "",
  shellClassName = "",
  style,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  shellClassName?: string;
}) {
  return (
    <label className={`${workspaceTableToolbarClassNames.searchShell} ${shellClassName}`}>
      <Search className={workspaceTableToolbarClassNames.searchIcon} strokeWidth={1.9} />
      <input
        {...props}
        className={`${workspaceTableToolbarClassNames.searchInput} ${className}`}
        style={style}
      />
    </label>
  );
}

export function AcceleratorWorkspaceTableIconButton({
  active = false,
  children,
  onClick,
  title,
}: {
  active?: boolean;
  children: ReactNode;
  onClick: () => void;
  title: string;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={workspaceTableToolbarClassNames.iconButton}
      style={workspaceTableFilterButtonStyle(active)}
    >
      {children}
    </button>
  );
}
