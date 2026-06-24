import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ACCELERATOR_TENANT_RELATIONSHIP_MODEL_VERSION,
  ACCELERATOR_TENANT_SECURITY_CONTEXT_SCHEMA,
  ACCELERATOR_TENANT_SECURITY_CONTEXT_VERSION,
  type TenantSecurityContext,
} from "@/lib/accelerator/authorization";
import {
  createFileSystemTenantPortalAppObjectStore,
  createInMemoryTenantPortalAppObjectStore,
  promoteTenantPortalAppArtifactToObjectStore,
  verifyTenantPortalAppArchiveFromObjectStore,
  type TenantPortalAppArchivePromotionResult,
  type TenantPortalAppArchiveVerificationResult,
  type TenantPortalAppObjectStore,
} from "@/lib/accelerator/app-runtime/archive-promotion";
import { buildTenantPortalAppArtifact } from "@/lib/accelerator/app-runtime/package-artifact";
import {
  createInMemoryAcceleratorStateEngineStore,
  createSupabaseAcceleratorStateEngineStore,
  buildTenantPortalAppNegationAudit,
  buildTenantPortalAppPackage,
  instantiatePortalSolution,
  type AcceleratorStateEngineContext,
  type AcceleratorStateEngineStore,
  type InstantiatePortalSolutionOutput,
  type TenantPortalAppNegationAudit,
  type TenantPortalAppPackage,
} from "@/lib/accelerator/state-engine";
import {
  createProductionSupabasePrimitiveRunStore,
  hashAcceleratorPrimitiveValue,
  type AcceleratorPrimitiveRunStore,
} from "@/lib/accelerator/primitives";
import { heartbeatTemporalActivity } from "./activity-context";
import { portalProvisioningActivityFailure } from "./activity-failures";
import type { AcceleratorPortalAppProvisioningTemporalInput } from "./contracts";
import {
  createPortalAppDurableOutputTemporalActivities,
  type AcceleratorPortalAppDurableOutputsActivityResult,
} from "./portal-app-durable-output-activities";

export type { TenantPortalAppArchivePromotionResult };
export type { TenantPortalAppArchiveVerificationResult };
export type {
  AcceleratorPortalAppDurableOutputsActivityResult,
  AcceleratorPortalAppPublishBarrierActivityResult,
  AcceleratorSharedWidgetSyncActivityResult,
} from "./portal-app-durable-output-activities";

export function createAcceleratorPortalAppTemporalActivities(args: {
  db?: SupabaseClient | null;
  localHarness?: boolean;
  now?: () => string;
  objectStore?: TenantPortalAppObjectStore | null;
  primitiveRunStore?: AcceleratorPrimitiveRunStore | null;
  stateEngineStore?: AcceleratorStateEngineStore | null;
} = {}) {
  const db = args.db ?? null;
  const localHarness = args.localHarness === true;
  if (!db && !localHarness) {
    throw new Error("Portal-app Temporal activities require a DB context. Pass localHarness=true only for explicit local tests.");
  }
  const stateEngineStore = args.stateEngineStore
    ?? (db ? createSupabaseAcceleratorStateEngineStore(db) : createInMemoryAcceleratorStateEngineStore());
  const primitiveRunStore = args.primitiveRunStore
    ?? (db ? createProductionSupabasePrimitiveRunStore(db) : null);
  const now = args.now ?? (() => new Date().toISOString());
  const objectStore = args.objectStore ?? createDefaultPortalAppObjectStore({ db, localHarness, now });
  const durableOutputActivities = createPortalAppDurableOutputTemporalActivities({
    db,
    now,
    objectStore,
    stateEngineStore,
  });

  return {
    instantiate_portal_app_runtime: async (input: AcceleratorPortalAppProvisioningTemporalInput) => {
      heartbeatTemporalActivity({ step: "instantiate_portal_app_runtime", workflowId: workflowId(input) });
      try {
        return await instantiatePortalSolution({
          context: buildPortalAppStateEngineContext(input, now()),
          input: {
            solutionId: input.solutionId,
            solutionSlug: input.solutionSlug,
            portalId: input.portalId,
            blueprint: input.blueprint,
            blueprintRelease: input.blueprintRelease,
            sourceMappings: input.sourceMappings,
            functionBindings: input.functionBindings,
            connectorBindings: input.connectorBindings ?? [],
            sourceIntakePlan: input.sourceIntakePlan ?? null,
            accessPolicy: input.accessPolicy ?? null,
            instantiatedAt: input.instantiatedAt ?? null,
          },
          store: stateEngineStore,
          primitiveRunStore,
        });
      } catch (error) {
        throw portalProvisioningActivityFailure(error);
      }
    },
    materialize_portal_app_hierarchy: async (result: InstantiatePortalSolutionOutput) => {
      heartbeatTemporalActivity({ step: "materialize_portal_app_hierarchy", workflowId: result.transition.transitionId });
      return result.portalApp.hierarchy;
    },
    build_portal_app_package: async (result: InstantiatePortalSolutionOutput) => {
      heartbeatTemporalActivity({ step: "build_portal_app_package", workflowId: result.transition.transitionId });
      return buildTenantPortalAppPackage({
        portalApp: result.portalApp,
        portalInstance: result.portalInstance,
        releaseGraph: result.releaseGraph,
      });
    },
    promote_portal_app_archive_to_object_store: async (
      result: InstantiatePortalSolutionOutput,
      appPackage: TenantPortalAppPackage,
    ) => {
      heartbeatTemporalActivity({ step: "promote_portal_app_archive_to_object_store", workflowId: appPackage.packageId });
      const artifact = buildTenantPortalAppArtifact({
        appPackage,
        portalApp: result.portalApp,
        portalInstance: result.portalInstance,
        releaseGraph: result.releaseGraph,
      });
      return promoteTenantPortalAppArtifactToObjectStore({
        artifact,
        objectStore,
        promotedAt: now(),
      });
    },
    verify_portal_app_archive_from_object_store: async (
      result: InstantiatePortalSolutionOutput,
      appPackage: TenantPortalAppPackage,
      archivePromotion: TenantPortalAppArchivePromotionResult,
    ) => {
      heartbeatTemporalActivity({ step: "verify_portal_app_archive_from_object_store", workflowId: appPackage.packageId });
      const artifact = buildTenantPortalAppArtifact({
        appPackage,
        portalApp: result.portalApp,
        portalInstance: result.portalInstance,
        releaseGraph: result.releaseGraph,
      });
      return verifyTenantPortalAppArchiveFromObjectStore({
        objectStore,
        bucket: archivePromotion.archive.objectStoreBucket,
        key: archivePromotion.archive.objectStoreKey,
        expectedSha256: archivePromotion.archive.sha256,
        expectedArtifact: artifact,
      });
    },
    validate_portal_app_negation_audit: async (
      appPackage: TenantPortalAppPackage,
      durableOutputs?: AcceleratorPortalAppDurableOutputsActivityResult | null,
    ) => {
      heartbeatTemporalActivity({ step: "validate_portal_app_negation_audit", workflowId: appPackage.packageId });
      return buildTenantPortalAppNegationAudit(appPackage, durableOutputs ? {
        archivePromoted: durableOutputs.archivePromotion.archive.archiveKind === "zip_object_store_bundle"
          && durableOutputs.archivePromotion.objectStoreWrite.sha256 === durableOutputs.archivePromotion.archive.sha256,
        archiveReadVerified: durableOutputs.archiveVerification.valid === true
          && durableOutputs.archiveVerification.archiveSha256 === durableOutputs.archivePromotion.archive.sha256,
        rollbackPointerRecorded: Boolean(durableOutputs.archivePromotion.archive.rollbackPointer),
        restoreValidationValid: durableOutputs.artifact.restoreValidation.valid === true,
        memberAccessPipelineActivated: durableOutputs.memberAccessActivation.productionReady,
        sharedWidgetSyncRequired: durableOutputs.sharedWidgetSync.queuedWidgetCount > 0,
        sharedWidgetSyncJobsPersisted: durableOutputs.persistedCounts.sharedWidgetSyncJobs > 0,
        temporalWorkflowDurableResult: durableOutputs.schema === "accelerator.temporal.portal_app_durable_outputs_activity_result",
        hierarchySubblockContractsPackaged: appPackage.requiredRuntimeFiles.includes("app.hierarchy.json")
          && appPackage.expandsTo.hierarchySubblockCount >= 0,
      } : undefined);
    },
    ...durableOutputActivities,
  };
}

function createDefaultPortalAppObjectStore(args: {
  db: SupabaseClient | null;
  localHarness: boolean;
  now: () => string;
}) {
  const rootDir = process.env.ACCELERATOR_PORTAL_APP_OBJECT_STORE_DIR?.trim();
  if (rootDir) {
    return createFileSystemTenantPortalAppObjectStore({ rootDir, now: args.now });
  }
  if (args.db) {
    throw new Error("ACCELERATOR_PORTAL_APP_OBJECT_STORE_DIR is required for DB-backed portal app provisioning.");
  }
  if (!args.localHarness) {
    throw new Error("In-memory portal app object store is restricted to explicit localHarness=true tests.");
  }
  return createInMemoryTenantPortalAppObjectStore({ now: args.now });
}

export type AcceleratorPortalAppPackageActivityResult = TenantPortalAppPackage;
export type AcceleratorPortalAppNegationAuditActivityResult = TenantPortalAppNegationAudit;

function buildPortalAppStateEngineContext(
  input: AcceleratorPortalAppProvisioningTemporalInput,
  now: string,
): AcceleratorStateEngineContext {
  return {
    tenantContext: buildWorkerTenantSecurityContext(input, now),
    tenantId: input.tenantId,
    portalId: input.portalId,
    releaseId: input.blueprintRelease.releaseId,
    surface: "worker",
  };
}

function buildWorkerTenantSecurityContext(
  input: AcceleratorPortalAppProvisioningTemporalInput,
  now: string,
): TenantSecurityContext {
  return {
    schema: ACCELERATOR_TENANT_SECURITY_CONTEXT_SCHEMA,
    version: ACCELERATOR_TENANT_SECURITY_CONTEXT_VERSION,
    tenantId: input.tenantId,
    tenantSlug: input.tenantSlug,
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

function workflowId(input: AcceleratorPortalAppProvisioningTemporalInput) {
  return `portal-app-provisioning:${hashAcceleratorPrimitiveValue({
    tenantId: input.tenantId,
    portalId: input.portalId,
    releaseId: input.blueprintRelease.releaseId,
    inputHash: input.inputHash,
  }).slice(0, 24)}`;
}
