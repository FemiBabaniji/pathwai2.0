import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type { AcceleratorTenantPortalAppRuntime } from "@/lib/accelerator/state-engine";

export type TenantPortalSharedWidgetSyncOutboxPlan = {
  schema: "accelerator.tenant_portal_shared_widget_sync_outbox_plan";
  version: 1;
  appId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  jobCount: number;
  jobs: readonly TenantPortalSharedWidgetSyncJob[];
  durability: {
    backingStore: "pending_shared_widget_sync_outbox";
    productionReady: false;
    requiredFix: string;
  };
};

export type TenantPortalSharedWidgetSyncJob = {
  syncJobId: string;
  idempotencyKey: string;
  widgetId: string;
  instanceId: string;
  audienceFilterRequired: boolean;
  sourceRoots: readonly string[];
  routes: AcceleratorTenantPortalAppRuntime["sharedWidgets"]["routes"];
  status: "pending";
};

export function buildTenantPortalSharedWidgetSyncOutboxPlan(args: {
  portalApp: AcceleratorTenantPortalAppRuntime;
}): TenantPortalSharedWidgetSyncOutboxPlan {
  const jobs = args.portalApp.sharedWidgets.widgets.flatMap((widget) => (
    widget.instanceIds.map((instanceId) => buildSharedWidgetSyncJob(args.portalApp, widget, instanceId))
  ));

  return {
    schema: "accelerator.tenant_portal_shared_widget_sync_outbox_plan",
    version: 1,
    appId: args.portalApp.appId,
    tenantId: args.portalApp.tenantId,
    portalId: args.portalApp.hierarchy.portalId,
    releaseId: args.portalApp.blueprintReleaseId,
    jobCount: jobs.length,
    jobs,
    durability: {
      backingStore: "pending_shared_widget_sync_outbox",
      productionReady: false,
      requiredFix: "Persist sync jobs with per-widget, per-instance, per-release idempotency keys.",
    },
  };
}

function buildSharedWidgetSyncJob(
  portalApp: AcceleratorTenantPortalAppRuntime,
  widget: AcceleratorTenantPortalAppRuntime["sharedWidgets"]["widgets"][number],
  instanceId: string,
): TenantPortalSharedWidgetSyncJob {
  const idempotencyKey = [
    "accelerator.portal.shared_widget_sync",
    portalApp.tenantId,
    portalApp.hierarchy.portalId,
    portalApp.blueprintReleaseId,
    widget.widgetId,
    instanceId,
  ].join(":");
  return {
    syncJobId: `shared_widget_sync_${hashAcceleratorPrimitiveValue(idempotencyKey).slice(0, 24)}`,
    idempotencyKey,
    widgetId: widget.widgetId,
    instanceId,
    audienceFilterRequired: widget.audienceFilterRequired,
    sourceRoots: widget.sourceRoots,
    routes: portalApp.sharedWidgets.routes,
    status: "pending",
  };
}
