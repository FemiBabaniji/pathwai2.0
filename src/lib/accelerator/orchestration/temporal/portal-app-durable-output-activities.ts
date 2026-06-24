import type { SupabaseClient } from "@supabase/supabase-js";
import {
  activateTenantPortalAppMemberAccess,
  type TenantPortalAppMemberAccessActivationResult,
} from "@/lib/accelerator/app-runtime/member-access-activation";
import {
  buildTenantPortalAppMemberAccessPlan,
  type TenantPortalAppMemberAccessPlan,
} from "@/lib/accelerator/app-runtime/member-access";
import {
  buildTenantPortalSharedWidgetSyncOutboxPlan,
  type TenantPortalSharedWidgetSyncOutboxPlan,
} from "@/lib/accelerator/app-runtime/shared-widget-sync";
import {
  promoteTenantPortalAppArtifactToObjectStore,
  type TenantPortalAppArchivePromotionResult,
  type TenantPortalAppArchiveVerificationResult,
  type TenantPortalAppObjectStore,
} from "@/lib/accelerator/app-runtime/archive-promotion";
import {
  buildTenantPortalAppArtifactRecord,
  buildTenantPortalMemberAccessJobRecords,
  buildTenantPortalSharedWidgetSyncJobRecords,
} from "@/lib/accelerator/app-runtime/durable-records";
import {
  buildTenantPortalAppArtifact,
  type TenantPortalAppArtifact,
} from "@/lib/accelerator/app-runtime/package-artifact";
import type {
  AcceleratorPortalAppArtifactRecord,
  AcceleratorPortalMemberAccessJobRecord,
  AcceleratorPortalMemberIntakeRequestRecord,
  AcceleratorPortalMemberSetupSessionRecord,
  AcceleratorSharedWidgetSyncJobRecord,
  AcceleratorStateEngineStore,
  InstantiatePortalSolutionOutput,
  TenantPortalAppPackage,
} from "@/lib/accelerator/state-engine";
import { buildTenantPortalMemberSetupRecords } from "@/lib/accelerator/state-engine";
import { heartbeatTemporalActivity } from "./activity-context";

export type AcceleratorPortalAppArtifactPersistenceActivityResult = {
  schema: "accelerator.temporal.portal_app_artifact_persistence_activity_result";
  version: 1;
  appId: string;
  portalId: string;
  persistedAt: string;
  artifact: TenantPortalAppArtifact;
  archivePromotion: TenantPortalAppArchivePromotionResult;
  artifactRecord: AcceleratorPortalAppArtifactRecord;
};

export type AcceleratorPortalMemberAccessActivationActivityResult = {
  schema: "accelerator.temporal.portal_member_access_activation_activity_result";
  version: 1;
  memberAccessPlan: TenantPortalAppMemberAccessPlan;
  memberAccessJobRecords: readonly AcceleratorPortalMemberAccessJobRecord[];
  memberAccessActivation: TenantPortalAppMemberAccessActivationResult;
};

export type AcceleratorPortalMemberSetupActivityResult = {
  schema: "accelerator.temporal.portal_member_setup_activity_result";
  version: 1;
  memberSetupSessions: readonly AcceleratorPortalMemberSetupSessionRecord[];
  memberIntakeRequests: readonly AcceleratorPortalMemberIntakeRequestRecord[];
};

export type AcceleratorSharedWidgetSyncActivityResult = {
  schema: "accelerator.temporal.shared_widget_sync_activity_result";
  version: 1;
  appId: string;
  portalId: string;
  queuedWidgetCount: number;
  queuedAt: string;
  syncPolicy: InstantiatePortalSolutionOutput["portalApp"]["sharedWidgets"];
  sharedWidgetSyncPlan: TenantPortalSharedWidgetSyncOutboxPlan;
  sharedWidgetSyncJobRecords: readonly AcceleratorSharedWidgetSyncJobRecord[];
};

export type AcceleratorPortalAppDurableOutputsActivityResult = {
  schema: "accelerator.temporal.portal_app_durable_outputs_activity_result";
  version: 1;
  appId: string;
  portalId: string;
  persistedAt: string;
  artifact: TenantPortalAppArtifact;
  archivePromotion: TenantPortalAppArchivePromotionResult;
  archiveVerification: TenantPortalAppArchiveVerificationResult;
  artifactRecord: AcceleratorPortalAppArtifactRecord;
  memberAccessPlan: TenantPortalAppMemberAccessPlan;
  memberAccessJobRecords: readonly AcceleratorPortalMemberAccessJobRecord[];
  memberAccessActivation: TenantPortalAppMemberAccessActivationResult;
  memberSetupSessions: readonly AcceleratorPortalMemberSetupSessionRecord[];
  memberIntakeRequests: readonly AcceleratorPortalMemberIntakeRequestRecord[];
  sharedWidgetSyncPlan: TenantPortalSharedWidgetSyncOutboxPlan;
  sharedWidgetSyncJobRecords: readonly AcceleratorSharedWidgetSyncJobRecord[];
  sharedWidgetSync: AcceleratorSharedWidgetSyncActivityResult;
  persistedCounts: {
    artifacts: 1;
    memberAccessJobs: number;
    memberIntakeRequests: number;
    memberSetupSessions: number;
    sharedWidgetSyncJobs: number;
  };
};

export type AcceleratorPortalAppPublishBarrierActivityResult = {
  schema: "accelerator.temporal.portal_app_publish_barrier_activity_result";
  version: 1;
  appId: string;
  portalId: string;
  releaseId: string;
  runtimeState: "published";
  publishedAt: string;
};

export type AcceleratorPortalAppPublishRuntimeActivityInput = {
  appId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  portalInstanceId: string;
  currentRuntimeState: "instantiated" | string;
  artifactObjectStoreKey: string;
  artifactArchiveSha256: string;
  archiveReadVerified: boolean;
  archiveVerifiedSha256: string | null;
  memberAccessProductionReady: boolean;
  queuedWidgetCount: number;
  persistedSharedWidgetSyncJobs: number;
  authInviteWeaknessOpen: boolean;
  negationAuditProductionReady: boolean;
  negationAuditBlockingWeaknessIds: readonly string[];
};

export function createPortalAppDurableOutputTemporalActivities(args: {
  db: SupabaseClient | null;
  now: () => string;
  objectStore: TenantPortalAppObjectStore;
  stateEngineStore: AcceleratorStateEngineStore;
}) {
  return {
    persist_portal_app_artifact: async (
      result: InstantiatePortalSolutionOutput,
      appPackage: TenantPortalAppPackage,
      archivePromotion?: TenantPortalAppArchivePromotionResult | null,
    ) => {
      heartbeatTemporalActivity({ step: "persist_portal_app_artifact", workflowId: appPackage.packageId });
      const persistedAt = args.now();
      const artifact = buildTenantPortalAppArtifact({
        appPackage,
        portalApp: result.portalApp,
        portalInstance: result.portalInstance,
        releaseGraph: result.releaseGraph,
      });
      const promotedArchive = archivePromotion ?? await promoteTenantPortalAppArtifactToObjectStore({
        artifact,
        objectStore: args.objectStore,
        promotedAt: persistedAt,
      });
      const artifactRecord = buildTenantPortalAppArtifactRecord({
        artifact,
        archivePromotion: promotedArchive,
        createdAt: persistedAt,
      });
      await args.stateEngineStore.recordPortalAppArtifact(artifactRecord);
      return {
        schema: "accelerator.temporal.portal_app_artifact_persistence_activity_result",
        version: 1,
        appId: result.portalApp.appId,
        portalId: result.portalInstance.portalId,
        persistedAt,
        artifact,
        archivePromotion: promotedArchive,
        artifactRecord,
      } satisfies AcceleratorPortalAppArtifactPersistenceActivityResult;
    },
    activate_portal_member_access: async (result: InstantiatePortalSolutionOutput) => {
      heartbeatTemporalActivity({ step: "activate_portal_member_access", workflowId: result.transition.transitionId });
      const createdAt = args.now();
      const memberAccessPlan = buildTenantPortalAppMemberAccessPlan({ portalApp: result.portalApp });
      const memberAccessJobRecords = buildTenantPortalMemberAccessJobRecords({
        plan: memberAccessPlan,
        createdAt,
      });
      for (const job of memberAccessJobRecords) await args.stateEngineStore.recordPortalMemberAccessJob(job);
      const memberAccessActivation = await activateTenantPortalAppMemberAccess({
        db: args.db,
        portalApp: result.portalApp,
        jobs: memberAccessJobRecords,
        tenantName: result.portalApp.solutionSlug,
        invitedByUserId: result.portalInstance.instantiatedBy,
        inviterEmail: null,
        now: args.now,
        recordJobResult: (job) => args.stateEngineStore.recordPortalMemberAccessJob(job),
      });
      return {
        schema: "accelerator.temporal.portal_member_access_activation_activity_result",
        version: 1,
        memberAccessPlan,
        memberAccessJobRecords,
        memberAccessActivation,
      } satisfies AcceleratorPortalMemberAccessActivationActivityResult;
    },
    queue_portal_member_setup: async (
      result: InstantiatePortalSolutionOutput,
      memberAccessPlan: TenantPortalAppMemberAccessPlan,
    ) => {
      heartbeatTemporalActivity({ step: "queue_portal_member_setup", workflowId: result.transition.transitionId });
      const memberSetup = buildTenantPortalMemberSetupRecords({
        accessPlan: memberAccessPlan,
        createdAt: args.now(),
        portalApp: result.portalApp,
      });
      for (const session of memberSetup.sessions) await args.stateEngineStore.recordPortalMemberSetupSession(session);
      for (const request of memberSetup.intakeRequests) await args.stateEngineStore.recordPortalMemberIntakeRequest(request);
      return {
        schema: "accelerator.temporal.portal_member_setup_activity_result",
        version: 1,
        memberSetupSessions: memberSetup.sessions,
        memberIntakeRequests: memberSetup.intakeRequests,
      } satisfies AcceleratorPortalMemberSetupActivityResult;
    },
    queue_shared_widget_sync: async (result: InstantiatePortalSolutionOutput) => {
      heartbeatTemporalActivity({ step: "queue_shared_widget_sync", workflowId: result.transition.transitionId });
      const queuedAt = args.now();
      const sharedWidgetSyncPlan = buildTenantPortalSharedWidgetSyncOutboxPlan({ portalApp: result.portalApp });
      const sharedWidgetSyncJobRecords = buildTenantPortalSharedWidgetSyncJobRecords({
        plan: sharedWidgetSyncPlan,
        createdAt: queuedAt,
      });
      for (const job of sharedWidgetSyncJobRecords) await args.stateEngineStore.recordSharedWidgetSyncJob(job);
      return {
        schema: "accelerator.temporal.shared_widget_sync_activity_result",
        version: 1,
        appId: result.portalApp.appId,
        portalId: result.portalInstance.portalId,
        queuedWidgetCount: result.portalApp.sharedWidgets.widgets.length,
        queuedAt,
        syncPolicy: result.portalApp.sharedWidgets,
        sharedWidgetSyncPlan,
        sharedWidgetSyncJobRecords,
      } satisfies AcceleratorSharedWidgetSyncActivityResult;
    },
    publish_portal_app_runtime: async (input: AcceleratorPortalAppPublishRuntimeActivityInput) => {
      heartbeatTemporalActivity({ step: "publish_portal_app_runtime", workflowId: input.portalInstanceId });
      assertPublishBarrier(input);
      if (!args.db) throw new Error("DB-backed portal app publishing is required to mark runtime published.");
      const publishedAt = args.now();
      const { data, error } = await args.db
        .from("accelerator_portal_instances")
        .update({ runtime_state: "published", updated_at: publishedAt })
        .eq("portal_instance_id", input.portalInstanceId)
        .eq("tenant_id", input.tenantId)
        .eq("portal_id", input.portalId)
        .eq("blueprint_release_id", input.releaseId)
        .eq("runtime_state", input.currentRuntimeState)
        .select("portal_instance_id,runtime_state,updated_at,app_runtime_json")
        .maybeSingle();
      if (error) throw new Error(error.message || "Failed to mark portal app runtime published.");
      if (!data) {
        const existing = await readExistingPortalInstanceForPublishRetry(args.db, input);
        if (!existing) {
          throw new Error("Portal app runtime publish compare-and-swap failed: no instantiated row matched the expected tenant, portal, release, and state.");
        }
        return existing;
      }
      return {
        schema: "accelerator.temporal.portal_app_publish_barrier_activity_result",
        version: 1,
        appId: input.appId,
        portalId: input.portalId,
        releaseId: input.releaseId,
        runtimeState: "published",
        publishedAt,
      } satisfies AcceleratorPortalAppPublishBarrierActivityResult;
    },
  };
}

function assertPublishBarrier(args: AcceleratorPortalAppPublishRuntimeActivityInput) {
  const errors: string[] = [];
  if (!args.artifactObjectStoreKey) errors.push("artifact object-store key missing");
  if (!args.artifactArchiveSha256) errors.push("artifact archive sha missing");
  if (args.archiveReadVerified !== true) errors.push("artifact archive was not read-verified from object store");
  if (args.archiveVerifiedSha256 !== args.artifactArchiveSha256) errors.push("read-verified archive sha does not match artifact record");
  if (args.memberAccessProductionReady !== true) errors.push("member access is not production ready");
  if (
    args.queuedWidgetCount > 0
    && args.persistedSharedWidgetSyncJobs === 0
  ) {
    errors.push("shared widget sync jobs missing");
  }
  if (args.authInviteWeaknessOpen) {
    errors.push("member access negation audit remains open");
  }
  if (args.negationAuditProductionReady !== true) {
    errors.push(`negation audit is not production ready (${args.negationAuditBlockingWeaknessIds.join(", ") || "unknown weakness"})`);
  }
  if (args.currentRuntimeState !== "instantiated") errors.push("portal instance was not instantiated");
  if (errors.length > 0) throw new Error(`Portal app publish barrier failed: ${errors.join("; ")}`);
}

async function readExistingPortalInstanceForPublishRetry(
  db: SupabaseClient,
  input: AcceleratorPortalAppPublishRuntimeActivityInput,
): Promise<AcceleratorPortalAppPublishBarrierActivityResult | null> {
  const { data, error } = await db
    .from("accelerator_portal_instances")
    .select("portal_instance_id,runtime_state,updated_at,app_runtime_json")
    .eq("portal_instance_id", input.portalInstanceId)
    .eq("tenant_id", input.tenantId)
    .eq("portal_id", input.portalId)
    .eq("blueprint_release_id", input.releaseId)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to verify portal app runtime publish retry state.");
  const row = data as Record<string, unknown> | null;
  if (!row || row.runtime_state !== "published") return null;
  const runtime = row.app_runtime_json && typeof row.app_runtime_json === "object" && !Array.isArray(row.app_runtime_json)
    ? row.app_runtime_json as Record<string, unknown>
    : null;
  if (runtime?.appId !== input.appId) return null;
  return {
    schema: "accelerator.temporal.portal_app_publish_barrier_activity_result",
    version: 1,
    appId: input.appId,
    portalId: input.portalId,
    releaseId: input.releaseId,
    runtimeState: "published",
    publishedAt: typeof row.updated_at === "string" ? row.updated_at : new Date().toISOString(),
  };
}
