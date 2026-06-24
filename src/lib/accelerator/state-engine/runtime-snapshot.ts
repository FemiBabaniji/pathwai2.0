import type { AcceleratorStateEngineContext, PortalRuntimeSnapshot } from "./contracts";
import { assertStateEngineContext } from "./security";
import { resolveStateEngineRuntimeScope } from "./runtime-scope";
import type { AcceleratorStateEngineStore } from "./store";

export async function readPortalRuntimeSnapshot(args: {
  context: AcceleratorStateEngineContext;
  store: AcceleratorStateEngineStore;
}): Promise<PortalRuntimeSnapshot> {
  const context = assertStateEngineContext(args.context);
  const runtimeScope = resolveStateEngineRuntimeScope(context);
  const scope = {
    tenantId: context.tenantId,
    portalId: runtimeScope.portalId,
    dataPlaneId: runtimeScope.dataPlaneId,
    runtimeScopeId: runtimeScope.runtimeScopeId,
    releaseId: context.releaseId,
  };
  return {
    schema: "accelerator.portal_runtime_snapshot",
    version: 1,
    tenantId: context.tenantId,
    portalId: runtimeScope.portalId,
    dataPlaneId: runtimeScope.dataPlaneId,
    runtimeScopeId: runtimeScope.runtimeScopeId,
    releaseId: context.releaseId,
    portalInstance: runtimeScope.portalId ? await args.store.readPortalInstance(runtimeScope.portalId) : null,
    releaseGraph: await args.store.readReleaseGraph(context.releaseId, scope),
    sourceEvents: await args.store.listSourceEvents(scope),
    objects: await args.store.listPortalObjects(scope),
    objectEvents: await args.store.listPortalObjectEvents(scope),
    projectionOutbox: await args.store.listProjectionOutboxItems(scope),
    projections: await args.store.listObjectProjections(scope),
    sourcePayloadRefs: await args.store.listSourcePayloadRefs(scope),
    outputRoutes: await args.store.listOutputRoutes(scope),
    outputReceipts: await args.store.listOutputMaterializationReceipts(scope),
    writebackProposals: await args.store.listWritebackProposals(scope),
    writebackReceipts: await args.store.listWritebackReceipts(scope),
    transitions: await args.store.listRuntimeTransitions(scope),
    appArtifacts: await args.store.listPortalAppArtifacts(scope),
    memberAccessJobs: await args.store.listPortalMemberAccessJobs(scope),
    sharedWidgetSyncJobs: await args.store.listSharedWidgetSyncJobs(scope),
  };
}
