import type { AcceleratorPortalAppProvisioningWorkflowResult } from "@/lib/accelerator/orchestration/temporal/client";

export function assertProvisioningResultReadyForPublish(args: {
  result: AcceleratorPortalAppProvisioningWorkflowResult;
  runId: string | null;
}) {
  const errors: string[] = [];
  const durable = args.result.durableOutputs;
  const negationAudit = args.result.negationAudit;

  if (!args.runId) errors.push("Temporal run id is missing.");
  if (args.result.runtimeState !== "published") errors.push("Temporal did not cross the published runtime barrier.");
  if (args.result.publishBarrier?.runtimeState !== "published") {
    errors.push("Temporal publish barrier did not mark the runtime published.");
  }
  if (!durable) {
    errors.push("Temporal completed without durable portal app outputs.");
  } else {
    if (!durable.artifactRecord.objectStoreKey) errors.push("Package artifact object store key is missing.");
    if (!durable.artifactRecord.archiveSha256) errors.push("Package artifact archive SHA is missing.");
    if (!durable.archiveVerification || durable.archiveVerification.archiveSha256 !== durable.artifactRecord.archiveSha256) {
      errors.push("Package artifact archive was not read-verified before publish.");
    }
    if (durable.memberAccessActivation.productionReady !== true) {
      errors.push("Member access activation is not production ready.");
    }
    if (durable.sharedWidgetSync.queuedWidgetCount > 0 && durable.persistedCounts.sharedWidgetSyncJobs === 0) {
      errors.push("Shared widget sync queued widgets without persisted sync jobs.");
    }
  }

  if (!args.result.appPackage) errors.push("Portal app package result is missing.");
  if (!negationAudit) {
    errors.push("Portal app production negation audit is missing.");
  } else {
    const blockingWeaknessIds = negationAudit.blockingWeaknesses.map((weakness) => weakness.id);
    if (negationAudit.productionReady !== true || blockingWeaknessIds.length > 0) {
      errors.push(`Portal app production negation audit is not ready: ${blockingWeaknessIds.join(", ") || "productionReady=false"}.`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Temporal portal app provisioning is incomplete: ${errors.join(" ")}`);
  }
}
