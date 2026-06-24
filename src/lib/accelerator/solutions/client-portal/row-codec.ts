import type { AcceleratorConnectorBindingInput, AcceleratorPortalInstance, AcceleratorReleaseGraph } from "@/lib/accelerator/state-engine";
import type { PortalBlueprint, PortalBlueprintRelease, PortalFunctionBinding, PortalSourceMapping } from "@/lib/accelerator/portal-builder";
import { buildDefaultClientPortalMetricContracts, readMetricContractsFromMetadata } from "../metric-contracts";
import {
  normalizePortalObjectClass,
  normalizePortalSolutionType,
  readArray,
  readNullableRecord,
  readNullableString,
  readRecord,
  readStatus,
  readString,
} from "./utils";
import { validateClientPortalSolutionDraft } from "./validation";
import type { ClientPortalSolutionDraft, ClientPortalSolutionValidation } from "./types";

export type SolutionDesignRow = Record<string, unknown>;

export function toSolutionDesignRow(draft: ClientPortalSolutionDraft) {
  return {
    solution_design_session_id: draft.solutionDesignSessionId,
    tenant_id: draft.tenantId,
    solution_id: draft.solutionId,
    solution_slug: draft.solutionSlug,
    title: draft.title,
    solution_type: draft.solutionType,
    object_class: draft.objectClass,
    status: draft.status,
    portal_id: draft.portalId,
    blueprint_json: draft.blueprint,
    source_mappings_json: draft.sourceMappings,
    function_bindings_json: draft.functionBindings,
    connector_bindings_json: draft.connectorBindings,
    blueprint_release_json: draft.blueprintRelease,
    portal_instance_json: draft.portalInstance,
    release_graph_json: draft.releaseGraph,
    last_validation_json: draft.validation,
    metadata_json: {
      ...draft.metadata,
      solution_metric_contracts: draft.metricContracts,
    },
    created_by: draft.createdBy,
    updated_by: draft.updatedBy,
    published_at: draft.publishedAt,
    updated_at: draft.updatedAt ?? new Date().toISOString(),
  };
}

export function fromSolutionDesignRow(row: SolutionDesignRow): ClientPortalSolutionDraft {
  const blueprint = readRecord(row.blueprint_json) as PortalBlueprint;
  const metadata = readRecord(row.metadata_json);
  const sourceMappings = readArray(row.source_mappings_json) as PortalSourceMapping[];
  const solutionId = readString(row.solution_id);
  const tenantId = readString(row.tenant_id);
  const metricContracts = readMetricContractsFromMetadata(metadata)
    ?? buildDefaultClientPortalMetricContracts({
      blockInstances: blueprint.blockInstances,
      solutionId,
      sourceMappings,
      tenantId,
    });
  const draft = {
    solutionDesignSessionId: readString(row.solution_design_session_id),
    tenantId,
    solutionId,
    solutionSlug: readString(row.solution_slug),
    title: readString(row.title),
    solutionType: normalizePortalSolutionType(row.solution_type),
    objectClass: normalizePortalObjectClass(row.object_class, normalizePortalSolutionType(row.solution_type)),
    status: readStatus(row.status),
    portalId: readNullableString(row.portal_id),
    blueprint,
    sourceMappings,
    functionBindings: readArray(row.function_bindings_json) as PortalFunctionBinding[],
    connectorBindings: readArray(row.connector_bindings_json) as AcceleratorConnectorBindingInput[],
    blueprintRelease: readNullableRecord(row.blueprint_release_json) as PortalBlueprintRelease | null,
    portalInstance: readNullableRecord(row.portal_instance_json) as AcceleratorPortalInstance | null,
    releaseGraph: readNullableRecord(row.release_graph_json) as AcceleratorReleaseGraph | null,
    validation: readRecord(row.last_validation_json) as ClientPortalSolutionValidation,
    metricContracts,
    metadata: {
      ...metadata,
      solution_metric_contracts: metricContracts,
    },
    createdBy: readNullableString(row.created_by),
    updatedBy: readNullableString(row.updated_by),
    publishedAt: readNullableString(row.published_at),
    createdAt: readNullableString(row.created_at),
    updatedAt: readNullableString(row.updated_at),
  } satisfies ClientPortalSolutionDraft;

  return {
    ...draft,
    validation: draft.validation?.routePlan && draft.validation.checks?.some((check) => check.id === "metric.contracts")
      ? draft.validation
      : validateClientPortalSolutionDraft(draft),
  };
}
