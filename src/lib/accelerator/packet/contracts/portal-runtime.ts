import { PACK_CACHE_TAGS } from "./cache-tags";
import { baseScopedSecurity, lifecycle, policyBinding, resourceBinding } from "./lifecycle";
import type { AcceleratorPrimitiveContract } from "./types";

export const ACCELERATOR_PORTAL_RUNTIME_PRIMITIVE_CONTRACTS: readonly AcceleratorPrimitiveContract[] = [{
  primitiveId: "accelerator.portal.instantiate_solution",
  description: "Turn a published solution blueprint into a running headless portal business runtime.",
  kind: "mutate",
  reads: [
    "operator-solution.design_session",
    "portal-builder.blueprint_release",
    "tenant.security_context",
  ],
  writes: [
    "accelerator.portal_instances",
    "accelerator_release_graph",
    "accelerator_runtime_state_transitions",
    "accelerator_solution_connector_bindings",
  ],
  emits: [
    "portal.instantiated",
    "release_graph.bound",
    "source_mappings.bound",
  ],
  cacheTags: [
    "accelerator-portal-runtime:{tenantId}:{portalId}",
    PACK_CACHE_TAGS.primitiveRelease,
    PACK_CACHE_TAGS.widgetProjection,
  ],
  surfaces: ["operator", "worker"],
  security: baseScopedSecurity(),
  lifecycle: lifecycle({
    inputSchema: "accelerator.portal.instantiate_solution.input",
    outputSchema: "accelerator.portal.instantiate_solution.output",
    eventPrefix: "portal_instantiate_solution",
    consistency: "atomic_portal_mutation",
  }),
  resourceBindings: [
    resourceBinding("resource.operator_solution_store", ["read"]),
    resourceBinding("resource.portal_blueprint_release_store", ["read"]),
    resourceBinding("resource.portal_runtime_store", ["read", "write", "emit"]),
    resourceBinding("resource.queue", ["emit"], false),
  ],
  policyBinding: policyBinding({ permissionClass: "accelerator.portal.instantiate_solution" }),
}];
