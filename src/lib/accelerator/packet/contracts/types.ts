import type { AcceleratorWidgetSet, AcceleratorWidgetSetKey } from "@/lib/accelerator/productization";

export const ACCELERATOR_PRIMITIVE_CONTRACT_MANIFEST_SCHEMA = "accelerator.primitive_contract_manifest";
export const ACCELERATOR_PRIMITIVE_CONTRACT_MANIFEST_VERSION = 1;

export type AcceleratorPrimitiveKind =
  | "query"
  | "ingest"
  | "mutate"
  | "project"
  | "index"
  | "route"
  | "render";

export type AcceleratorPrimitiveSurface =
  | "portal"
  | "operator"
  | "mcp"
  | "ai"
  | "vector"
  | "worker";

export type AcceleratorPrimitiveSecurity = {
  tenantScoped: boolean;
  founderScoped: boolean;
  exposesRawContent: boolean;
  redactionRequired: boolean;
};

export type AcceleratorPrimitiveIdempotency = {
  mode: "none" | "semantic_input";
  semanticKeyParts: readonly string[];
};

export type AcceleratorPrimitiveRetryPolicy = {
  maxAttempts: number;
  retryableErrorClasses: readonly string[];
};

export type AcceleratorPrimitiveLifecycle = {
  inputSchema: string;
  outputSchema: string;
  schemaFormat: "zod";
  schemaVersion: number;
  idempotency: AcceleratorPrimitiveIdempotency;
  consistency: "atomic_portal_mutation" | "derived_read" | "eventual_projection";
  retryPolicy: AcceleratorPrimitiveRetryPolicy;
  compensationPolicy: "none" | "mark_projection_stale" | "enqueue_reconcile";
  observability: {
    eventPrefix: string;
    metricsNamespace: string;
  };
  releaseCompatibility: {
    minManifestVersion: number;
    requiresKnownRelease: boolean;
  };
};

export type AcceleratorPrimitiveResourceBinding = {
  resourceId: string;
  access: readonly ("read" | "write" | "emit")[];
  required: boolean;
};

export type AcceleratorPrimitivePolicyBinding = {
  policyId: string;
  permissionClass: string;
  mutationPolicy: "none" | "runtime_only" | "proposal_or_runtime";
};

export type AcceleratorPrimitiveContract = {
  primitiveId: string;
  description: string;
  kind: AcceleratorPrimitiveKind;
  reads: readonly string[];
  writes: readonly string[];
  emits: readonly string[];
  cacheTags: readonly string[];
  surfaces: readonly AcceleratorPrimitiveSurface[];
  security: AcceleratorPrimitiveSecurity;
  lifecycle: AcceleratorPrimitiveLifecycle;
  resourceBindings: readonly AcceleratorPrimitiveResourceBinding[];
  policyBinding: AcceleratorPrimitivePolicyBinding;
};

export type AcceleratorPrimitiveContractAlias = {
  aliasId: string;
  canonicalPrimitiveId: string;
  aliasKind: "business_function";
  functionId: string;
  description: string;
  surfaces: readonly AcceleratorPrimitiveSurface[];
  requiredPolicyGates: readonly string[];
};

export type AcceleratorPrimitiveContractManifest = {
  schema: typeof ACCELERATOR_PRIMITIVE_CONTRACT_MANIFEST_SCHEMA;
  version: typeof ACCELERATOR_PRIMITIVE_CONTRACT_MANIFEST_VERSION;
  generatedAt: string | null;
  counts: {
    core: number;
    widget: number;
    aliases: number;
    total: number;
  };
  contracts: readonly AcceleratorPrimitiveContract[];
  aliases: readonly AcceleratorPrimitiveContractAlias[];
};

export type WidgetSetInput = AcceleratorWidgetSetKey | AcceleratorWidgetSet;
