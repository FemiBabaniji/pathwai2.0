import { PACK_CACHE_TAGS } from "./cache-tags";
import { baseScopedSecurity, lifecycle, policyBinding, resourceBinding } from "./lifecycle";
import type {
  AcceleratorPrimitiveContract,
  AcceleratorPrimitiveKind,
  AcceleratorPrimitiveSurface,
} from "./types";

const CONTROL_CACHE_TAGS = [
  "accelerator-portal-runtime:{tenantId}:{portalId}",
  PACK_CACHE_TAGS.primitiveRelease,
] as const;

export const ACCELERATOR_CONTROL_PLANE_PRIMITIVE_IDS = [
  "accelerator.release.bind_graph",
  "accelerator.projection.materialize_outbox",
  "accelerator.snapshot.read_runtime",
  "accelerator.lineage.read_timeline",
  "accelerator.request.create",
  "accelerator.request.dispatch",
  "accelerator.request.capture_response",
  "accelerator.request.evaluate_completion",
] as const;

export type AcceleratorControlPlanePrimitiveId = typeof ACCELERATOR_CONTROL_PLANE_PRIMITIVE_IDS[number];

export const ACCELERATOR_CONTROL_PLANE_PRIMITIVE_CONTRACTS: readonly AcceleratorPrimitiveContract[] = [{
  ...controlContract("accelerator.release.bind_graph", "mutate", "Persist a release graph that binds primitives, resources, widgets, workflows, policies, vector schema, MCP schema, and cache tags.", {
    reads: ["primitive.manifest", "resource.registry", "widget.manifest", "workflow.versions", "policy.model", "vector.schema", "mcp.schema"],
    writes: ["control-plane.release_graph_store", "accelerator_primitive_releases"],
    emits: ["release.graph_bound"],
    cacheTags: [...CONTROL_CACHE_TAGS, "accelerator-release-graph:{tenantId}:{portalId}:{releaseId}"],
    surfaces: ["operator", "worker"],
    resources: [
      resourceBinding("resource.release_graph_store", ["read", "write", "emit"]),
      resourceBinding("resource.portal_runtime_store", ["read", "write"]),
      resourceBinding("resource.next_data_cache", ["emit"], false),
    ],
    permissionClass: "accelerator.release_graph.write",
    consistency: "atomic_portal_mutation",
  }),
}, {
  ...controlContract("accelerator.projection.materialize_outbox", "project", "Drain projection outbox rows into widget, MCP, vector, block-pocket, records, notification, and runtime status projections.", {
    reads: ["control-plane.projection_outbox", "object-system.projection_effects", "accelerator_primitive_runs"],
    writes: ["object-system.object_projections", "accelerator_projection_statuses", "block_pocket.index_status", "vector.refresh_markers", "mcp.advertised_resources"],
    emits: ["projection.outbox_materialized"],
    cacheTags: [PACK_CACHE_TAGS.widgetProjection, PACK_CACHE_TAGS.blockPocketIndex, PACK_CACHE_TAGS.vectorSourceContext, ...CONTROL_CACHE_TAGS],
    surfaces: ["worker", "operator"],
    resources: [
      resourceBinding("resource.projection_outbox_store", ["read", "write", "emit"]),
      resourceBinding("resource.object_projection_store", ["read", "write", "emit"]),
      resourceBinding("resource.queue", ["emit"], false),
      resourceBinding("resource.next_data_cache", ["emit"], false),
    ],
    permissionClass: "accelerator.projection_outbox.write",
  }),
}, {
  ...controlContract("accelerator.snapshot.read_runtime", "query", "Read current runtime state for a tenant, portal, and release without touching UI render state.", {
    reads: ["control-plane.release_graph", "accelerator_primitive_runs", "accelerator_workflow_runs", "accelerator_projection_statuses", "connector.health", "request.status"],
    writes: [],
    emits: ["runtime.snapshot_read"],
    cacheTags: CONTROL_CACHE_TAGS,
    surfaces: ["operator", "mcp", "ai", "worker"],
    resources: [
      resourceBinding("resource.runtime_snapshot_store", ["read"]),
      resourceBinding("resource.release_graph_store", ["read"]),
      resourceBinding("resource.request_store", ["read"], false),
    ],
    permissionClass: "accelerator.runtime_snapshot.read",
    mutationPolicy: "none",
    consistency: "derived_read",
  }),
}, {
  ...controlContract("accelerator.lineage.read_timeline", "query", "Read a time-ordered lineage timeline across source events, object events, request events, primitive runs, workflow blocks, and projections.", {
    reads: ["object-system.source_events", "object-system.object_events", "block_stream.events", "request.events", "accelerator_primitive_runs", "accelerator_workflow_block_runs", "accelerator_projection_statuses"],
    writes: [],
    emits: ["lineage.timeline_read"],
    cacheTags: ["accelerator-lineage-timeline:{tenantId}:{portalId}:{releaseId}", ...CONTROL_CACHE_TAGS],
    surfaces: ["operator", "mcp", "ai", "worker"],
    resources: [
      resourceBinding("resource.lineage_timeline_store", ["read"]),
      resourceBinding("resource.source_event_store", ["read"]),
      resourceBinding("resource.portal_object_store", ["read"]),
      resourceBinding("resource.request_store", ["read"], false),
    ],
    permissionClass: "accelerator.lineage.read",
    mutationPolicy: "none",
    consistency: "derived_read",
  }),
}, {
  ...controlContract("accelerator.request.create", "mutate", "Create a request as a versioned block sequence tied to tenant, portal, object, release, requester, due date, and policy.", {
    reads: ["control-plane.request_templates", "object-system.portal_objects", "tenant.policy"],
    writes: ["request_store.requests", "block_stream.request_blocks"],
    emits: ["request.created"],
    cacheTags: requestCacheTags(),
    surfaces: ["operator", "worker", "mcp"],
    resources: requestMutationResources(["resource.block_stream_store"]),
    permissionClass: "accelerator.request.write",
    consistency: "atomic_portal_mutation",
  }),
}, {
  ...controlContract("accelerator.request.dispatch", "mutate", "Dispatch or schedule a request through approved delivery adapters and write auditable delivery state.", {
    reads: ["request_store.requests", "tenant.delivery_policy"],
    writes: ["request_store.dispatches", "delivery.outbox"],
    emits: ["request.dispatched"],
    cacheTags: requestCacheTags(),
    surfaces: ["operator", "worker"],
    resources: requestMutationResources(["resource.delivery_adapter", "resource.queue"], { includePortalObjectStore: false }),
    permissionClass: "accelerator.request.dispatch",
    consistency: "atomic_portal_mutation",
  }),
}, {
  ...controlContract("accelerator.request.capture_response", "ingest", "Capture member or client response payloads into source events before request response blocks mutate state.", {
    reads: ["request_store.requests", "source.raw_payload"],
    writes: ["object-system.source_events", "request_store.responses", "block_stream.response_blocks"],
    emits: ["request.response_captured"],
    cacheTags: requestCacheTags(),
    surfaces: ["portal", "operator", "worker", "mcp"],
    resources: [
      ...requestMutationResources(["resource.block_stream_store"], { includePortalObjectStore: false }),
      resourceBinding("resource.source_event_store", ["write", "emit"]),
    ],
    permissionClass: "accelerator.request.response.write",
    consistency: "atomic_portal_mutation",
  }),
}, {
  ...controlContract("accelerator.request.evaluate_completion", "project", "Evaluate completion from block answers, required evidence, policy, and freshness rules, then write status and next action projection.", {
    reads: ["request_store.requests", "request_store.responses", "object-system.object_projections", "tenant.policy"],
    writes: ["request_store.completion_state", "object-system.object_projections"],
    emits: ["request.completion_evaluated"],
    cacheTags: requestCacheTags(),
    surfaces: ["worker", "operator", "mcp", "ai"],
    resources: [
      resourceBinding("resource.request_store", ["read", "write", "emit"]),
      resourceBinding("resource.object_projection_store", ["read", "write", "emit"]),
      resourceBinding("resource.queue", ["emit"], false),
    ],
    permissionClass: "accelerator.request.evaluate",
  }),
}];

function controlContract(
  primitiveId: AcceleratorControlPlanePrimitiveId,
  kind: AcceleratorPrimitiveKind,
  description: string,
  args: {
    reads: readonly string[];
    writes: readonly string[];
    emits: readonly string[];
    cacheTags: readonly string[];
    surfaces: readonly AcceleratorPrimitiveSurface[];
    resources: readonly ReturnType<typeof resourceBinding>[];
    permissionClass: string;
    mutationPolicy?: ReturnType<typeof policyBinding>["mutationPolicy"];
    consistency?: Parameters<typeof lifecycle>[0]["consistency"];
  },
): AcceleratorPrimitiveContract {
  return {
    primitiveId,
    description,
    kind,
    reads: args.reads,
    writes: args.writes,
    emits: args.emits,
    cacheTags: args.cacheTags,
    surfaces: args.surfaces,
    security: baseScopedSecurity({ exposesRawContent: primitiveId === "accelerator.request.capture_response" }),
    lifecycle: lifecycle({
      inputSchema: `${primitiveId}.input`,
      outputSchema: `${primitiveId}.output`,
      eventPrefix: primitiveId.replace("accelerator.", "").replaceAll(".", "_"),
      consistency: args.consistency,
      compensationPolicy: args.mutationPolicy === "none" ? "none" : undefined,
    }),
    resourceBindings: args.resources,
    policyBinding: policyBinding({
      permissionClass: args.permissionClass,
      mutationPolicy: args.mutationPolicy,
    }),
  };
}

function requestCacheTags() {
  return [
    "accelerator-request:{tenantId}:{portalId}",
    "accelerator-request-state:{tenantId}:{portalId}:{releaseId}",
    PACK_CACHE_TAGS.blockPocketIndex,
    ...CONTROL_CACHE_TAGS,
  ] as const;
}

function requestMutationResources(
  extraResourceIds: readonly string[],
  options: { includePortalObjectStore?: boolean } = {},
) {
  return [
    resourceBinding("resource.request_store", ["read", "write", "emit"]),
    ...(options.includePortalObjectStore === false ? [] : [resourceBinding("resource.portal_object_store", ["read"], false)]),
    ...extraResourceIds.map((resourceId) => resourceBinding(resourceId, ["read", "write", "emit"], resourceId !== "resource.queue")),
  ];
}
