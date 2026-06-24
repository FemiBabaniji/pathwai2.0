import {
  ACCELERATOR_TENANT_RELATIONSHIP_MODEL_VERSION,
  ACCELERATOR_TENANT_SECURITY_CONTEXT_SCHEMA,
  ACCELERATOR_TENANT_SECURITY_CONTEXT_VERSION,
  type TenantSecurityContext,
} from "@/lib/accelerator/authorization";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type { AcceleratorSourceEventIngestionTemporalInput } from "./source-event-workflow-contracts";

export function buildWorkerTenantSecurityContext(
  input: AcceleratorSourceEventIngestionTemporalInput,
  now: string,
): TenantSecurityContext {
  return {
    schema: ACCELERATOR_TENANT_SECURITY_CONTEXT_SCHEMA,
    version: ACCELERATOR_TENANT_SECURITY_CONTEXT_VERSION,
    tenantId: input.tenantId,
    tenantSlug: input.tenantId,
    host: null,
    routeFamily: "worker",
    userId: input.actorId,
    email: null,
    authProvider: "unknown",
    sessionId: null,
    tenantRole: "admin",
    membershipId: null,
    accessPolicyId: "temporal-worker",
    accessPolicyVersion: 1,
    relationshipModelVersion: ACCELERATOR_TENANT_RELATIONSHIP_MODEL_VERSION,
    authTime: now,
    sessionIssuedAt: now,
    sessionExpiresAt: null,
    riskLevel: "low",
    mfaSatisfied: true,
    admissionDecisionId: `temporal-worker-${hashAcceleratorPrimitiveValue(input).slice(0, 24)}`,
    securityEventId: null,
    relationshipTuples: [],
    developerBypass: {
      active: false,
      reason: null,
    },
  };
}
