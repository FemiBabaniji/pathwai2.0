import type { AcceleratorPortalObjectClass } from "./portal-objects";
import { buildAcceleratorProjectionEffect, type AcceleratorProjectionEffect } from "./projections";

export const ACCELERATOR_BUSINESS_FUNCTION_REGISTRY_SCHEMA = "accelerator.business_function_registry";
export const ACCELERATOR_BUSINESS_FUNCTION_REGISTRY_VERSION = 1;

export type AcceleratorBusinessFunctionMcpExposure = "none" | "resource" | "tool";

export type AcceleratorBusinessFunction = {
  functionId: string;
  allowedObjectClasses: readonly AcceleratorPortalObjectClass[];
  inputSchema: string;
  outputSchema: string;
  stateTransition: string | null;
  primitiveId: string;
  projectionEffects: readonly AcceleratorProjectionEffect[];
  cacheTags: readonly string[];
  idempotency: {
    mode: "semantic_input";
    semanticKeyParts: readonly string[];
  };
  mcpExposure: AcceleratorBusinessFunctionMcpExposure;
  writeBoundary: "projection_effects_only";
  directWriteResourceIds: readonly [];
};

const memberProjectionEffects = [
  buildAcceleratorProjectionEffect({ channel: "object_projection.pack", reason: "member_readiness_pack_refresh" }),
  buildAcceleratorProjectionEffect({ channel: "object_projection.widget", reason: "member_readiness_widget_refresh" }),
  buildAcceleratorProjectionEffect({ channel: "object_projection.vector_chunk", reason: "member_readiness_ai_evidence" }),
];

const memberExternalWritebackEffects = [
  buildAcceleratorProjectionEffect({ channel: "object_projection.external_writeback", reason: "member_external_profile_writeback" }),
];

const memberExternalRuntimePackageEffects = [
  buildAcceleratorProjectionEffect({ channel: "object_projection.widget", reason: "member_runtime_portal_projection_refresh" }),
  buildAcceleratorProjectionEffect({ channel: "object_projection.app_runtime", reason: "member_runtime_app_projection_refresh" }),
  buildAcceleratorProjectionEffect({ channel: "object_projection.customer_app_state", reason: "member_runtime_customer_app_state_refresh" }),
  buildAcceleratorProjectionEffect({ channel: "object_projection.mcp_resource", reason: "member_runtime_mcp_resource_refresh" }),
  buildAcceleratorProjectionEffect({ channel: "object_projection.customer_vector_index", reason: "member_runtime_customer_vector_index_refresh" }),
  buildAcceleratorProjectionEffect({ channel: "object_projection.report_artifact", reason: "member_runtime_report_artifact_refresh" }),
  buildAcceleratorProjectionEffect({ channel: "object_projection.workflow_task", reason: "member_runtime_workflow_task_refresh" }),
  buildAcceleratorProjectionEffect({ channel: "object_projection.notification", reason: "member_runtime_operator_notification" }),
  buildAcceleratorProjectionEffect({ channel: "object_projection.external_writeback", reason: "member_runtime_external_writeback_proposal" }),
];

export const ACCELERATOR_BUSINESS_FUNCTIONS: readonly AcceleratorBusinessFunction[] = [{
  functionId: "function.portal.instantiate_solution",
  allowedObjectClasses: [],
  inputSchema: "accelerator.function.portal.instantiate_solution.input",
  outputSchema: "accelerator.function.portal.instantiate_solution.output",
  stateTransition: "portal.instantiated",
  primitiveId: "accelerator.portal.instantiate_solution",
  projectionEffects: [],
  cacheTags: ["accelerator-portal-runtime:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "none",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}, {
  functionId: "function.member.compute_readiness",
  allowedObjectClasses: ["member", "honoree_member"],
  inputSchema: "accelerator.function.member.compute_readiness.input",
  outputSchema: "accelerator.function.member.compute_readiness.output",
  stateTransition: "member.readiness_computed",
  primitiveId: "accelerator.function.execute",
  projectionEffects: memberProjectionEffects,
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}", "accelerator-widget-projection:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "tool",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}, {
  functionId: "function.member.queue_external_profile_writeback",
  allowedObjectClasses: ["member", "honoree_member"],
  inputSchema: "accelerator.function.member.queue_external_profile_writeback.input",
  outputSchema: "accelerator.function.member.queue_external_profile_writeback.output",
  stateTransition: "member.external_profile_writeback_queued",
  primitiveId: "accelerator.function.execute",
  projectionEffects: memberExternalWritebackEffects,
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}", "accelerator-external-writeback:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "none",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}, {
  functionId: "function.member.publish_external_runtime_package",
  allowedObjectClasses: ["member", "honoree_member"],
  inputSchema: "accelerator.function.member.publish_external_runtime_package.input",
  outputSchema: "accelerator.function.member.publish_external_runtime_package.output",
  stateTransition: "member.external_runtime_package_published",
  primitiveId: "accelerator.function.execute",
  projectionEffects: memberExternalRuntimePackageEffects,
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}", "accelerator-runtime-output:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "tool",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}, {
  functionId: "function.member.prepare_media_kit",
  allowedObjectClasses: ["member", "honoree_member"],
  inputSchema: "accelerator.function.member.prepare_media_kit.input",
  outputSchema: "accelerator.function.member.prepare_media_kit.output",
  stateTransition: "member.media_kit_prepared",
  primitiveId: "accelerator.function.execute",
  projectionEffects: [
    buildAcceleratorProjectionEffect({ channel: "object_projection.pack", reason: "member_media_kit_pack_refresh" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.widget", reason: "member_media_kit_widget_refresh" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.mcp_resource", reason: "member_media_kit_mcp_refresh" }),
  ],
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}", "accelerator-media-kit:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "tool",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}, {
  functionId: "function.member.summarize_tasks",
  allowedObjectClasses: ["member", "honoree_member"],
  inputSchema: "accelerator.function.member.summarize_tasks.input",
  outputSchema: "accelerator.function.member.summarize_tasks.output",
  stateTransition: "member.tasks_summarized",
  primitiveId: "accelerator.function.execute",
  projectionEffects: [
    buildAcceleratorProjectionEffect({ channel: "object_projection.pack", reason: "member_tasks_pack_refresh" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.widget", reason: "member_tasks_widget_refresh" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.mcp_resource", reason: "member_tasks_mcp_refresh" }),
  ],
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}", "accelerator-member-tasks:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "tool",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}, {
  functionId: "function.member.filter_announcements",
  allowedObjectClasses: ["member", "honoree_member"],
  inputSchema: "accelerator.function.member.filter_announcements.input",
  outputSchema: "accelerator.function.member.filter_announcements.output",
  stateTransition: "member.announcements_filtered",
  primitiveId: "accelerator.function.execute",
  projectionEffects: [
    buildAcceleratorProjectionEffect({ channel: "object_projection.pack", reason: "member_announcements_pack_refresh" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.widget", reason: "member_announcements_widget_refresh" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.mcp_resource", reason: "member_announcements_mcp_refresh" }),
  ],
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}", "accelerator-announcements:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "tool",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}, {
  functionId: "function.member.match_mentor",
  allowedObjectClasses: ["member"],
  inputSchema: "accelerator.function.member.match_mentor.input",
  outputSchema: "accelerator.function.member.match_mentor.output",
  stateTransition: "member.mentor_match_proposed",
  primitiveId: "accelerator.function.execute",
  projectionEffects: [
    buildAcceleratorProjectionEffect({ channel: "object_projection.widget", reason: "mentor_match_widget_refresh" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.notification", reason: "mentor_match_notification" }),
  ],
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}", "accelerator-notification:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "tool",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}, {
  functionId: "function.client.update_pipeline_stage",
  allowedObjectClasses: ["client", "company"],
  inputSchema: "accelerator.function.client.update_pipeline_stage.input",
  outputSchema: "accelerator.function.client.update_pipeline_stage.output",
  stateTransition: "client.pipeline_stage_updated",
  primitiveId: "accelerator.function.execute",
  projectionEffects: [
    buildAcceleratorProjectionEffect({ channel: "object_projection.records", reason: "pipeline_records_refresh" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.widget", reason: "pipeline_widget_refresh" }),
  ],
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}", "accelerator-records:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "resource",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}, {
  functionId: "function.portal.refresh_context",
  allowedObjectClasses: [
    "member",
    "honoree_member",
    "client",
    "company",
    "event",
    "speaker_profile",
    "task",
    "announcement",
    "nomination",
    "request",
    "document",
    "media_asset",
    "document_asset",
    "evidence",
    "sponsor_client",
  ],
  inputSchema: "accelerator.function.portal.refresh_context.input",
  outputSchema: "accelerator.function.portal.refresh_context.output",
  stateTransition: null,
  primitiveId: "accelerator.function.execute",
  projectionEffects: [
    buildAcceleratorProjectionEffect({ channel: "object_projection.mcp_resource", reason: "portal_context_mcp_refresh" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.block_pocket", reason: "portal_context_block_pocket_refresh" }),
  ],
  cacheTags: ["accelerator-object-context:{tenantId}:{portalId}", "accelerator-block-pocket-index:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "resource",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}, {
  functionId: "function.document.extract_evidence",
  allowedObjectClasses: ["document", "document_asset", "evidence"],
  inputSchema: "accelerator.function.document.extract_evidence.input",
  outputSchema: "accelerator.function.document.extract_evidence.output",
  stateTransition: "document.evidence_extracted",
  primitiveId: "accelerator.function.execute",
  projectionEffects: [
    buildAcceleratorProjectionEffect({ channel: "object_projection.vector_chunk", reason: "document_evidence_vector_refresh" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.records", reason: "document_evidence_records_refresh" }),
  ],
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}", "accelerator-vector-source-context:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "resource",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}, {
  functionId: "function.request.materialize_questionnaire",
  allowedObjectClasses: ["request"],
  inputSchema: "accelerator.function.request.materialize_questionnaire.input",
  outputSchema: "accelerator.function.request.materialize_questionnaire.output",
  stateTransition: "request.questionnaire_materialized",
  primitiveId: "accelerator.function.execute",
  projectionEffects: [
    buildAcceleratorProjectionEffect({ channel: "object_projection.pack", reason: "questionnaire_pack_refresh" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.widget", reason: "questionnaire_widget_refresh" }),
  ],
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}", "accelerator-questionnaire:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "tool",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}, {
  functionId: "function.request.create",
  allowedObjectClasses: ["member", "honoree_member", "client", "request"],
  inputSchema: "accelerator.function.request.create.input",
  outputSchema: "accelerator.function.request.create.output",
  stateTransition: "request.created",
  primitiveId: "accelerator.function.execute",
  projectionEffects: [
    buildAcceleratorProjectionEffect({ channel: "object_projection.records", reason: "request_records_refresh" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.notification", reason: "request_creation_notification" }),
  ],
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}", "accelerator-request:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "tool",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}, {
  functionId: "function.request.dispatch",
  allowedObjectClasses: ["request"],
  inputSchema: "accelerator.function.request.dispatch.input",
  outputSchema: "accelerator.function.request.dispatch.output",
  stateTransition: "request.dispatched",
  primitiveId: "accelerator.function.execute",
  projectionEffects: [
    buildAcceleratorProjectionEffect({ channel: "object_projection.notification", reason: "request_dispatch_notification" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.widget", reason: "request_widget_refresh" }),
  ],
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}", "accelerator-request:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "tool",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}, {
  functionId: "function.request.capture_response",
  allowedObjectClasses: ["request"],
  inputSchema: "accelerator.function.request.capture_response.input",
  outputSchema: "accelerator.function.request.capture_response.output",
  stateTransition: "request.response_captured",
  primitiveId: "accelerator.function.execute",
  projectionEffects: [
    buildAcceleratorProjectionEffect({ channel: "object_projection.pack", reason: "request_response_pack_refresh" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.records", reason: "request_response_records_refresh" }),
    buildAcceleratorProjectionEffect({ channel: "object_projection.widget", reason: "request_response_widget_refresh" }),
  ],
  cacheTags: ["accelerator-object:{tenantId}:{portalId}:{objectId}", "accelerator-questionnaire:{tenantId}:{portalId}"],
  idempotency: businessFunctionIdempotency(),
  mcpExposure: "tool",
  writeBoundary: "projection_effects_only",
  directWriteResourceIds: [],
}];

export function listAcceleratorBusinessFunctions() {
  return [...ACCELERATOR_BUSINESS_FUNCTIONS];
}

export function getAcceleratorBusinessFunction(functionId: string) {
  return ACCELERATOR_BUSINESS_FUNCTIONS.find((businessFunction) => businessFunction.functionId === functionId) ?? null;
}

export function assertAcceleratorBusinessFunctionProjectionOnly(functionId: string) {
  const businessFunction = getAcceleratorBusinessFunction(functionId);
  if (!businessFunction) throw new Error(`Unknown accelerator business function: ${functionId}`);
  if (businessFunction.writeBoundary !== "projection_effects_only") {
    throw new Error(`Business function ${functionId} cannot bypass projection effects.`);
  }
  if (businessFunction.directWriteResourceIds.length > 0) {
    throw new Error(`Business function ${functionId} declares direct write resources.`);
  }
  return businessFunction;
}

export function buildAcceleratorBusinessFunctionRegistryManifest(args: { generatedAt?: string | null } = {}) {
  return {
    schema: ACCELERATOR_BUSINESS_FUNCTION_REGISTRY_SCHEMA,
    version: ACCELERATOR_BUSINESS_FUNCTION_REGISTRY_VERSION,
    generatedAt: args.generatedAt ?? null,
    functions: listAcceleratorBusinessFunctions(),
  };
}

function businessFunctionIdempotency(): AcceleratorBusinessFunction["idempotency"] {
  return {
    mode: "semantic_input",
    semanticKeyParts: ["tenantId", "portalId", "objectId", "functionId", "sourceEventId", "inputHash"],
  };
}
