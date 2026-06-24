import { summarizeClientPortalSolutionDataSources } from "./connectors";
import { buildTenantPortalPath } from "@/lib/accelerator/portal-routes";
import type { PublishClientPortalSolutionDraftWithTemporalResult } from "./types";

export function summarizeClientPortalProvisioningResult(
  published: PublishClientPortalSolutionDraftWithTemporalResult,
  origin: string,
  args: { tenantPortal?: unknown } = {},
) {
  const workflowResult = published.provisioning.workflowResult;
  return {
    tenantPortal: summarizeTenantPortal(args.tenantPortal, origin),
    portalInstance: published.portalInstance,
    releaseGraph: published.releaseGraph,
    primitiveRunId: published.primitiveRunId,
    release: published.published.release,
    validation: published.validation,
    temporal: published.temporal,
    generatedAppUrl: new URL(published.provisioning.generatedAppHref, origin).toString(),
    generatedAppHref: published.provisioning.generatedAppHref,
    portalApp: published.portalApp,
    dataSources: summarizeClientPortalSolutionDataSources(published.draft),
    packageArtifact: summarizePackageArtifact(published),
    memberAccess: workflowResult.durableOutputs?.memberAccessActivation ?? null,
    sharedWidgetSync: summarizeSharedWidgetSync(published),
    negationAudit: workflowResult.negationAudit,
    provisioning: {
      status: workflowResult.status,
      workflowType: workflowResult.workflowType,
      packageId: workflowResult.appPackage?.packageId ?? null,
      artifactId: workflowResult.durableOutputs?.artifact.artifactId ?? null,
      persistedAt: workflowResult.durableOutputs?.persistedAt ?? null,
    },
  };
}

export function summarizeTenantPortal(value: unknown, origin: string) {
  const record = readRecord(value);
  const portalId = readString(record?.id) ?? readString(record?.portal_id);
  if (!record || !portalId) return null;
  const slug = readString(record.slug);
  const href = slug
    ? buildTenantPortalPath({ slug, runtimeFamily: "accelerator" })
    : null;
  return {
    portalId,
    name: readString(record.name) ?? readString(record.title),
    slug,
    phase: readString(record.phase) ?? readString(record.status),
    url: href ? new URL(href, origin).toString() : null,
  };
}

function summarizePackageArtifact(published: PublishClientPortalSolutionDraftWithTemporalResult) {
  const durable = published.provisioning.workflowResult.durableOutputs;
  if (!durable) return null;
  return {
    artifactId: durable.artifact.artifactId,
    packageId: durable.artifact.packageId,
    archiveKind: durable.artifactRecord.archiveKind,
    archiveMediaType: durable.artifactRecord.archiveMediaType,
    archiveByteLength: durable.artifactRecord.archiveByteLength,
    archiveSha256: durable.artifactRecord.archiveSha256,
    objectStoreBucket: durable.artifactRecord.objectStoreBucket,
    objectStoreKey: durable.artifactRecord.objectStoreKey,
    objectStoreUri: durable.artifactRecord.objectStoreUri,
    storageProvider: durable.artifactRecord.storageProvider,
    storageStatus: durable.artifactRecord.storageStatus,
    rollbackPointer: durable.artifactRecord.rollbackPointer,
    promotedAt: published.provisioning.workflowResult.publishBarrier?.publishedAt ?? durable.persistedAt,
  };
}

function summarizeSharedWidgetSync(published: PublishClientPortalSolutionDraftWithTemporalResult) {
  const result = published.provisioning.workflowResult;
  const durable = result.durableOutputs;
  return {
    status: durable && durable.persistedCounts.sharedWidgetSyncJobs > 0 ? "queued" : "none",
    result: durable?.sharedWidgetSync ?? null,
    persistedCounts: durable?.persistedCounts ?? null,
    jobs: durable?.sharedWidgetSync.jobs ?? { count: 0 },
  };
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
