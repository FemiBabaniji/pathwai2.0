import type {
  AcceleratorPortalAppArtifactPersistenceActivityResult,
  AcceleratorPortalAppDurableOutputsActivityResult,
  AcceleratorPortalAppPublishRuntimeActivityInput,
  AcceleratorPortalAppPublishBarrierActivityResult,
  AcceleratorPortalMemberAccessActivationActivityResult,
  AcceleratorPortalMemberSetupActivityResult,
  AcceleratorSharedWidgetSyncActivityResult,
} from "./portal-app-durable-output-activities";
import type {
  AcceleratorPortalAppNegationAuditActivityResult,
  AcceleratorPortalAppPackageActivityResult,
  TenantPortalAppArchiveVerificationResult,
} from "./portal-app-activities";
import type { InstantiatePortalSolutionOutput } from "@/lib/accelerator/state-engine";

export type AcceleratorPortalAppDurableOutputsSummary = {
  schema: "accelerator.temporal.portal_app_durable_outputs_summary";
  version: 1;
  appId: string;
  portalId: string;
  persistedAt: string;
  artifact: { artifactId: string; packageId: string };
  artifactRecord: {
    archiveByteLength: number;
    archiveKind: string;
    archiveMediaType: string;
    archiveSha256: string;
    objectStoreBucket: string;
    objectStoreKey: string;
    objectStoreUri: string;
    rollbackPointer: string | null;
    storageProvider: string;
    storageStatus: string;
  };
  archiveVerification: {
    archiveByteLength: number;
    archiveSha256: string;
    verifiedAssetCount: number;
  };
  memberAccessActivation: {
    activatedAt: string;
    entrypointHref: string;
    failedCount: number;
    invitationCount: number;
    jobResults: readonly {
      accessJobId: string;
      artifactId: string | null;
      jobKind: string;
      reason: string | null;
      status: "completed" | "skipped" | "failed";
      targetUserId: string;
    }[];
    jobResultsCount: number;
    membershipCount: number;
    mode: "activated" | "dry_run_no_database";
    productionReady: boolean;
    relationshipTupleCount: number;
    skippedCount: number;
  };
  memberAccessPlan: { targetCount: number };
  persistedCounts: AcceleratorPortalAppDurableOutputsActivityResult["persistedCounts"];
  sharedWidgetSync: {
    jobs: readonly {
      completedAt: string | null;
      createdAt: string;
      instanceId: string;
      routes: readonly string[];
      sourceRoots: readonly string[];
      status: "pending" | "completed" | "failed";
      syncJobId: string;
      widgetId: string;
    }[];
    queuedWidgetCount: number;
  };
};

export type AcceleratorPortalAppProvisioningWorkflowResult = {
  schema: "accelerator.temporal.portal_app_provisioning_workflow_result";
  version: 1;
  status: "completed";
  workflowType: "accelerator.workflow.portal_app_provisioning";
  portalAppId: string;
  portalInstanceId: string;
  portalId: string;
  primitiveRunId: string;
  publishIntentEvidenceHash: string | null;
  publishIntentId: string | null;
  releaseId: string;
  runtimeState: "published";
  appPackage: Pick<AcceleratorPortalAppPackageActivityResult, "packageId"> | null;
  archiveVerification: TenantPortalAppArchiveVerificationResult | null;
  durableOutputs: AcceleratorPortalAppDurableOutputsSummary | null;
  negationAudit: AcceleratorPortalAppNegationAuditActivityResult | null;
  publishBarrier: AcceleratorPortalAppPublishBarrierActivityResult | null;
};

export function buildPortalAppDurableOutputsResult(args: {
  artifact: AcceleratorPortalAppArtifactPersistenceActivityResult;
  archiveVerification: TenantPortalAppArchiveVerificationResult;
  memberAccess: AcceleratorPortalMemberAccessActivationActivityResult;
  memberSetup: AcceleratorPortalMemberSetupActivityResult;
  sharedWidgetSync: AcceleratorSharedWidgetSyncActivityResult;
}) {
  return {
    schema: "accelerator.temporal.portal_app_durable_outputs_activity_result",
    version: 1,
    appId: args.artifact.appId,
    portalId: args.artifact.portalId,
    persistedAt: args.artifact.persistedAt,
    artifact: args.artifact.artifact,
    archivePromotion: args.artifact.archivePromotion,
    archiveVerification: args.archiveVerification,
    artifactRecord: args.artifact.artifactRecord,
    memberAccessPlan: args.memberAccess.memberAccessPlan,
    memberAccessJobRecords: args.memberAccess.memberAccessJobRecords,
    memberAccessActivation: args.memberAccess.memberAccessActivation,
    memberSetupSessions: args.memberSetup.memberSetupSessions,
    memberIntakeRequests: args.memberSetup.memberIntakeRequests,
    sharedWidgetSyncPlan: args.sharedWidgetSync.sharedWidgetSyncPlan,
    sharedWidgetSyncJobRecords: args.sharedWidgetSync.sharedWidgetSyncJobRecords,
    sharedWidgetSync: args.sharedWidgetSync,
    persistedCounts: {
      artifacts: 1,
      memberAccessJobs: args.memberAccess.memberAccessJobRecords.length,
      memberIntakeRequests: args.memberSetup.memberIntakeRequests.length,
      memberSetupSessions: args.memberSetup.memberSetupSessions.length,
      sharedWidgetSyncJobs: args.sharedWidgetSync.sharedWidgetSyncJobRecords.length,
    },
  } satisfies AcceleratorPortalAppDurableOutputsActivityResult;
}

export function summarizePortalAppDurableOutputs(
  durable: AcceleratorPortalAppDurableOutputsActivityResult,
): AcceleratorPortalAppDurableOutputsSummary {
  return {
    schema: "accelerator.temporal.portal_app_durable_outputs_summary",
    version: 1,
    appId: durable.appId,
    portalId: durable.portalId,
    persistedAt: durable.persistedAt,
    artifact: {
      artifactId: durable.artifact.artifactId,
      packageId: durable.artifact.packageId,
    },
    artifactRecord: {
      archiveByteLength: durable.artifactRecord.archiveByteLength,
      archiveKind: durable.artifactRecord.archiveKind,
      archiveMediaType: durable.artifactRecord.archiveMediaType,
      archiveSha256: durable.artifactRecord.archiveSha256,
      objectStoreBucket: durable.artifactRecord.objectStoreBucket,
      objectStoreKey: durable.artifactRecord.objectStoreKey,
      objectStoreUri: durable.artifactRecord.objectStoreUri,
      rollbackPointer: durable.artifactRecord.rollbackPointer,
      storageProvider: durable.artifactRecord.storageProvider,
      storageStatus: durable.artifactRecord.storageStatus,
    },
    archiveVerification: {
      archiveByteLength: durable.archiveVerification.archiveByteLength,
      archiveSha256: durable.archiveVerification.archiveSha256,
      verifiedAssetCount: durable.archiveVerification.verifiedAssets.length,
    },
    memberAccessActivation: {
      activatedAt: durable.memberAccessActivation.activatedAt,
      entrypointHref: durable.memberAccessActivation.entrypointHref,
      failedCount: durable.memberAccessActivation.failedCount,
      invitationCount: durable.memberAccessActivation.invitationCount,
      jobResults: durable.memberAccessActivation.jobResults.map((job) => ({
        accessJobId: job.accessJobId,
        artifactId: job.artifactId,
        jobKind: job.jobKind,
        reason: job.reason,
        status: job.status,
        targetUserId: job.targetUserId,
      })),
      jobResultsCount: durable.memberAccessActivation.jobResults.length,
      membershipCount: durable.memberAccessActivation.membershipCount,
      mode: durable.memberAccessActivation.mode,
      productionReady: durable.memberAccessActivation.productionReady,
      relationshipTupleCount: durable.memberAccessActivation.relationshipTupleCount,
      skippedCount: durable.memberAccessActivation.skippedCount,
    },
    memberAccessPlan: {
      targetCount: durable.memberAccessPlan.targetCount,
    },
    persistedCounts: durable.persistedCounts,
    sharedWidgetSync: {
      jobs: durable.sharedWidgetSyncJobRecords.map((job) => ({
        completedAt: job.completedAt,
        createdAt: job.createdAt,
        instanceId: job.instanceId,
        routes: job.routes,
        sourceRoots: job.sourceRoots,
        status: job.status,
        syncJobId: job.syncJobId,
        widgetId: job.widgetId,
      })),
      queuedWidgetCount: durable.sharedWidgetSync.queuedWidgetCount,
    },
  };
}

export function buildPortalAppPublishRuntimeActivityInput(args: {
  appRuntime: InstantiatePortalSolutionOutput;
  durableOutputs: AcceleratorPortalAppDurableOutputsActivityResult;
  negationAudit: AcceleratorPortalAppNegationAuditActivityResult | null;
}): AcceleratorPortalAppPublishRuntimeActivityInput {
  const { appRuntime, durableOutputs, negationAudit } = args;
  return {
    appId: appRuntime.portalApp.appId,
    portalId: appRuntime.portalInstance.portalId,
    releaseId: appRuntime.portalApp.blueprintReleaseId,
    tenantId: appRuntime.portalApp.tenantId,
    portalInstanceId: appRuntime.portalInstance.portalInstanceId,
    currentRuntimeState: appRuntime.portalInstance.runtimeState,
    artifactObjectStoreKey: durableOutputs.artifactRecord.objectStoreKey,
    artifactArchiveSha256: durableOutputs.artifactRecord.archiveSha256,
    archiveReadVerified: durableOutputs.archiveVerification.valid === true,
    archiveVerifiedSha256: durableOutputs.archiveVerification.archiveSha256,
    memberAccessProductionReady: durableOutputs.memberAccessActivation.productionReady,
    queuedWidgetCount: durableOutputs.sharedWidgetSync.queuedWidgetCount,
    persistedSharedWidgetSyncJobs: durableOutputs.sharedWidgetSyncJobRecords.length,
    authInviteWeaknessOpen: Boolean(
      negationAudit?.blockingWeaknesses.some((weakness) => weakness.id === "auth_invites_not_issued"),
    ),
    negationAuditProductionReady: negationAudit?.productionReady === true,
    negationAuditBlockingWeaknessIds: negationAudit?.blockingWeaknesses.map((weakness) => weakness.id) ?? ["negation_audit_missing"],
  };
}
