import {
  ACCELERATOR_PRIMITIVE_CONTRACT_MANIFEST_VERSION,
  type AcceleratorPrimitiveIdempotency,
  type AcceleratorPrimitiveLifecycle,
  type AcceleratorPrimitivePolicyBinding,
  type AcceleratorPrimitiveResourceBinding,
  type AcceleratorPrimitiveSecurity,
} from "./types";

export function baseScopedSecurity(args: {
  exposesRawContent?: boolean;
  redactionRequired?: boolean;
} = {}): AcceleratorPrimitiveSecurity {
  return {
    tenantScoped: true,
    founderScoped: true,
    exposesRawContent: args.exposesRawContent ?? false,
    redactionRequired: args.redactionRequired ?? true,
  };
}

export function lifecycle(args: {
  inputSchema: string;
  outputSchema: string;
  eventPrefix: string;
  idempotencyMode?: AcceleratorPrimitiveIdempotency["mode"];
  consistency?: AcceleratorPrimitiveLifecycle["consistency"];
  compensationPolicy?: AcceleratorPrimitiveLifecycle["compensationPolicy"];
  maxAttempts?: number;
  retryableErrorClasses?: readonly string[];
}): AcceleratorPrimitiveLifecycle {
  return {
    inputSchema: args.inputSchema,
    outputSchema: args.outputSchema,
    schemaFormat: "zod",
    schemaVersion: 1,
    idempotency: {
      mode: args.idempotencyMode ?? "semantic_input",
      semanticKeyParts: ["primitiveId", "tenantId", "portalId", "actorId", "sourceEventId|inputHash"],
    },
    consistency: args.consistency ?? "eventual_projection",
    retryPolicy: {
      maxAttempts: args.maxAttempts ?? 3,
      retryableErrorClasses: args.retryableErrorClasses ?? ["timeout", "resource", "projection", "vector"],
    },
    compensationPolicy: args.compensationPolicy ?? "mark_projection_stale",
    observability: {
      eventPrefix: args.eventPrefix,
      metricsNamespace: "accelerator.primitives",
    },
    releaseCompatibility: {
      minManifestVersion: ACCELERATOR_PRIMITIVE_CONTRACT_MANIFEST_VERSION,
      requiresKnownRelease: true,
    },
  };
}

export function resourceBinding(
  resourceId: string,
  access: AcceleratorPrimitiveResourceBinding["access"],
  required = true,
): AcceleratorPrimitiveResourceBinding {
  return { resourceId, access, required };
}

export function policyBinding(args: {
  permissionClass: string;
  mutationPolicy?: AcceleratorPrimitivePolicyBinding["mutationPolicy"];
}): AcceleratorPrimitivePolicyBinding {
  return {
    policyId: "accelerator.primitive_policy.v1",
    permissionClass: args.permissionClass,
    mutationPolicy: args.mutationPolicy ?? "runtime_only",
  };
}
