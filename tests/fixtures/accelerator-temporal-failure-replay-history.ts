import { ReplayHistoryBuilder, portalInput } from "./accelerator-temporal-replay-histories";

export function buildPortalArchivePromotionFailureHistory() {
  const input = portalInput();
  const b = new ReplayHistoryBuilder("acceleratorWorkflowPortalAppProvisioning", input);
  b.workflowTask();
  const appRuntime = {
    portalApp: { appId: "app-1", solutionSlug: "member-portal" },
    portalInstance: { portalId: "portal-1", portalInstanceId: "instance-1" },
    primitiveRunId: "primitive-portal-1",
    releaseGraph: { releaseId: "release-1" },
  };
  const appPackage = { packageId: "package-1" };
  b.activity("instantiate_portal_app_runtime", [input], appRuntime);
  b.upsert({ appId: ["app-1"], failureClass: ["none"] });
  b.activity("materialize_portal_app_hierarchy", [appRuntime], { root: "member_portal" });
  b.activity("build_portal_app_package", [appRuntime], appPackage);
  b.failActivity(
    "promote_portal_app_archive_to_object_store",
    [appRuntime, appPackage],
    "archive object store failed",
  );
  b.upsert({ failureClass: ["portal_archive_promotion_failed"] });
  b.failWorkflow("archive object store failed");
  return b.history();
}
