import { getObservabilityContext } from "@/lib/observability/logger";
import type { AcceleratorPrimitiveContract } from "@/lib/accelerator/packet/primitive-contracts";
import type {
  AcceleratorPrimitiveActor,
  AcceleratorPrimitivePolicyDecision,
  AcceleratorPrimitiveScope,
} from "./policy";
import type { AcceleratorPrimitiveRelease } from "./release";

export const ACCELERATOR_PRIMITIVE_OBSERVABILITY_SCHEMA = "accelerator.primitive_observability";
export const ACCELERATOR_PRIMITIVE_OBSERVABILITY_VERSION = 1;

export const ACCELERATOR_PRIMITIVE_CONSOLE_ERROR_GUARDED_PATHS = [
  "src/lib/accelerator/primitives",
  "src/lib/accelerator/packet/primitive-contracts.ts",
  "src/lib/accelerator/block-pocket-mcp-primitives.ts",
  "src/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation.ts",
] as const;

export const ACCELERATOR_PRIMITIVE_CONSOLE_ERROR_ALLOWLIST = [
  "scripts/accelerator-block-pocket-mcp-server.ts",
] as const;

export type AcceleratorPrimitiveLogContext = {
  schema: typeof ACCELERATOR_PRIMITIVE_OBSERVABILITY_SCHEMA;
  version: typeof ACCELERATOR_PRIMITIVE_OBSERVABILITY_VERSION;
  requestId: string;
  actorId: string | null;
  actorClass: string;
  tenantId: string;
  portalId: string | null;
  resourceId: string | null;
  primitiveId: string;
  workflowRunId: string | null;
  releaseId: string;
  policyDecisionId: string;
  cacheTags: readonly string[];
  runtimeFamily: string;
  routeFamily: string | null;
};

export function buildAcceleratorPrimitiveLogContext(args: {
  contract: AcceleratorPrimitiveContract;
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
  release: AcceleratorPrimitiveRelease;
  policy: AcceleratorPrimitivePolicyDecision;
  cacheTags: readonly string[];
  workflowRunId?: string | null;
  resourceId?: string | null;
}): AcceleratorPrimitiveLogContext {
  const context = getObservabilityContext();
  const scopeRecord = args.scope as AcceleratorPrimitiveScope & {
    runtimeFamily?: string | null;
    routeFamily?: string | null;
  };
  return {
    schema: ACCELERATOR_PRIMITIVE_OBSERVABILITY_SCHEMA,
    version: ACCELERATOR_PRIMITIVE_OBSERVABILITY_VERSION,
    requestId: context.requestId,
    actorId: args.actor.actorId,
    actorClass: args.actor.actorClass,
    tenantId: args.scope.tenantId,
    portalId: args.scope.portalId ?? null,
    resourceId: args.resourceId ?? args.contract.resourceBindings[0]?.resourceId ?? null,
    primitiveId: args.contract.primitiveId,
    workflowRunId: args.workflowRunId ?? null,
    releaseId: args.release.releaseId,
    policyDecisionId: args.policy.decisionId,
    cacheTags: args.cacheTags,
    runtimeFamily: scopeRecord.runtimeFamily ?? context.runtimeFamily ?? "accelerator",
    routeFamily: scopeRecord.routeFamily ?? context.routeFamily ?? null,
  };
}

export function buildAcceleratorPrimitiveSentryFingerprint(args: {
  primitiveId: string;
  errorClass: string;
}) {
  return [
    "accelerator-primitive",
    args.primitiveId,
    args.errorClass,
  ];
}
