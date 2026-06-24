import type { AcceleratorObjectProjectionChannel, AcceleratorPortalObjectClass, AcceleratorSourceKind } from "@/lib/accelerator/object-system";

export const MIPAD_TENANT_ID = "11111111-1111-4111-8111-111111111111";
export const MIPAD_TENANT_SLUG = "mipad";
export const MIPAD_TENANT_NAME = "MIPAD";
export const MIPAD_SOLUTION_TYPE = "mipad_honoree_portfolio";
export const MIPAD_SOLUTION_ID = "solution_mipad_honoree_portfolio";
export const MIPAD_PORTAL_ID = "mipad_honoree_dashboard";
export const MIPAD_PORTAL_SLUG = "mipad-honoree-portfolio";
export const MIPAD_RELEASE_ID = "mipad_release_2026_001";
export const MIPAD_EVENT_SLUG = "recognition-week-2026";

export const MIPAD_EVENT_WINDOW = {
  startsAt: "2026-09-23T09:00:00.000Z",
  endsAt: "2026-09-25T23:00:00.000Z",
  source: "ACCELERATOR_MIPAD_FIRST_CLIENT_IMPLEMENTATION_PLAN.md",
} as const;

export const MIPAD_PORTAL_OBJECT_CLASSES = [
  "honoree_member",
  "event",
  "speaker_profile",
  "nomination",
  "document_asset",
  "sponsor_client",
] as const satisfies readonly AcceleratorPortalObjectClass[];

export type MipadPortalObjectClass = typeof MIPAD_PORTAL_OBJECT_CLASSES[number];

export const MIPAD_REQUIRED_SOURCE_KINDS = [
  "manual",
  "csv",
  "airtable",
  "portal_form",
  "portal_upload",
  "portal_activity",
] as const satisfies readonly AcceleratorSourceKind[];

export type MipadPrimitiveFunctionId =
  | "mipad.source.capture"
  | "mipad.source.normalize_honoree"
  | "mipad.object.resolve_honoree_identity"
  | "mipad.object.patch_profile"
  | "mipad.document.classify_asset"
  | "mipad.readiness.compute_honoree"
  | "mipad.nudge.plan_missing_context"
  | "mipad.speaker.compute_readiness"
  | "mipad.context.refresh_ai_projection";

export type MipadRuntimePrimitiveId =
  | "accelerator.source.capture"
  | "accelerator.source.normalize"
  | "accelerator.object.resolve_identity"
  | "accelerator.object.apply_patch"
  | "accelerator.function.execute"
  | "accelerator.object.project"
  | "accelerator.route.object_mcp_context";

export type MipadPrimitiveContract = {
  functionId: MipadPrimitiveFunctionId;
  runtimePrimitiveId: MipadRuntimePrimitiveId;
  allowedObjectClasses: readonly MipadPortalObjectClass[];
  writesCanonicalObject: boolean;
  emitsProjectionEffects: boolean;
  idempotencyParts: readonly string[];
  cacheTags: readonly string[];
};

export const MIPAD_PRIMITIVE_CONTRACTS: readonly MipadPrimitiveContract[] = [{
  functionId: "mipad.source.capture",
  runtimePrimitiveId: "accelerator.source.capture",
  allowedObjectClasses: ["honoree_member"],
  writesCanonicalObject: false,
  emitsProjectionEffects: false,
  idempotencyParts: ["tenantId", "portalId", "sourceKind", "externalId", "payloadHash"],
  cacheTags: ["accelerator-source-event:{tenantId}:{portalId}"],
}, {
  functionId: "mipad.source.normalize_honoree",
  runtimePrimitiveId: "accelerator.source.normalize",
  allowedObjectClasses: ["honoree_member"],
  writesCanonicalObject: false,
  emitsProjectionEffects: false,
  idempotencyParts: ["tenantId", "portalId", "sourceEventId", "normalizerVersion"],
  cacheTags: ["accelerator-source-event:{tenantId}:{portalId}"],
}, {
  functionId: "mipad.object.resolve_honoree_identity",
  runtimePrimitiveId: "accelerator.object.resolve_identity",
  allowedObjectClasses: ["honoree_member"],
  writesCanonicalObject: false,
  emitsProjectionEffects: false,
  idempotencyParts: ["tenantId", "portalId", "mipadHonoreeId", "email"],
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}"],
}, {
  functionId: "mipad.object.patch_profile",
  runtimePrimitiveId: "accelerator.object.apply_patch",
  allowedObjectClasses: ["honoree_member"],
  writesCanonicalObject: true,
  emitsProjectionEffects: false,
  idempotencyParts: ["tenantId", "portalId", "objectId", "sourceEventId", "profileHash"],
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}"],
}, {
  functionId: "mipad.document.classify_asset",
  runtimePrimitiveId: "accelerator.function.execute",
  allowedObjectClasses: ["honoree_member", "document_asset"],
  writesCanonicalObject: false,
  emitsProjectionEffects: true,
  idempotencyParts: ["tenantId", "portalId", "objectId", "documentContentHash"],
  cacheTags: ["accelerator-vector-source-context:{tenantId}:{portalId}"],
}, {
  functionId: "mipad.readiness.compute_honoree",
  runtimePrimitiveId: "accelerator.function.execute",
  allowedObjectClasses: ["honoree_member"],
  writesCanonicalObject: false,
  emitsProjectionEffects: true,
  idempotencyParts: ["tenantId", "portalId", "objectId", "sourceEventId", "inputHash"],
  cacheTags: ["accelerator-widget-projection:{tenantId}:{portalId}"],
}, {
  functionId: "mipad.nudge.plan_missing_context",
  runtimePrimitiveId: "accelerator.function.execute",
  allowedObjectClasses: ["honoree_member"],
  writesCanonicalObject: false,
  emitsProjectionEffects: true,
  idempotencyParts: ["tenantId", "portalId", "objectId", "readinessHash"],
  cacheTags: ["accelerator-notification:{tenantId}:{portalId}"],
}, {
  functionId: "mipad.speaker.compute_readiness",
  runtimePrimitiveId: "accelerator.function.execute",
  allowedObjectClasses: ["honoree_member", "speaker_profile"],
  writesCanonicalObject: false,
  emitsProjectionEffects: true,
  idempotencyParts: ["tenantId", "portalId", "objectId", "speakerProfileVersion"],
  cacheTags: ["accelerator-widget-projection:{tenantId}:{portalId}"],
}, {
  functionId: "mipad.context.refresh_ai_projection",
  runtimePrimitiveId: "accelerator.route.object_mcp_context",
  allowedObjectClasses: ["honoree_member", "event", "document_asset"],
  writesCanonicalObject: false,
  emitsProjectionEffects: true,
  idempotencyParts: ["tenantId", "portalId", "objectId", "releaseId", "projectionHash"],
  cacheTags: ["accelerator-block-pocket-index:{tenantId}:{portalId}"],
}];

export const MIPAD_DASHBOARD_BLOCKS = [{
  blockId: "profile_summary",
  widgetId: "founder_snapshot",
  label: "Profile summary",
}, {
  blockId: "freshness_status",
  widgetId: "metric_strip",
  label: "Freshness status",
}, {
  blockId: "document_requests",
  widgetId: "documents",
  label: "Document requests",
}, {
  blockId: "speaker_readiness",
  widgetId: "milestones",
  label: "Speaker readiness",
}, {
  blockId: "event_readiness",
  widgetId: "venture_summary",
  label: "Event readiness",
}, {
  blockId: "open_to_signals",
  widgetId: "open_to",
  label: "Open-to signals",
}, {
  blockId: "latest_activity",
  widgetId: "latest_activity",
  label: "Latest activity",
}, {
  blockId: "operator_notes",
  widgetId: "contact",
  label: "Operator notes",
}].map((block) => ({
  ...block,
  objectClass: "honoree_member" as const,
  ownsCanonicalData: false as const,
  projectionChannels: [
    "object_projection.widget",
    "object_projection.mcp_resource",
    "object_projection.vector_chunk",
  ] as const satisfies readonly AcceleratorObjectProjectionChannel[],
}));

export function listMipadPrimitiveContracts() {
  return [...MIPAD_PRIMITIVE_CONTRACTS];
}
