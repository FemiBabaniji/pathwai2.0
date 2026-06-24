import { PACK_CACHE_TAGS } from "./cache-tags";
import { baseScopedSecurity, lifecycle, policyBinding, resourceBinding } from "./lifecycle";
import type {
  AcceleratorPrimitiveContract,
  AcceleratorPrimitiveContractAlias,
  AcceleratorPrimitiveKind,
  AcceleratorPrimitiveSurface,
} from "./types";

const MANAGED_OBJECT_CACHE_TAGS = [
  "accelerator-managed-object:{tenantId}:{portalId}:{objectId}",
  "accelerator-review-queue:{tenantId}:{portalId}",
  PACK_CACHE_TAGS.primitiveRelease,
] as const;

export const ACCELERATOR_MANAGED_OBJECT_RUNTIME_PRIMITIVE_IDS = [
  "accelerator.questionnaire.dispatch.profile_refresh",
  "accelerator.questionnaire.dispatch.stale_refresh",
  "accelerator.tool.output.attach",
] as const;

export type AcceleratorManagedObjectRuntimePrimitiveId =
  typeof ACCELERATOR_MANAGED_OBJECT_RUNTIME_PRIMITIVE_IDS[number];

export const ACCELERATOR_MANAGED_OBJECT_RUNTIME_PRIMITIVE_CONTRACTS: readonly AcceleratorPrimitiveContract[] = [{
  ...managedObjectContract("accelerator.questionnaire.dispatch.profile_refresh", "mutate", "Dispatch a profile-refresh questionnaire for a tenant managed object through the request delivery boundary.", {
    reads: ["object-system.portal_objects", "questionnaire.contracts", "request_store.requests"],
    writes: ["request_store.requests", "delivery.outbox"],
    emits: ["questionnaire.profile_refresh_dispatched"],
    resources: [
      resourceBinding("resource.portal_object_store", ["read"]),
      resourceBinding("resource.request_store", ["read", "write", "emit"]),
      resourceBinding("resource.delivery_adapter", ["emit"], false),
      resourceBinding("resource.queue", ["emit"], false),
    ],
    permissionClass: "accelerator.questionnaire.dispatch",
  }),
}, {
  ...managedObjectContract("accelerator.questionnaire.dispatch.stale_refresh", "mutate", "Dispatch a stale-object refresh questionnaire when a managed object needs current member data before another cycle.", {
    reads: ["object-system.portal_objects", "questionnaire.contracts", "request_store.requests"],
    writes: ["request_store.requests", "delivery.outbox"],
    emits: ["questionnaire.stale_refresh_dispatched"],
    resources: [
      resourceBinding("resource.portal_object_store", ["read"]),
      resourceBinding("resource.request_store", ["read", "write", "emit"]),
      resourceBinding("resource.delivery_adapter", ["emit"], false),
      resourceBinding("resource.queue", ["emit"], false),
    ],
    permissionClass: "accelerator.questionnaire.dispatch",
  }),
}, {
  ...managedObjectContract("accelerator.tool.output.attach", "mutate", "Attach Temporal-backed tool output to a managed object as reviewable evidence before promotion or publication.", {
    reads: ["accelerator_primitive_runs", "object-system.portal_objects", "output.receipts"],
    writes: ["object-system.object_events", "review_queue.items", "object-system.object_projections"],
    emits: ["tool_output.attached_for_review"],
    resources: [
      resourceBinding("resource.primitive_run_store", ["read"]),
      resourceBinding("resource.portal_object_store", ["read", "write", "emit"]),
      resourceBinding("resource.output_receipt_store", ["read"]),
      resourceBinding("resource.review_queue_store", ["write", "emit"]),
      resourceBinding("resource.object_projection_store", ["emit"], false),
    ],
    permissionClass: "accelerator.tool_output.attach",
  }),
}];

export const ACCELERATOR_BUSINESS_FUNCTION_PRIMITIVE_ALIASES: readonly AcceleratorPrimitiveContractAlias[] = [{
  aliasId: "function.bfn.compute_profile_completeness",
  canonicalPrimitiveId: "accelerator.function.execute",
  aliasKind: "business_function",
  functionId: "function.bfn.compute_profile_completeness",
  description: "BFN business-function alias for computing member profile completeness through the projection-only function executor.",
  surfaces: ["worker", "operator", "mcp", "ai"],
  requiredPolicyGates: ["consent_verified"],
}, {
  aliasId: "function.bfn.summarize_founder_profile",
  canonicalPrimitiveId: "accelerator.function.execute",
  aliasKind: "business_function",
  functionId: "function.bfn.summarize_founder_profile",
  description: "BFN business-function alias for preparing a reviewed founder/member summary through the projection-only function executor.",
  surfaces: ["worker", "operator", "mcp", "ai"],
  requiredPolicyGates: ["consent_verified"],
}, {
  aliasId: "function.bfn.prepare_sponsor_profile",
  canonicalPrimitiveId: "accelerator.function.execute",
  aliasKind: "business_function",
  functionId: "function.bfn.prepare_sponsor_profile",
  description: "BFN business-function alias for emitting sponsor-facing profile output only after operator-approved output gates pass.",
  surfaces: ["worker", "operator", "mcp"],
  requiredPolicyGates: ["operator_approved_output"],
}];

export function listAcceleratorPrimitiveContractAliases() {
  return [...ACCELERATOR_BUSINESS_FUNCTION_PRIMITIVE_ALIASES];
}

export function resolveAcceleratorPrimitiveContractAlias(aliasId: string) {
  return ACCELERATOR_BUSINESS_FUNCTION_PRIMITIVE_ALIASES
    .find((alias) => alias.aliasId === aliasId)
    ?? null;
}

function managedObjectContract(
  primitiveId: AcceleratorManagedObjectRuntimePrimitiveId,
  kind: AcceleratorPrimitiveKind,
  description: string,
  args: {
    reads: readonly string[];
    writes: readonly string[];
    emits: readonly string[];
    resources: readonly ReturnType<typeof resourceBinding>[];
    permissionClass: string;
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
    cacheTags: MANAGED_OBJECT_CACHE_TAGS,
    surfaces: args.surfaces ?? ["operator", "worker", "mcp"],
    security: baseScopedSecurity(),
    lifecycle: lifecycle({
      inputSchema: `${primitiveId}.input`,
      outputSchema: `${primitiveId}.output`,
      eventPrefix: primitiveId.replace("accelerator.", "").replaceAll(".", "_"),
      consistency: "atomic_portal_mutation",
    }),
    resourceBindings: args.resources,
    policyBinding: policyBinding({ permissionClass: args.permissionClass }),
  };
}
