import { PACK_CACHE_TAGS } from "./cache-tags";
import { baseScopedSecurity, lifecycle, policyBinding, resourceBinding } from "./lifecycle";
import type {
  AcceleratorPrimitiveContract,
  AcceleratorPrimitiveKind,
  AcceleratorPrimitiveSurface,
} from "./types";

const EXTERNAL_AUTHORITY_CACHE_TAGS = [
  "accelerator-external-authority:{tenantId}:{portalId}",
  PACK_CACHE_TAGS.primitiveRelease,
] as const;

const REVIEW_CACHE_TAGS = [
  "accelerator-review-queue:{tenantId}:{portalId}",
  "accelerator-managed-object:{tenantId}:{portalId}:{objectId}",
  PACK_CACHE_TAGS.primitiveRelease,
] as const;

const AUTOMATION_CACHE_TAGS = [
  "accelerator-automation-rule:{tenantId}:{portalId}",
  PACK_CACHE_TAGS.primitiveRelease,
] as const;

export const ACCELERATOR_EXTERNAL_AUTHORITY_PRIMITIVE_IDS = [
  "accelerator.external.bind_object",
  "accelerator.external.define_field_authority",
  "accelerator.external.detect_conflict",
  "accelerator.external.resolve_conflict",
] as const;

export const ACCELERATOR_REVIEW_APPROVAL_PRIMITIVE_IDS = [
  "accelerator.review.open",
  "accelerator.review.decide",
  "accelerator.truth.promote",
  "accelerator.output.supersede",
] as const;

export const ACCELERATOR_AUTOMATION_RULE_PRIMITIVE_IDS = [
  "accelerator.automation.rule_bind",
  "accelerator.automation.evaluate_trigger",
  "accelerator.automation.dispatch_action",
  "accelerator.automation.record_execution",
] as const;

type ExternalAuthorityPrimitiveId = typeof ACCELERATOR_EXTERNAL_AUTHORITY_PRIMITIVE_IDS[number];
type ReviewApprovalPrimitiveId = typeof ACCELERATOR_REVIEW_APPROVAL_PRIMITIVE_IDS[number];
type AutomationRulePrimitiveId = typeof ACCELERATOR_AUTOMATION_RULE_PRIMITIVE_IDS[number];
type PlatformOperationPrimitiveId =
  | ExternalAuthorityPrimitiveId
  | ReviewApprovalPrimitiveId
  | AutomationRulePrimitiveId;

export const ACCELERATOR_PLATFORM_OPERATION_PRIMITIVE_CONTRACTS: readonly AcceleratorPrimitiveContract[] = [{
  ...platformOperationContract("accelerator.external.bind_object", "mutate", "Bind a tenant managed object to its external source-of-truth object and persist hash-ref authority metadata.", {
    reads: ["object-system.source_events", "object-system.portal_objects", "external.system_registry"],
    writes: ["external.object_bindings", "external.source_payload_refs"],
    emits: ["external.object_bound"],
    cacheTags: EXTERNAL_AUTHORITY_CACHE_TAGS,
    resources: [
      resourceBinding("resource.source_event_store", ["read"]),
      resourceBinding("resource.portal_object_store", ["read"]),
      resourceBinding("resource.external_authority_store", ["read", "write", "emit"]),
    ],
    permissionClass: "accelerator.external_authority.write",
  }),
}, {
  ...platformOperationContract("accelerator.external.define_field_authority", "mutate", "Define field-level authority rules for external systems so writes, patches, and review gates are enforceable.", {
    reads: ["external.object_bindings", "tenant.object_schema"],
    writes: ["external.field_authority_rules"],
    emits: ["external.field_authority_defined"],
    cacheTags: EXTERNAL_AUTHORITY_CACHE_TAGS,
    resources: [
      resourceBinding("resource.external_authority_store", ["read", "write", "emit"]),
      resourceBinding("resource.portal_object_store", ["read"], false),
    ],
    permissionClass: "accelerator.external_authority.write",
  }),
}, {
  ...platformOperationContract("accelerator.external.detect_conflict", "query", "Detect conflicts between external source authority, CoArray derived cache fields, and operator-review fields without mutating truth.", {
    reads: ["object-system.source_events", "external.object_bindings", "external.field_authority_rules", "object-system.portal_objects"],
    writes: [],
    emits: ["external.conflict_detected"],
    cacheTags: EXTERNAL_AUTHORITY_CACHE_TAGS,
    resources: [
      resourceBinding("resource.source_event_store", ["read"]),
      resourceBinding("resource.external_authority_store", ["read"]),
      resourceBinding("resource.portal_object_store", ["read"]),
    ],
    permissionClass: "accelerator.external_authority.read",
    mutationPolicy: "none",
    consistency: "derived_read",
  }),
}, {
  ...platformOperationContract("accelerator.external.resolve_conflict", "mutate", "Resolve an external-authority conflict by applying the configured conflict policy or opening governed review.", {
    reads: ["external.conflict_report", "external.field_authority_rules", "object-system.portal_objects"],
    writes: ["object-system.object_events", "review_queue.items", "external.conflict_receipts"],
    emits: ["external.conflict_resolved"],
    cacheTags: [...EXTERNAL_AUTHORITY_CACHE_TAGS, ...REVIEW_CACHE_TAGS],
    resources: [
      resourceBinding("resource.external_authority_store", ["read", "write", "emit"]),
      resourceBinding("resource.portal_object_store", ["read", "write", "emit"]),
      resourceBinding("resource.review_queue_store", ["write", "emit"], false),
    ],
    permissionClass: "accelerator.external_authority.resolve",
  }),
}, {
  ...platformOperationContract("accelerator.review.open", "mutate", "Open a review item over a provisional AI, tool, source, or writeback output with immutable evidence references.", {
    reads: ["object-system.portal_objects", "output.receipts", "accelerator_primitive_runs"],
    writes: ["review_queue.items"],
    emits: ["review.opened"],
    cacheTags: REVIEW_CACHE_TAGS,
    resources: [
      resourceBinding("resource.portal_object_store", ["read"]),
      resourceBinding("resource.output_receipt_store", ["read"], false),
      resourceBinding("resource.primitive_run_store", ["read"], false),
      resourceBinding("resource.review_queue_store", ["write", "emit"]),
    ],
    permissionClass: "accelerator.review.write",
  }),
}, {
  ...platformOperationContract("accelerator.review.decide", "mutate", "Persist an operator review decision and emit downstream promotion, rejection, or rework events.", {
    reads: ["review_queue.items", "object-system.portal_objects"],
    writes: ["review_queue.decisions", "object-system.object_events", "object-system.projection_effects"],
    emits: ["review.decided"],
    cacheTags: REVIEW_CACHE_TAGS,
    resources: [
      resourceBinding("resource.review_queue_store", ["read", "write", "emit"]),
      resourceBinding("resource.portal_object_store", ["read", "write", "emit"], false),
      resourceBinding("resource.object_projection_store", ["emit"], false),
    ],
    permissionClass: "accelerator.review.decide",
  }),
}, {
  ...platformOperationContract("accelerator.truth.promote", "mutate", "Promote reviewed output into canonical managed-object truth while preserving provenance and review receipts.", {
    reads: ["review_queue.decisions", "object-system.object_projections", "output.receipts"],
    writes: ["object-system.portal_objects", "object-system.object_events", "truth.promotion_receipts"],
    emits: ["truth.promoted"],
    cacheTags: REVIEW_CACHE_TAGS,
    resources: [
      resourceBinding("resource.review_queue_store", ["read"]),
      resourceBinding("resource.object_projection_store", ["read"]),
      resourceBinding("resource.output_receipt_store", ["read", "write"], false),
      resourceBinding("resource.portal_object_store", ["read", "write", "emit"]),
    ],
    permissionClass: "accelerator.truth.promote",
  }),
}, {
  ...platformOperationContract("accelerator.output.supersede", "mutate", "Supersede a previously emitted output artifact with an auditable replacement receipt and projection invalidation.", {
    reads: ["output.receipts", "object-system.object_projections"],
    writes: ["output.receipts", "object-system.projection_effects"],
    emits: ["output.superseded"],
    cacheTags: REVIEW_CACHE_TAGS,
    resources: [
      resourceBinding("resource.output_receipt_store", ["read", "write", "emit"]),
      resourceBinding("resource.object_projection_store", ["read", "write", "emit"], false),
    ],
    permissionClass: "accelerator.output.supersede",
  }),
}, {
  ...platformOperationContract("accelerator.automation.rule_bind", "mutate", "Bind an automation rule to tenant object, portal, connector, request, or primitive-event sources.", {
    reads: ["automation.rule_templates", "tenant.policy", "primitive.manifest"],
    writes: ["automation.rules"],
    emits: ["automation.rule_bound"],
    cacheTags: AUTOMATION_CACHE_TAGS,
    resources: [
      resourceBinding("resource.automation_rule_store", ["read", "write", "emit"]),
      resourceBinding("resource.release_graph_store", ["read"], false),
    ],
    permissionClass: "accelerator.automation.rule.write",
  }),
}, {
  ...platformOperationContract("accelerator.automation.evaluate_trigger", "query", "Evaluate a tenant automation trigger against current runtime events without dispatching side effects.", {
    reads: ["automation.rules", "object-system.object_events", "request_store.requests", "connector.health"],
    writes: [],
    emits: ["automation.trigger_evaluated"],
    cacheTags: AUTOMATION_CACHE_TAGS,
    resources: [
      resourceBinding("resource.automation_rule_store", ["read"]),
      resourceBinding("resource.portal_object_store", ["read"], false),
      resourceBinding("resource.request_store", ["read"], false),
    ],
    permissionClass: "accelerator.automation.rule.read",
    mutationPolicy: "none",
    consistency: "derived_read",
  }),
}, {
  ...platformOperationContract("accelerator.automation.dispatch_action", "mutate", "Dispatch a rule-approved automation action to primitive runtime, connector runtime, or request delivery queues.", {
    reads: ["automation.rules", "automation.trigger_evaluations", "primitive.manifest"],
    writes: ["automation.dispatches", "background_jobs"],
    emits: ["automation.action_dispatched"],
    cacheTags: AUTOMATION_CACHE_TAGS,
    resources: [
      resourceBinding("resource.automation_rule_store", ["read"]),
      resourceBinding("resource.automation_execution_store", ["write", "emit"]),
      resourceBinding("resource.queue", ["emit"], false),
    ],
    permissionClass: "accelerator.automation.dispatch",
  }),
}, {
  ...platformOperationContract("accelerator.automation.record_execution", "mutate", "Record automation execution evidence, primitive run linkage, outputs, errors, and retry posture for operators.", {
    reads: ["automation.dispatches", "accelerator_primitive_runs"],
    writes: ["automation.executions"],
    emits: ["automation.execution_recorded"],
    cacheTags: AUTOMATION_CACHE_TAGS,
    resources: [
      resourceBinding("resource.automation_execution_store", ["read", "write", "emit"]),
      resourceBinding("resource.primitive_run_store", ["read"], false),
    ],
    permissionClass: "accelerator.automation.execution.write",
  }),
}];

function platformOperationContract(
  primitiveId: PlatformOperationPrimitiveId,
  kind: AcceleratorPrimitiveKind,
  description: string,
  args: {
    reads: readonly string[];
    writes: readonly string[];
    emits: readonly string[];
    cacheTags: readonly string[];
    resources: readonly ReturnType<typeof resourceBinding>[];
    permissionClass: string;
    mutationPolicy?: ReturnType<typeof policyBinding>["mutationPolicy"];
    consistency?: Parameters<typeof lifecycle>[0]["consistency"];
    surfaces?: readonly AcceleratorPrimitiveSurface[];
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
    surfaces: args.surfaces ?? ["worker", "operator", "mcp"],
    security: baseScopedSecurity(),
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
