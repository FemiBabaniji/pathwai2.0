import type { ClientPortalSolutionDraft, ClientPortalSolutionEditorPayload, ClientPortalSolutionSummary } from "./types";
import { summarizeClientPortalSolutionDataSources } from "./connectors";

export function summarizeClientPortalSolution(draft: ClientPortalSolutionDraft): ClientPortalSolutionSummary {
  return {
    solutionDesignSessionId: draft.solutionDesignSessionId,
    tenantId: draft.tenantId,
    solutionId: draft.solutionId,
    solutionSlug: draft.solutionSlug,
    title: draft.title,
    solutionType: draft.solutionType,
    objectClass: draft.objectClass,
    status: draft.status,
    portalId: draft.portalId,
    blueprintId: draft.blueprint.blueprintId,
    blueprintReleaseId: draft.blueprintRelease?.releaseId ?? null,
    selectedWidgetIds: draft.blueprint.blockInstances.map((instance) => instance.widgetId),
    sourceKinds: draft.sourceMappings.map((mapping) => mapping.sourceKind),
    functionBindingIds: draft.functionBindings.map((binding) => binding.bindingId),
    connectorBindings: draft.connectorBindings.map((binding) => ({
      bindingId: binding.bindingId,
      sourceKind: binding.sourceKind,
      displayName: binding.displayName,
      connectionState: binding.connectionState,
      primitiveRoute: binding.primitiveRoute,
    })),
    dataSources: summarizeClientPortalSolutionDataSources(draft),
    metricContracts: draft.metricContracts,
    validation: draft.validation,
    publishedAt: draft.publishedAt,
    updatedAt: draft.updatedAt,
  };
}

export function serializeClientPortalSolutionDraftForEditor(
  draft: ClientPortalSolutionDraft,
): ClientPortalSolutionEditorPayload {
  return {
    ...summarizeClientPortalSolution(draft),
    blueprint: draft.blueprint,
    sourceMappings: draft.sourceMappings,
    functionBindings: draft.functionBindings,
    connectorBindings: draft.connectorBindings,
    blueprintRelease: draft.blueprintRelease,
    portalInstance: draft.portalInstance,
    releaseGraph: draft.releaseGraph,
    metadata: draft.metadata,
    createdBy: draft.createdBy,
    updatedBy: draft.updatedBy,
    createdAt: draft.createdAt,
  };
}
