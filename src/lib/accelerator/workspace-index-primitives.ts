import type {
  AcceleratorWorkspaceEntityTableModel,
  AcceleratorWorkspaceFilterTab,
} from "@/lib/accelerator/workspace-table-primitives";

export type AcceleratorWorkspaceIndexActionModel<TActionId extends string, TIconId extends string> = {
  disabled?: boolean;
  iconId?: TIconId;
  id: TActionId;
  label: string;
  title?: string;
  variant?: "primary" | "secondary";
};

export type AcceleratorWorkspaceIndexHeaderModel<TActionId extends string, TIconId extends string> = {
  actions?: readonly AcceleratorWorkspaceIndexActionModel<TActionId, TIconId>[];
  description?: string;
  title: string;
};

export type AcceleratorWorkspaceIndexToolbarModel<TFilterId extends string> = {
  filters?: readonly AcceleratorWorkspaceFilterTab<TFilterId>[];
  searchPlaceholder?: string;
};

export type AcceleratorWorkspaceIndexTableSurfaceModel<
  TFilterId extends string,
  TActionId extends string,
  TActionIconId extends string,
  TTableIconId extends string,
  TStatus extends string,
> = {
  header: AcceleratorWorkspaceIndexHeaderModel<TActionId, TActionIconId>;
  table: AcceleratorWorkspaceEntityTableModel<TTableIconId, TStatus>;
  toolbar?: AcceleratorWorkspaceIndexToolbarModel<TFilterId>;
};
