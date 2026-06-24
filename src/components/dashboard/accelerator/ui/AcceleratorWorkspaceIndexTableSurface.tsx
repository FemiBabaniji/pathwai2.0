import type { ReactNode } from "react";
import type { AcceleratorWorkspaceIndexTableSurfaceModel } from "@/lib/accelerator/workspace-index-primitives";
import { AcceleratorWorkspaceTableControls } from "./AcceleratorWorkspaceTableToolbar";
import { AcceleratorWorkspaceActionButton } from "./AcceleratorWorkspaceButtons";
import { AcceleratorWorkspaceEntityDataTable } from "./AcceleratorWorkspaceEntityDataTable";
import { AcceleratorWorkspaceNotice } from "./AcceleratorWorkspaceLayout";
import { AcceleratorWorkspacePageHeader } from "./AcceleratorWorkspaceHeader";
import { workspaceIndexSurfaceDefaults } from "./AcceleratorWorkspaceTokens";

export function AcceleratorWorkspaceIndexTableSurface<
  TFilterId extends string,
  TActionId extends string,
  TActionIconId extends string,
  TTableIconId extends string,
  TStatus extends string,
>({
  activeFilterId,
  iconForAction,
  iconForTable,
  model,
  notice,
  onAction,
  onFilterChange,
  onSearchChange,
  renderStatus,
  searchValue,
}: {
  activeFilterId?: TFilterId;
  iconForAction?: (iconId: TActionIconId) => ReactNode;
  iconForTable: (iconId: TTableIconId) => ReactNode;
  model: AcceleratorWorkspaceIndexTableSurfaceModel<TFilterId, TActionId, TActionIconId, TTableIconId, TStatus>;
  notice?: ReactNode;
  onAction?: (actionId: TActionId) => void;
  onFilterChange?: (id: TFilterId) => void;
  onSearchChange?: (value: string) => void;
  renderStatus: (status: TStatus) => ReactNode;
  searchValue?: string;
}) {
  return (
    <>
      <AcceleratorWorkspacePageHeader
        actions={renderHeaderActions({ iconForAction, model, onAction })}
        description={model.header.description}
        title={model.header.title}
      />
      {model.toolbar ? (
        <AcceleratorWorkspaceTableControls<TFilterId>
          activeFilterId={activeFilterId}
          filters={model.toolbar.filters}
          onFilterChange={onFilterChange}
          onSearchChange={onSearchChange}
          searchPlaceholder={model.toolbar.searchPlaceholder ?? workspaceIndexSurfaceDefaults.searchPlaceholder}
          searchValue={searchValue}
        />
      ) : null}
      <AcceleratorWorkspaceEntityDataTable
        iconForId={iconForTable}
        model={model.table}
        renderStatus={renderStatus}
      />
      {notice ? <AcceleratorWorkspaceNotice>{notice}</AcceleratorWorkspaceNotice> : null}
    </>
  );
}

function renderHeaderActions<
  TFilterId extends string,
  TActionId extends string,
  TActionIconId extends string,
  TTableIconId extends string,
  TStatus extends string,
>({
  iconForAction,
  model,
  onAction,
}: {
  iconForAction?: (iconId: TActionIconId) => ReactNode;
  model: AcceleratorWorkspaceIndexTableSurfaceModel<TFilterId, TActionId, TActionIconId, TTableIconId, TStatus>;
  onAction?: (actionId: TActionId) => void;
}) {
  const actions = model.header.actions ?? [];
  if (!actions.length) return null;

  return (
    <>
      {actions.map((action) => (
        <AcceleratorWorkspaceActionButton
          disabled={action.disabled}
          key={action.id}
          onClick={onAction ? () => onAction(action.id) : undefined}
          size="page"
          title={action.title}
          variant={action.variant}
        >
          {action.iconId && iconForAction ? iconForAction(action.iconId) : null}
          {action.label}
        </AcceleratorWorkspaceActionButton>
      ))}
    </>
  );
}
