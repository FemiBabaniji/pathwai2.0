import { arrayMove } from "@dnd-kit/sortable";
import {
  ensurePortalGridBlueprint,
  getPortalGridLayout,
  replacePortalGridCells,
  resizePortalGridCell,
  updatePortalGridLayout,
  type PortalBuilderBlock,
  type PortalBlockInstance,
  type PortalBlueprint,
  type PortalGridBreakpoint,
  type PortalWidgetDataBinding,
  type PortalWidgetSizePreset,
  type PortalWidgetStyleConfig,
  type PortalWidgetVisibilityConfig,
} from "@/lib/accelerator/portal-builder";
import type { AcceleratorPortalObjectClass } from "@/lib/accelerator/object-system";

export type PortalPreviewRole = "operator" | "member" | "client" | "external_ai";
export type PortalBuilderMode = "draft" | "preview" | "live";
export type PortalBuilderPublishStatus = "draft" | "dirty" | "publishing" | "published" | "error";

export type PortalBuilderReducerState = {
  blueprint: PortalBlueprint;
  selectedInstanceId: string | null;
  breakpoint: PortalGridBreakpoint;
  previewRole: PortalPreviewRole;
  mode: PortalBuilderMode;
  status: PortalBuilderPublishStatus;
  releaseId: string | null;
  publishError: string | null;
};

export type PortalBuilderAction =
  | { type: "select_blueprint"; blueprint: PortalBlueprint }
  | { type: "add_widget_instance"; block: PortalBuilderBlock }
  | { type: "move_widget_instance"; activeInstanceId: string; overInstanceId: string }
  | { type: "resize_widget_instance"; instanceId: string; sizePreset: PortalWidgetSizePreset }
  | { type: "duplicate_widget_instance"; instanceId: string }
  | { type: "remove_widget_instance"; instanceId: string }
  | { type: "update_widget_config"; instanceId: string; config: Record<string, unknown> }
  | { type: "update_widget_data_binding"; instanceId: string; dataBinding: Partial<PortalWidgetDataBinding> }
  | { type: "update_widget_visibility"; instanceId: string; visibility: Partial<PortalWidgetVisibilityConfig> }
  | { type: "update_widget_style"; instanceId: string; style: Partial<PortalWidgetStyleConfig> }
  | { type: "change_breakpoint"; breakpoint: PortalGridBreakpoint }
  | { type: "preview_as_role"; role: PortalPreviewRole }
  | { type: "mark_draft_saved" }
  | { type: "mark_publish_started" }
  | { type: "mark_publish_succeeded"; releaseId: string }
  | { type: "mark_publish_failed"; error: string };

export function createPortalBuilderReducerInitialState(
  blueprint: PortalBlueprint,
): PortalBuilderReducerState {
  const gridBlueprint = ensurePortalGridBlueprint(blueprint);
  return {
    blueprint: gridBlueprint,
    selectedInstanceId: gridBlueprint.blockInstances[0]?.instanceId ?? null,
    breakpoint: "desktop",
    previewRole: "operator",
    mode: "draft",
    status: "draft",
    releaseId: null,
    publishError: null,
  };
}

export function portalBuilderReducer(
  state: PortalBuilderReducerState,
  action: PortalBuilderAction,
): PortalBuilderReducerState {
  if (action.type === "select_blueprint") {
    return createPortalBuilderReducerInitialState(action.blueprint);
  }
  if (action.type === "change_breakpoint") return { ...state, breakpoint: action.breakpoint };
  if (action.type === "preview_as_role") return { ...state, previewRole: action.role, mode: "preview" };
  if (action.type === "mark_draft_saved") return { ...state, status: "draft" };
  if (action.type === "mark_publish_started") return { ...state, status: "publishing", publishError: null };
  if (action.type === "mark_publish_succeeded") {
    return { ...state, status: "published", mode: "live", releaseId: action.releaseId, publishError: null };
  }
  if (action.type === "mark_publish_failed") return { ...state, status: "error", publishError: action.error };

  if (action.type === "move_widget_instance") {
    const layout = getPortalGridLayout(state.blueprint);
    const cells = layout.breakpoints[state.breakpoint];
    const from = cells.findIndex((cell) => cell.instanceId === action.activeInstanceId);
    const to = cells.findIndex((cell) => cell.instanceId === action.overInstanceId);
    if (from < 0 || to < 0 || from === to) return state;
    return dirtyState(state, updatePortalGridLayout(
      state.blueprint,
      replacePortalGridCells(layout, state.breakpoint, arrayMove([...cells], from, to)),
    ), action.activeInstanceId);
  }

  if (action.type === "resize_widget_instance") {
    const layout = getPortalGridLayout(state.blueprint);
    return dirtyState(state, updatePortalGridLayout(
      state.blueprint,
      resizePortalGridCell(layout, state.breakpoint, action.instanceId, action.sizePreset),
    ), action.instanceId);
  }

  if (action.type === "add_widget_instance") {
    const pageId = state.blueprint.pages[0]?.pageId ?? "portal.page.home";
    const next = createInstance(action.block, pageId, state.blueprint.blockInstances.length, state.blueprint.objectClass);
    const blueprint = ensurePortalGridBlueprint({
      ...state.blueprint,
      blockInstances: [...state.blueprint.blockInstances, next],
    });
    return dirtyState(state, blueprint, next.instanceId);
  }

  if (action.type === "duplicate_widget_instance") {
    const source = state.blueprint.blockInstances.find((instance) => instance.instanceId === action.instanceId);
    if (!source) return state;
    const copy = { ...source, instanceId: `${source.instanceId}.copy.${state.blueprint.blockInstances.length + 1}` };
    return dirtyState(state, ensurePortalGridBlueprint({
      ...state.blueprint,
      blockInstances: [...state.blueprint.blockInstances, copy],
    }), copy.instanceId);
  }

  if (action.type === "remove_widget_instance") {
    const blueprint = ensurePortalGridBlueprint({
      ...state.blueprint,
      blockInstances: state.blueprint.blockInstances.filter((instance) => instance.instanceId !== action.instanceId),
    });
    return dirtyState(state, blueprint, blueprint.blockInstances[0]?.instanceId ?? null);
  }

  return dirtyState(state, {
    ...state.blueprint,
    blockInstances: state.blueprint.blockInstances.map((instance) => updateInstance(instance, action)),
  }, "instanceId" in action ? action.instanceId : state.selectedInstanceId);
}

function createInstance(
  block: PortalBuilderBlock,
  pageId: string,
  index: number,
  objectClass: AcceleratorPortalObjectClass,
): PortalBlockInstance {
  return {
    instanceId: `${pageId}.${block.widgetId}.${index + 1}`,
    blockId: block.blockId,
    widgetId: block.widgetId,
    pageId,
    config: { objectClass, sourceBindings: block.sourceBindingKinds.slice(0, 2) },
    style: { density: "compact", tone: "neutral", chrome: "standard", sizePreset: "medium" },
    dataBinding: {
      projectionPrimitiveId: block.projectionPrimitiveId,
      objectClass,
      sourceBindingKind: block.sourceBindingKinds[0] ?? "unbound",
      releaseScoped: true,
    },
    visibility: {
      previewRoles: ["operator", "member", "client", "external_ai"],
      hiddenWhenProjectionMissing: true,
    },
  };
}

function updateInstance(instance: PortalBlockInstance, action: PortalBuilderAction): PortalBlockInstance {
  if (!("instanceId" in action) || action.instanceId !== instance.instanceId) return instance;
  if (action.type === "update_widget_config") return { ...instance, config: { ...instance.config, ...action.config } };
  if (action.type === "update_widget_data_binding") {
    return { ...instance, dataBinding: { ...instance.dataBinding, ...action.dataBinding, releaseScoped: true } as PortalWidgetDataBinding };
  }
  if (action.type === "update_widget_visibility") {
    return { ...instance, visibility: { ...instance.visibility, ...action.visibility } as PortalWidgetVisibilityConfig };
  }
  if (action.type === "update_widget_style") return { ...instance, style: { ...instance.style, ...action.style } };
  return instance;
}

function dirtyState(
  state: PortalBuilderReducerState,
  blueprint: PortalBlueprint,
  selectedInstanceId: string | null,
): PortalBuilderReducerState {
  return {
    ...state,
    blueprint,
    selectedInstanceId,
    status: "dirty",
    publishError: null,
  };
}
