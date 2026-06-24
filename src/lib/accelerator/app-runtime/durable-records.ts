import type {
  AcceleratorPortalAppArtifactRecord,
  AcceleratorPortalMemberAccessJobRecord,
  AcceleratorSharedWidgetSyncJobRecord,
} from "@/lib/accelerator/state-engine";
import {
  buildTenantPortalAppBackupRestoreManifest,
  type TenantPortalAppArtifact,
} from "./package-artifact";
import type { TenantPortalAppArchivePromotionResult } from "./archive-promotion";
import type { TenantPortalAppMemberAccessPlan } from "./member-access";
import type { TenantPortalSharedWidgetSyncOutboxPlan } from "./shared-widget-sync";

export function buildTenantPortalAppArtifactRecord(args: {
  artifact: TenantPortalAppArtifact;
  archivePromotion: TenantPortalAppArchivePromotionResult;
  createdAt: string;
}): AcceleratorPortalAppArtifactRecord {
  return {
    schema: "accelerator.portal_app_artifact_record",
    version: 1,
    artifactId: args.artifact.artifactId,
    packageId: args.artifact.packageId,
    appId: args.artifact.appId,
    tenantId: args.artifact.tenantId,
    portalId: args.artifact.portalId,
    releaseId: args.artifact.releaseId,
    archiveKind: args.archivePromotion.archive.archiveKind,
    bundleHash: args.artifact.bundleHash,
    storageStatus: "stored",
    storageProvider: args.archivePromotion.objectStoreWrite.provider,
    objectStoreBucket: args.archivePromotion.archive.objectStoreBucket,
    objectStoreKey: args.archivePromotion.archive.objectStoreKey,
    objectStoreUri: args.archivePromotion.objectStoreWrite.uri,
    archiveMediaType: args.archivePromotion.archive.mediaType,
    archiveByteLength: args.archivePromotion.archive.byteLength,
    archiveSha256: args.archivePromotion.archive.sha256,
    archivePromotedAt: args.archivePromotion.archive.promotedAt,
    rollbackPointer: args.archivePromotion.archive.rollbackPointer,
    files: args.artifact.files.map((file) => ({ ...file })),
    installPlan: { ...args.artifact.installPlan },
    backupRestoreManifest: buildTenantPortalAppBackupRestoreManifest({
      artifact: args.artifact,
      archive: {
        archiveKind: args.archivePromotion.archive.archiveKind,
        objectStoreBucket: args.archivePromotion.archive.objectStoreBucket,
        objectStoreKey: args.archivePromotion.archive.objectStoreKey,
        objectStoreUri: args.archivePromotion.objectStoreWrite.uri,
        archiveMediaType: args.archivePromotion.archive.mediaType,
        archiveByteLength: args.archivePromotion.archive.byteLength,
        archiveSha256: args.archivePromotion.archive.sha256,
        rollbackPointer: args.archivePromotion.archive.rollbackPointer,
        promotedAt: args.archivePromotion.archive.promotedAt,
      },
    }),
    createdAt: args.createdAt,
  };
}

export function buildTenantPortalMemberAccessJobRecords(args: {
  plan: TenantPortalAppMemberAccessPlan;
  createdAt: string;
}): AcceleratorPortalMemberAccessJobRecord[] {
  return [
    ...args.plan.inviteJobs.map((job) => ({
      schema: "accelerator.portal_member_access_job_record" as const,
      version: 1 as const,
      accessJobId: job.inviteJobId,
      tenantId: args.plan.tenantId,
      portalId: args.plan.portalId,
      releaseId: args.plan.releaseId,
      appId: args.plan.appId,
      jobKind: "invite" as const,
      targetUserId: job.targetUserId,
      email: job.email,
      idempotencyKey: job.idempotencyKey,
      status: job.status,
      payload: { inviteJob: job },
      createdAt: args.createdAt,
      completedAt: null,
    })),
    ...args.plan.membershipJobs.map((job) => ({
      schema: "accelerator.portal_member_access_job_record" as const,
      version: 1 as const,
      accessJobId: job.membershipJobId,
      tenantId: args.plan.tenantId,
      portalId: args.plan.portalId,
      releaseId: args.plan.releaseId,
      appId: args.plan.appId,
      jobKind: "membership" as const,
      targetUserId: job.targetUserId,
      email: null,
      idempotencyKey: [
        "accelerator.portal.member_membership",
        args.plan.tenantId,
        args.plan.portalId,
        args.plan.releaseId,
        job.targetUserId,
      ].join(":"),
      status: job.status,
      payload: { membershipJob: job },
      createdAt: args.createdAt,
      completedAt: null,
    })),
    ...args.plan.relationshipTuples.map((tuple) => ({
      schema: "accelerator.portal_member_access_job_record" as const,
      version: 1 as const,
      accessJobId: tuple.tupleId,
      tenantId: args.plan.tenantId,
      portalId: args.plan.portalId,
      releaseId: args.plan.releaseId,
      appId: args.plan.appId,
      jobKind: "relationship_tuple" as const,
      targetUserId: tuple.subject.replace(/^user:/, ""),
      email: null,
      idempotencyKey: [
        "accelerator.portal.relationship_tuple",
        args.plan.tenantId,
        args.plan.portalId,
        args.plan.releaseId,
        tuple.subject,
        tuple.relation,
        tuple.object,
      ].join(":"),
      status: "pending" as const,
      payload: { relationshipTuple: tuple },
      createdAt: args.createdAt,
      completedAt: null,
    })),
  ];
}

export function buildTenantPortalSharedWidgetSyncJobRecords(args: {
  plan: TenantPortalSharedWidgetSyncOutboxPlan;
  createdAt: string;
}): AcceleratorSharedWidgetSyncJobRecord[] {
  return args.plan.jobs.map((job) => ({
    schema: "accelerator.shared_widget_sync_job_record",
    version: 1,
    syncJobId: job.syncJobId,
    tenantId: args.plan.tenantId,
    portalId: args.plan.portalId,
    releaseId: args.plan.releaseId,
    appId: args.plan.appId,
    widgetId: job.widgetId,
    instanceId: job.instanceId,
    idempotencyKey: job.idempotencyKey,
    audienceFilterRequired: job.audienceFilterRequired,
    sourceRoots: job.sourceRoots,
    routes: job.routes,
    status: job.status,
    createdAt: args.createdAt,
    completedAt: null,
  }));
}
