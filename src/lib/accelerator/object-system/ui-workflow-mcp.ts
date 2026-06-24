import { z } from "zod";
import { buildAcceleratorPrimitiveRelease } from "@/lib/accelerator/primitives/release";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

export const ACCELERATOR_UI_WORKFLOW_MCP_RESOURCE_TEMPLATES = [{
  name: "accelerator.tenant.portals",
  uriTemplate: "accelerator://tenants/{tenantId}/portals",
  permissionClass: "accelerator.portal.read",
}, {
  name: "accelerator.solution",
  uriTemplate: "accelerator://solutions/{solutionId}",
  permissionClass: "accelerator.solution.read",
}, {
  name: "accelerator.portal.dashboard",
  uriTemplate: "accelerator://portals/{portalId}/dashboard",
  permissionClass: "accelerator.dashboard.read",
}, {
  name: "accelerator.object.member",
  uriTemplate: "accelerator://objects/member/{objectId}",
  permissionClass: "accelerator.object.read",
}, {
  name: "accelerator.object.timeline",
  uriTemplate: "accelerator://objects/{objectId}/timeline",
  permissionClass: "accelerator.object.read",
}, {
  name: "accelerator.object.documents",
  uriTemplate: "accelerator://objects/{objectId}/documents",
  permissionClass: "accelerator.document.read",
}, {
  name: "accelerator.object.nudges",
  uriTemplate: "accelerator://objects/{objectId}/nudges",
  permissionClass: "accelerator.nudge.read",
}, {
  name: "accelerator.source_event",
  uriTemplate: "accelerator://source-events/{sourceEventId}",
  permissionClass: "accelerator.source_event.read",
}, {
  name: "accelerator.primitive_run",
  uriTemplate: "accelerator://primitive-runs/{runId}",
  permissionClass: "accelerator.primitive_run.read",
}, {
  name: "accelerator.workflow_run",
  uriTemplate: "accelerator://workflow-runs/{workflowRunId}",
  permissionClass: "accelerator.workflow_run.read",
}, {
  name: "accelerator.projection_status",
  uriTemplate: "accelerator://projection-status/{portalId}",
  permissionClass: "accelerator.object_projection.read",
}] as const;

export const ACCELERATOR_UI_WORKFLOW_MCP_TOOLS = [{
  name: "create_solution_from_blueprint",
  primitiveId: "accelerator.mutate.portal_state",
  permissionClass: "accelerator.solution.write",
}, {
  name: "publish_portal_dashboard_release",
  primitiveId: "accelerator.mutate.portal_state",
  permissionClass: "accelerator.dashboard.publish",
}, {
  name: "capture_source_event",
  primitiveId: "accelerator.source.capture",
  permissionClass: "accelerator.source_event.write",
}, {
  name: "request_missing_context",
  primitiveId: "accelerator.function.execute",
  permissionClass: "accelerator.nudge.write",
}, {
  name: "request_document_upload",
  primitiveId: "accelerator.ingest.document_upload",
  permissionClass: "accelerator.document.request",
}, {
  name: "apply_reviewed_object_update",
  primitiveId: "accelerator.object.apply_patch",
  permissionClass: "accelerator.object.write",
}, {
  name: "inspect_solution_freshness",
  primitiveId: "accelerator.object.project",
  permissionClass: "accelerator.object_projection.read",
}, {
  name: "route_external_ai_context",
  primitiveId: "accelerator.route.object_mcp_context",
  permissionClass: "accelerator.mcp.read",
}] as const;

const UiWorkflowMcpScopeSchema = z.object({
  tenantId: z.string().min(1),
  solutionId: z.string().min(1),
  portalId: z.string().min(1),
  releaseId: z.string().min(1).optional(),
  objectId: z.string().min(1).optional(),
  actorId: z.string().min(1).optional(),
}).strict();

export const AcceleratorUiWorkflowMcpToolArgsSchema = z.object({
  scope: UiWorkflowMcpScopeSchema,
  idempotencyKey: z.string().min(1).optional(),
  sourceEventId: z.string().min(1).optional(),
  primitiveRunId: z.string().min(1).optional(),
  workflowRunId: z.string().min(1).optional(),
}).strict();

export const AcceleratorUiWorkflowMcpToolResponseSchema = z.object({
  schema: z.literal("accelerator.ui_workflow_mcp.tool_result"),
  version: z.literal(1),
  toolName: z.string(),
  primitiveId: z.string(),
  runtimeRoute: z.literal("primitive_runtime"),
  policyDecision: z.enum(["allow", "deny"]),
  deniedReason: z.string().nullable(),
  releaseId: z.string(),
  auditLogId: z.string(),
  serverLoadedContextOnly: z.boolean(),
  contextSource: z.enum(["durable_server_loader", "template_scope_only"]),
  lineage: z.array(z.string()),
  cacheTags: z.array(z.string()),
});

export type AcceleratorUiWorkflowMcpToolName =
  typeof ACCELERATOR_UI_WORKFLOW_MCP_TOOLS[number]["name"];

export function buildAcceleratorUiWorkflowMcpToolResponse(args: {
  toolName: AcceleratorUiWorkflowMcpToolName;
  input: z.input<typeof AcceleratorUiWorkflowMcpToolArgsSchema>;
}) {
  const parsed = AcceleratorUiWorkflowMcpToolArgsSchema.parse(args.input);
  const tool = ACCELERATOR_UI_WORKFLOW_MCP_TOOLS.find((item) => item.name === args.toolName);
  if (!tool) throw new Error(`Unknown accelerator UI workflow MCP tool: ${args.toolName}`);

  const releaseId = parsed.scope.releaseId ?? buildAcceleratorPrimitiveRelease().releaseId;
  const lineage = buildAcceleratorUiWorkflowLineage({
    ...parsed.scope,
    releaseId,
    sourceEventId: parsed.sourceEventId,
    primitiveRunId: parsed.primitiveRunId,
    workflowRunId: parsed.workflowRunId,
  });
  return {
    schema: "accelerator.ui_workflow_mcp.tool_result" as const,
    version: 1 as const,
    toolName: args.toolName,
    primitiveId: tool.primitiveId,
    runtimeRoute: "primitive_runtime" as const,
    policyDecision: "deny" as const,
    deniedReason: "server_policy_context_required",
    releaseId,
    auditLogId: buildMcpAuditLogId(args.toolName, releaseId, lineage, parsed.idempotencyKey),
    serverLoadedContextOnly: false,
    contextSource: "template_scope_only" as const,
    lineage,
    cacheTags: buildUiWorkflowCacheTags(parsed.scope, releaseId),
  };
}

export function buildAcceleratorUiWorkflowMcpResourcePayload(args: {
  contextSource?: "durable_server_loader" | "template_scope_only";
  hierarchy?: unknown;
  resourceName: string;
  serverLoadedContextOnly?: boolean;
  uri: string;
  variables: Record<string, string>;
  releaseId?: string | null;
}) {
  const release = buildAcceleratorPrimitiveRelease();
  const releaseId = args.releaseId ?? release.releaseId;
  const serverLoadedContextOnly = args.serverLoadedContextOnly === true;
  if (serverLoadedContextOnly && !args.hierarchy) {
    throw new Error("serverLoadedContextOnly requires a durable server-loaded hierarchy.");
  }
  return {
    schema: "accelerator.ui_workflow_mcp.resource" as const,
    version: 1 as const,
    resourceName: args.resourceName,
    uri: args.uri,
    releaseId,
    policyVersion: release.policyVersion,
    redactionMode: "policy_redacted" as const,
    serverLoadedContextOnly,
    contextSource: args.contextSource ?? "template_scope_only",
    lineage: buildAcceleratorUiWorkflowLineage({ ...args.variables, releaseId }),
    scope: args.variables,
    hierarchy: args.hierarchy ?? null,
  };
}

function buildUiWorkflowCacheTags(scope: z.infer<typeof UiWorkflowMcpScopeSchema>, releaseId: string) {
  return [
    `tenant:${scope.tenantId}`,
    `portal:${scope.portalId}`,
    `solution:${scope.solutionId}`,
    `release:${releaseId}`,
    "runtime-family:accelerator",
    "policy:redacted",
  ];
}

function buildMcpAuditLogId(toolName: string, releaseId: string, lineage: readonly string[], idempotencyKey?: string) {
  return `mcp_audit_${hashAcceleratorPrimitiveValue({
    toolName,
    releaseId,
    lineage,
    idempotencyKey: idempotencyKey ?? null,
  }).slice(0, 24)}`;
}

function buildAcceleratorUiWorkflowLineage(args: {
  tenantId?: string;
  solutionId?: string;
  portalId?: string;
  objectId?: string;
  releaseId?: string;
  sourceEventId?: string;
  primitiveRunId?: string;
  runId?: string;
  workflowRunId?: string;
}) {
  return [
    args.tenantId ? `tenant:${args.tenantId}` : null,
    args.solutionId ? `solution:${args.solutionId}` : null,
    args.portalId ? `portal:${args.portalId}` : null,
    args.releaseId ? `release:${args.releaseId}` : null,
    args.objectId ? `object:${args.objectId}` : null,
    args.sourceEventId ? `source_event:${args.sourceEventId}` : null,
    args.primitiveRunId || args.runId ? `primitive_run:${args.primitiveRunId ?? args.runId}` : null,
    args.workflowRunId ? `workflow_run:${args.workflowRunId}` : null,
  ].filter((value): value is string => Boolean(value));
}
