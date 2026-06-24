import type { AcceleratorWidgetSet, AcceleratorWidgetSetKey } from "@/lib/accelerator/productization";
import type { AcceleratorPortalObjectClass } from "@/lib/accelerator/object-system";
import type { PortfolioWidgetId } from "./schema";
import {
  getAcceleratorWidgetAppManifest,
  type AcceleratorWidgetAppManifest,
} from "./widget-app-manifest";
import {
  listAcceleratorWidgetPrimitiveContracts,
  type AcceleratorPrimitiveContract,
} from "../packet/primitive-contracts";

export const ACCELERATOR_WIDGET_PROJECTION_CONTRACT_SCHEMA = "accelerator.widget_projection_contract";
export const ACCELERATOR_WIDGET_PROJECTION_CONTRACT_VERSION = 1;

export type AcceleratorWidgetProjectionSurface =
  | "default"
  | "dropdown"
  | "drilldown"
  | "mobile"
  | "workspace";

export type AcceleratorWidgetSourceBindingKind =
  | "airtable"
  | "tally"
  | "csv"
  | "webhook"
  | "manual"
  | "document_workspace"
  | "mcp_import";

export type AcceleratorWidgetVisibilityRuleKind =
  | "object_class"
  | "source_field_present"
  | "projection_freshness"
  | "actor_permission"
  | "lifecycle_state";

export type AcceleratorWidgetPrimitiveActionBinding = {
  actionId: string;
  primitiveId: string;
  businessFunctionId: string | null;
  requiresConfirmation: boolean;
  requiresReview: boolean;
};

export type AcceleratorWidgetProjectionContract = {
  schema: typeof ACCELERATOR_WIDGET_PROJECTION_CONTRACT_SCHEMA;
  version: typeof ACCELERATOR_WIDGET_PROJECTION_CONTRACT_VERSION;
  widgetId: PortfolioWidgetId;
  primitiveId: string;
  primitiveKind: AcceleratorPrimitiveContract["kind"];
  dataContract: {
    reads: readonly string[];
    writes: readonly string[];
    emits: readonly string[];
    cacheTags: readonly string[];
    surfaces: AcceleratorPrimitiveContract["surfaces"];
    security: AcceleratorPrimitiveContract["security"];
    permissionClass: string;
    mutationPolicy: string;
  };
  renderContract: {
    renderBoundary: "react_component_registry";
    ownsCanonicalData: false;
    styleMutable: true;
    pageLayoutMutable: true;
    allowedSurfaces: readonly AcceleratorWidgetProjectionSurface[];
  };
  builderContract: {
    supportedObjectClasses: readonly AcceleratorPortalObjectClass[];
    sourceBindingKinds: readonly AcceleratorWidgetSourceBindingKind[];
    visibilityRuleKinds: readonly AcceleratorWidgetVisibilityRuleKind[];
    primitiveActionBindings: readonly AcceleratorWidgetPrimitiveActionBinding[];
    builderConfigSchema: string;
  };
  appContract: AcceleratorWidgetAppManifest;
};

export type AcceleratorWidgetProjectionManifest = {
  schema: "accelerator.widget_projection_manifest";
  version: typeof ACCELERATOR_WIDGET_PROJECTION_CONTRACT_VERSION;
  generatedAt: string | null;
  contracts: readonly AcceleratorWidgetProjectionContract[];
};

type WidgetSetInput = AcceleratorWidgetSetKey | AcceleratorWidgetSet;

function widgetIdFromPrimitive(primitiveId: string): PortfolioWidgetId {
  return primitiveId.replace("accelerator.query.widget.", "") as PortfolioWidgetId;
}

function allowedSurfaces(contract: AcceleratorPrimitiveContract): AcceleratorWidgetProjectionSurface[] {
  return contract.surfaces.includes("portal")
    ? ["default", "dropdown", "drilldown", "mobile", "workspace"]
    : ["default"];
}

function toProjectionContract(contract: AcceleratorPrimitiveContract): AcceleratorWidgetProjectionContract {
  const widgetId = widgetIdFromPrimitive(contract.primitiveId);

  return {
    schema: ACCELERATOR_WIDGET_PROJECTION_CONTRACT_SCHEMA,
    version: ACCELERATOR_WIDGET_PROJECTION_CONTRACT_VERSION,
    widgetId,
    primitiveId: contract.primitiveId,
    primitiveKind: contract.kind,
    dataContract: {
      reads: contract.reads,
      writes: contract.writes,
      emits: contract.emits,
      cacheTags: contract.cacheTags,
      surfaces: contract.surfaces,
      security: contract.security,
      permissionClass: contract.policyBinding.permissionClass,
      mutationPolicy: contract.policyBinding.mutationPolicy,
    },
    renderContract: {
      renderBoundary: "react_component_registry",
      ownsCanonicalData: false,
      styleMutable: true,
      pageLayoutMutable: true,
      allowedSurfaces: allowedSurfaces(contract),
    },
    builderContract: {
      supportedObjectClasses: supportedObjectClasses(widgetId),
      sourceBindingKinds: sourceBindingKinds(widgetId),
      visibilityRuleKinds: ["object_class", "source_field_present", "projection_freshness", "actor_permission", "lifecycle_state"],
      primitiveActionBindings: primitiveActionBindings(widgetId),
      builderConfigSchema: `accelerator.portal_builder.block.${widgetId}.config`,
    },
    appContract: getAcceleratorWidgetAppManifest(widgetId),
  };
}

function supportedObjectClasses(widgetId: PortfolioWidgetId): AcceleratorPortalObjectClass[] {
  if (widgetId === "readiness_scorecard") return withHonoree(["member", "client", "document", "document_asset", "event", "speaker_profile"]);
  if (widgetId === "media_kit") return withHonoree(["member", "client", "media_asset", "document_asset", "speaker_profile"]);
  if (widgetId === "tasks_list") return withHonoree(["member", "client", "task", "event", "document_asset", "speaker_profile"]);
  if (widgetId === "announcements_feed") return withHonoree(["member", "client", "announcement", "event", "sponsor_client"]);
  if (widgetId === "documents") return withHonoree(["member", "client", "document", "evidence"]);
  if (widgetId === "latest_activity") return withHonoree(["member", "client", "company", "request", "document", "evidence"]);
  if (widgetId === "contact" || widgetId === "venture_summary" || widgetId === "venture_website") {
    return withHonoree(["member", "client", "company"]);
  }
  if (widgetId === "metric_strip") return withHonoree(["member", "client", "company"]);
  return withHonoree(["member", "client"]);
}

function withHonoree(classes: AcceleratorPortalObjectClass[]) {
  return classes.includes("member") && !classes.includes("honoree_member")
    ? [...classes, "honoree_member" as const]
    : classes;
}

function sourceBindingKinds(widgetId: PortfolioWidgetId): AcceleratorWidgetSourceBindingKind[] {
  if (widgetId === "readiness_scorecard") return ["airtable", "document_workspace", "manual", "mcp_import"];
  if (widgetId === "media_kit") return ["document_workspace", "airtable", "manual", "mcp_import"];
  if (widgetId === "tasks_list") return ["airtable", "tally", "manual", "mcp_import"];
  if (widgetId === "announcements_feed") return ["airtable", "manual", "webhook", "mcp_import"];
  if (widgetId === "documents") return ["document_workspace", "manual", "mcp_import"];
  if (widgetId === "intro_video" || widgetId === "venture_website") return ["manual", "csv", "webhook"];
  return ["airtable", "tally", "csv", "webhook", "manual", "mcp_import"];
}

function primitiveActionBindings(widgetId: PortfolioWidgetId): AcceleratorWidgetPrimitiveActionBinding[] {
  if (widgetId === "media_kit") {
    return [{
      actionId: "block.action.prepare_media_kit",
      primitiveId: "accelerator.function.execute",
      businessFunctionId: "function.member.prepare_media_kit",
      requiresConfirmation: false,
      requiresReview: false,
    }];
  }

  if (widgetId === "tasks_list") {
    return [{
      actionId: "block.action.summarize_tasks",
      primitiveId: "accelerator.function.execute",
      businessFunctionId: "function.member.summarize_tasks",
      requiresConfirmation: false,
      requiresReview: false,
    }];
  }

  if (widgetId === "announcements_feed") {
    return [{
      actionId: "block.action.filter_announcements",
      primitiveId: "accelerator.function.execute",
      businessFunctionId: "function.member.filter_announcements",
      requiresConfirmation: false,
      requiresReview: false,
    }];
  }

  if (widgetId === "documents") {
    return [{
      actionId: "block.action.extract_evidence",
      primitiveId: "accelerator.function.execute",
      businessFunctionId: "function.document.extract_evidence",
      requiresConfirmation: false,
      requiresReview: true,
    }];
  }

  if (widgetId === "readiness_scorecard" || widgetId === "open_to" || widgetId === "founder_snapshot" || widgetId === "metric_strip") {
    return [{
      actionId: "block.action.compute_readiness",
      primitiveId: "accelerator.function.execute",
      businessFunctionId: "function.member.compute_readiness",
      requiresConfirmation: false,
      requiresReview: false,
    }];
  }

  return [{
    actionId: "block.action.refresh_context",
    primitiveId: "accelerator.object.project",
    businessFunctionId: "function.portal.refresh_context",
    requiresConfirmation: false,
    requiresReview: false,
  }];
}

export function listAcceleratorWidgetProjectionContracts(widgetSet?: WidgetSetInput) {
  return listAcceleratorWidgetPrimitiveContracts(widgetSet).map(toProjectionContract);
}

export function getAcceleratorWidgetProjectionContract(widgetId: PortfolioWidgetId, widgetSet?: WidgetSetInput) {
  return listAcceleratorWidgetProjectionContracts(widgetSet)
    .find((contract) => contract.widgetId === widgetId) ?? null;
}

export function buildAcceleratorWidgetProjectionManifest(args: {
  widgetSet?: WidgetSetInput;
  generatedAt?: string | null;
} = {}): AcceleratorWidgetProjectionManifest {
  return {
    schema: "accelerator.widget_projection_manifest",
    version: ACCELERATOR_WIDGET_PROJECTION_CONTRACT_VERSION,
    generatedAt: args.generatedAt ?? null,
    contracts: listAcceleratorWidgetProjectionContracts(args.widgetSet),
  };
}
