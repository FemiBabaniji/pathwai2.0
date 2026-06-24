import { describe, expect, it } from "vitest";
import { assertProvisioningResultReadyForPublish } from "@/lib/accelerator/solutions/client-portal/publisher-provisioning-gate";

describe("accelerator publisher provisioning gate", () => {
  it("rejects published Temporal results with unresolved production negation gaps", () => {
    const result = buildReadyProvisioningResult({
      negationAudit: {
        schema: "accelerator.tenant_portal_app_negation_audit",
        version: 1,
        packageId: "package-release-1",
        appId: "app-release-1",
        productionReady: false,
        severity: "critical",
        blockingWeaknesses: [{
          id: "package_production_gap.direct_primitive_fallback",
          weakness: "Local direct primitive fallback remains open.",
          consequence: "Publish can claim production readiness without durable workflow evidence.",
          requiredFix: "Remove the fallback or replace it with audited durable evidence.",
        }],
      },
    });

    expect(() => assertProvisioningResultReadyForPublish({
      result,
      runId: "temporal-run-1",
    })).toThrow(/production negation audit is not ready: package_production_gap\.direct_primitive_fallback/);
  });

  it("rejects published Temporal results without a production negation audit", () => {
    const result = buildReadyProvisioningResult({ negationAudit: null });

    expect(() => assertProvisioningResultReadyForPublish({
      result,
      runId: "temporal-run-1",
    })).toThrow(/production negation audit is missing/);
  });
});

function buildReadyProvisioningResult(overrides: Record<string, unknown> = {}) {
  return {
    schema: "accelerator.temporal.portal_app_provisioning_workflow_result",
    version: 1,
    status: "completed",
    workflowType: "accelerator.workflow.portal_app_provisioning",
    portalAppId: "app-release-1",
    portalInstanceId: "portal-instance-1",
    portalId: "portal-1",
    primitiveRunId: "primitive-run-1",
    publishIntentEvidenceHash: "evidence-hash-1",
    publishIntentId: "publish-intent-1",
    releaseId: "release-1",
    runtimeState: "published",
    appPackage: { packageId: "package-release-1" },
    archiveVerification: null,
    negationAudit: {
      schema: "accelerator.tenant_portal_app_negation_audit",
      version: 1,
      packageId: "package-release-1",
      appId: "app-release-1",
      productionReady: true,
      severity: "critical",
      blockingWeaknesses: [],
    },
    durableOutputs: {
      schema: "accelerator.temporal.portal_app_durable_outputs_summary",
      version: 1,
      appId: "app-release-1",
      portalId: "portal-1",
      persistedAt: "2026-05-22T10:00:00.000Z",
      artifact: { artifactId: "artifact-1", packageId: "package-release-1" },
      artifactRecord: {
        archiveByteLength: 128,
        archiveKind: "zip_object_store_bundle",
        archiveMediaType: "application/zip",
        archiveSha256: "sha256-release-1",
        objectStoreBucket: "accelerator-portal-app-artifacts",
        objectStoreKey: "accelerator/release-1.zip",
        objectStoreUri: "s3://accelerator/release-1.zip",
        rollbackPointer: "artifact://artifact-1@sha256-release-1",
        storageProvider: "s3",
        storageStatus: "stored",
      },
      archiveVerification: {
        archiveByteLength: 128,
        archiveSha256: "sha256-release-1",
        verifiedAssetCount: 1,
      },
      memberAccessActivation: {
        activatedAt: "2026-05-22T10:00:00.000Z",
        entrypointHref: "/app/portal/portal-1?releaseId=release-1",
        failedCount: 0,
        invitationCount: 0,
        jobResults: [],
        jobResultsCount: 0,
        membershipCount: 0,
        mode: "activated",
        productionReady: true,
        relationshipTupleCount: 0,
        skippedCount: 0,
      },
      memberAccessPlan: { targetCount: 0 },
      persistedCounts: {
        artifacts: 1,
        memberAccessJobs: 0,
        memberIntakeRequests: 0,
        memberSetupSessions: 0,
        sharedWidgetSyncJobs: 0,
      },
      sharedWidgetSync: {
        jobs: [],
        queuedWidgetCount: 0,
      },
    },
    publishBarrier: {
      schema: "accelerator.temporal.portal_app_publish_barrier_activity_result",
      version: 1,
      appId: "app-release-1",
      portalId: "portal-1",
      releaseId: "release-1",
      runtimeState: "published",
      publishedAt: "2026-05-22T10:00:00.000Z",
    },
    ...overrides,
  } as never;
}
