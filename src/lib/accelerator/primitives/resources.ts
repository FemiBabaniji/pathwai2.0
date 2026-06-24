import type {
  AcceleratorPrimitiveContract,
  AcceleratorPrimitiveKind,
  AcceleratorPrimitiveResourceBinding,
} from "@/lib/accelerator/packet/primitive-contracts";
import { ACCELERATOR_CONTROL_PLANE_RESOURCES } from "./control-plane-resources";
import { ACCELERATOR_PLATFORM_OPERATION_RESOURCES } from "./platform-operation-resources";
import type { AcceleratorPrimitiveScope } from "./policy";

export type AcceleratorResourceAuthMode = "tenant" | "service" | "actor";
export type AcceleratorResourceEnvironment = "database" | "storage" | "vector" | "cache" | "adapter" | "queue";
export type AcceleratorResourceRateLimitClass = "none" | "interactive" | "background" | "bulk" | "mcp";

export type AcceleratorResourceDefinition = {
  resourceId: string;
  description: string;
  authMode: AcceleratorResourceAuthMode;
  tenantScoped: boolean;
  rateLimitClass: AcceleratorResourceRateLimitClass;
  environment: AcceleratorResourceEnvironment;
  cachePolicy: "none" | "read_through" | "runtime_invalidated";
  allowedPrimitiveKinds: readonly AcceleratorPrimitiveKind[];
  observabilityLabels: readonly string[];
  version: string;
};

export type AcceleratorPrimitiveResourceHandle = {
  resourceId: string;
  authMode: AcceleratorResourceAuthMode;
  tenantScoped: boolean;
  rateLimitClass: AcceleratorResourceRateLimitClass;
  environment: AcceleratorResourceEnvironment;
  version: string;
  access: AcceleratorPrimitiveResourceBinding["access"];
  required: boolean;
  tenantId: string;
  portalId: string | null;
  observabilityLabels: readonly string[];
};

export const ACCELERATOR_RESOURCE_REGISTRY_SCHEMA = "accelerator.resource_registry";
export const ACCELERATOR_RESOURCE_REGISTRY_VERSION = 1;

export const ACCELERATOR_RESOURCE_REGISTRY = [{
  resourceId: "resource.pack_store",
  description: "Founder portal data-pack materialized view and gated sidecar state.",
  authMode: "tenant",
  tenantScoped: true,
  rateLimitClass: "interactive",
  environment: "database",
  cachePolicy: "runtime_invalidated",
  allowedPrimitiveKinds: ["query", "ingest", "mutate", "project", "render"],
  observabilityLabels: ["pack", "portal_state"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.portal_state_store",
  description: "Published engagement portal state and atomic mutation RPC boundary.",
  authMode: "tenant",
  tenantScoped: true,
  rateLimitClass: "interactive",
  environment: "database",
  cachePolicy: "runtime_invalidated",
  allowedPrimitiveKinds: ["ingest", "mutate", "project", "render"],
  observabilityLabels: ["portal_state", "atomic_mutation"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.document_store",
  description: "Uploaded document metadata and storage references.",
  authMode: "actor",
  tenantScoped: true,
  rateLimitClass: "background",
  environment: "storage",
  cachePolicy: "runtime_invalidated",
  allowedPrimitiveKinds: ["ingest", "mutate", "query", "index"],
  observabilityLabels: ["documents"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.document_context_store",
  description: "Extracted document context rows and chunk records.",
  authMode: "tenant",
  tenantScoped: true,
  rateLimitClass: "background",
  environment: "database",
  cachePolicy: "runtime_invalidated",
  allowedPrimitiveKinds: ["ingest", "index", "query"],
  observabilityLabels: ["document_context"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.data_layer_field_store",
  description: "Industry-neutral data-layer field values, source evidence, and form prefill suggestions derived from documents, forms, and operator overrides.",
  authMode: "tenant",
  tenantScoped: true,
  rateLimitClass: "interactive",
  environment: "database",
  cachePolicy: "runtime_invalidated",
  allowedPrimitiveKinds: ["ingest", "mutate", "project", "query"],
  observabilityLabels: ["data_layer_fields", "field_evidence", "form_prefill"],
  version: "2026-05-21.1",
}, {
  resourceId: "resource.vector_store",
  description: "Embedding-backed context search for documents, answers, and pockets.",
  authMode: "service",
  tenantScoped: true,
  rateLimitClass: "background",
  environment: "vector",
  cachePolicy: "runtime_invalidated",
  allowedPrimitiveKinds: ["index", "route", "query"],
  observabilityLabels: ["vector"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.block_stream_store",
  description: "Hash-linked portal block streams and AI-readable lineage packets.",
  authMode: "tenant",
  tenantScoped: true,
  rateLimitClass: "interactive",
  environment: "database",
  cachePolicy: "runtime_invalidated",
  allowedPrimitiveKinds: ["ingest", "mutate", "index", "route", "query"],
  observabilityLabels: ["block_stream"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.queue",
  description: "Transactional outbox and background job queue.",
  authMode: "service",
  tenantScoped: true,
  rateLimitClass: "background",
  environment: "queue",
  cachePolicy: "none",
  allowedPrimitiveKinds: ["ingest", "mutate", "index", "project"],
  observabilityLabels: ["outbox", "background_jobs"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.mcp_adapter",
  description: "MCP discovery and tool/resource adapter over primitive runtime metadata.",
  authMode: "service",
  tenantScoped: true,
  rateLimitClass: "mcp",
  environment: "adapter",
  cachePolicy: "runtime_invalidated",
  allowedPrimitiveKinds: ["query", "route"],
  observabilityLabels: ["mcp"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.next_data_cache",
  description: "Next Data Cache tag invalidation resource.",
  authMode: "service",
  tenantScoped: true,
  rateLimitClass: "none",
  environment: "cache",
  cachePolicy: "runtime_invalidated",
  allowedPrimitiveKinds: ["ingest", "mutate", "index", "project", "query", "render"],
  observabilityLabels: ["next_cache"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.operator_solution_store",
  description: "Operator solution design sessions and production solution builder state.",
  authMode: "tenant",
  tenantScoped: true,
  rateLimitClass: "interactive",
  environment: "database",
  cachePolicy: "read_through",
  allowedPrimitiveKinds: ["mutate", "query"],
  observabilityLabels: ["operator_solution", "solution_builder"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.portal_blueprint_release_store",
  description: "Published portal blueprint releases and release-scoped builder manifests.",
  authMode: "tenant",
  tenantScoped: true,
  rateLimitClass: "interactive",
  environment: "database",
  cachePolicy: "read_through",
  allowedPrimitiveKinds: ["mutate", "query"],
  observabilityLabels: ["portal_blueprint", "release"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.portal_runtime_store",
  description: "Portal instances, release graphs, runtime transitions, and projection outbox state.",
  authMode: "tenant",
  tenantScoped: true,
  rateLimitClass: "interactive",
  environment: "database",
  cachePolicy: "runtime_invalidated",
  allowedPrimitiveKinds: ["mutate", "query", "project", "route"],
  observabilityLabels: ["portal_runtime", "state_engine"],
  version: "2026-05-16.1",
}, ...ACCELERATOR_CONTROL_PLANE_RESOURCES, {
  resourceId: "resource.source_event_store",
  description: "Durable source event ledger for raw and normalized external payloads.",
  authMode: "service",
  tenantScoped: true,
  rateLimitClass: "background",
  environment: "database",
  cachePolicy: "runtime_invalidated",
  allowedPrimitiveKinds: ["ingest", "mutate", "query"],
  observabilityLabels: ["source_event", "object_orchestration"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.source_connector.airtable",
  description: "Airtable source connector metadata and normalized payload adapter.",
  authMode: "service",
  tenantScoped: true,
  rateLimitClass: "background",
  environment: "adapter",
  cachePolicy: "none",
  allowedPrimitiveKinds: ["ingest", "query"],
  observabilityLabels: ["source_connector", "airtable"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.source_connector.tally",
  description: "Tally response source connector metadata and webhook adapter.",
  authMode: "service",
  tenantScoped: true,
  rateLimitClass: "background",
  environment: "adapter",
  cachePolicy: "none",
  allowedPrimitiveKinds: ["ingest", "query"],
  observabilityLabels: ["source_connector", "tally"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.source_connector.webhook",
  description: "Signed webhook source connector metadata and normalization adapter.",
  authMode: "service",
  tenantScoped: true,
  rateLimitClass: "background",
  environment: "adapter",
  cachePolicy: "none",
  allowedPrimitiveKinds: ["ingest", "query"],
  observabilityLabels: ["source_connector", "webhook"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.source_connector.csv",
  description: "CSV import source connector metadata and row normalization adapter.",
  authMode: "actor",
  tenantScoped: true,
  rateLimitClass: "bulk",
  environment: "adapter",
  cachePolicy: "none",
  allowedPrimitiveKinds: ["ingest", "query"],
  observabilityLabels: ["source_connector", "csv"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.portal_object_store",
  description: "Canonical portal object store and object event ledger.",
  authMode: "tenant",
  tenantScoped: true,
  rateLimitClass: "interactive",
  environment: "database",
  cachePolicy: "runtime_invalidated",
  allowedPrimitiveKinds: ["mutate", "query", "route"],
  observabilityLabels: ["portal_object", "object_event"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.object_identity_index",
  description: "Source identity index for exact, candidate, conflict, and review-required object resolution.",
  authMode: "tenant",
  tenantScoped: true,
  rateLimitClass: "interactive",
  environment: "database",
  cachePolicy: "runtime_invalidated",
  allowedPrimitiveKinds: ["mutate", "query"],
  observabilityLabels: ["object_identity"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.business_function_registry",
  description: "Versioned registry of primitive-backed object business functions.",
  authMode: "tenant",
  tenantScoped: true,
  rateLimitClass: "interactive",
  environment: "database",
  cachePolicy: "read_through",
  allowedPrimitiveKinds: ["mutate", "query"],
  observabilityLabels: ["business_function"],
  version: "2026-05-16.1",
}, {
  resourceId: "resource.object_projection_store",
  description: "Object projection effect outbox and materialized projection status store.",
  authMode: "tenant",
  tenantScoped: true,
  rateLimitClass: "background",
  environment: "database",
  cachePolicy: "runtime_invalidated",
  allowedPrimitiveKinds: ["mutate", "project", "route", "query"],
  observabilityLabels: ["object_projection", "freshness"],
  version: "2026-05-16.1",
}, ...ACCELERATOR_PLATFORM_OPERATION_RESOURCES] as const satisfies readonly AcceleratorResourceDefinition[];

export function listAcceleratorResources() {
  return [...ACCELERATOR_RESOURCE_REGISTRY];
}

export function getAcceleratorResource(resourceId: string) {
  return ACCELERATOR_RESOURCE_REGISTRY.find((resource) => resource.resourceId === resourceId) ?? null;
}

export function buildAcceleratorResourceRegistryManifest(args: { generatedAt?: string | null } = {}) {
  return {
    schema: ACCELERATOR_RESOURCE_REGISTRY_SCHEMA,
    version: ACCELERATOR_RESOURCE_REGISTRY_VERSION,
    generatedAt: args.generatedAt ?? null,
    resources: listAcceleratorResources(),
  };
}

export function buildAcceleratorPrimitiveResourceHandles(args: {
  contract: Pick<AcceleratorPrimitiveContract, "primitiveId" | "kind" | "resourceBindings">;
  scope: Pick<AcceleratorPrimitiveScope, "tenantId" | "portalId">;
}): AcceleratorPrimitiveResourceHandle[] {
  return args.contract.resourceBindings.map((binding) => {
    const resource = getAcceleratorResource(binding.resourceId);
    if (!resource) {
      throw new Error(`Primitive ${args.contract.primitiveId} references unknown resource ${binding.resourceId}.`);
    }
    const allowedPrimitiveKinds: readonly AcceleratorPrimitiveKind[] = resource.allowedPrimitiveKinds;
    if (!allowedPrimitiveKinds.includes(args.contract.kind)) {
      throw new Error(`Primitive ${args.contract.primitiveId} cannot use ${binding.resourceId} for ${args.contract.kind}.`);
    }

    return {
      resourceId: resource.resourceId,
      authMode: resource.authMode,
      tenantScoped: resource.tenantScoped,
      rateLimitClass: resource.rateLimitClass,
      environment: resource.environment,
      version: resource.version,
      access: binding.access,
      required: binding.required,
      tenantId: args.scope.tenantId,
      portalId: args.scope.portalId ?? null,
      observabilityLabels: resource.observabilityLabels,
    };
  });
}

export function assertAcceleratorPrimitiveResourceAccess(args: {
  handle: AcceleratorPrimitiveResourceHandle;
  access: "read" | "write" | "emit";
}) {
  if (!args.handle.access.includes(args.access)) {
    throw new Error(`Resource ${args.handle.resourceId} does not grant ${args.access} access.`);
  }
  return args.handle;
}
