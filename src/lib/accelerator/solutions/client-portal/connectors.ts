import type { SupabaseClient } from "@supabase/supabase-js";
import { ACCELERATOR_SOURCE_KINDS, getAcceleratorSourceConnector } from "@/lib/accelerator/object-system";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type { AcceleratorConnectorBindingInput } from "@/lib/accelerator/state-engine";
import {
  evaluateSolutionSourceIntakePlan,
  findSourceIntakeContractForMapping,
  readSolutionSourceIntakePlanFromMetadata,
} from "../source-intake-contracts";
import { titleFromSlug } from "./utils";
import type { ClientPortalSolutionDataSourceSummary, ClientPortalSolutionDraft } from "./types";
import type { PortalSourceMapping } from "@/lib/accelerator/portal-builder";

export function summarizeClientPortalSolutionDataSources(draft: ClientPortalSolutionDraft): ClientPortalSolutionDataSourceSummary[] {
  const sourceIntakePlan = readSolutionSourceIntakePlanFromMetadata(draft.metadata);
  return draft.sourceMappings.map((mapping) => {
    const binding = findConnectorBindingForSourceMapping(draft.connectorBindings, mapping);
    const connector = getAcceleratorSourceConnector(mapping.sourceKind);
    const intakeContract = findSourceIntakeContractForMapping(sourceIntakePlan, mapping.mappingId);
    return {
      mappingId: mapping.mappingId,
      portalId: mapping.portalId,
      objectClass: mapping.objectClass,
      sourceKind: mapping.sourceKind,
      connectorId: connector?.connectorId ?? null,
      connectorAuthMode: connector?.authMode ?? null,
      bindingId: binding?.bindingId ?? null,
      displayName: binding?.displayName ?? connector?.displayName ?? titleFromSlug(mapping.sourceKind),
      connectionState: binding?.connectionState ?? "missing",
      primitiveRoute: binding?.primitiveRoute ?? null,
      configuredBy: typeof binding?.metadata?.configuredBy === "string" ? binding.metadata.configuredBy : null,
      credentialsRef: typeof binding?.metadata?.credentialsRef === "string" ? binding.metadata.credentialsRef : null,
      sourceRef: typeof binding?.metadata?.sourceRef === "string" ? binding.metadata.sourceRef : null,
      intakePlanId: sourceIntakePlan?.intakePlanId ?? null,
      intakeQuestionnaireId: sourceIntakePlan?.questionnaireId ?? null,
      intakeContractId: intakeContract?.contractId ?? null,
      intakeRequestBlockId: intakeContract?.requestBlockId ?? null,
      intakeBlockStringHash: sourceIntakePlan?.blockStringHash ?? null,
      widgetRequirementCount: sourceIntakePlan?.widgetDataRequirements.filter((requirement) => requirement.mappingId === mapping.mappingId).length ?? 0,
      instantiationRequirementId: sourceIntakePlan?.instantiationRequirements.find((requirement) => requirement.sourceMappingId === mapping.mappingId)?.requirementId ?? null,
    };
  });
}

export function assertPublishDataSourcesAreLive(draft: ClientPortalSolutionDraft) {
  const readiness = evaluatePublishDataSourceReadiness(draft);
  if (!readiness.ok) {
    throw new Error(`Client portal solution cannot publish with fake or unconfigured data sources: ${readiness.failures.join(" ")}`);
  }
}

export function evaluatePublishDataSourceReadiness(draft: ClientPortalSolutionDraft) {
  const failures: string[] = [];
  const sourceIntakePlan = readSolutionSourceIntakePlanFromMetadata(draft.metadata);
  if (draft.sourceMappings.length === 0) {
    failures.push("At least one explicit source mapping is required.");
  }
  if (!sourceIntakePlan) {
    failures.push("Solution has no portal-builder source intake plan.");
  } else {
    const sourceIntakeReadiness = evaluateSolutionSourceIntakePlan({
      objectClass: draft.objectClass,
      plan: sourceIntakePlan,
      sourceMappings: draft.sourceMappings,
    });
    if (!sourceIntakeReadiness.ok) {
      failures.push(...sourceIntakeReadiness.failures);
    }
    if (sourceIntakePlan.widgetDataRequirements.length === 0) {
      failures.push("Source intake plan has no widget data requirements.");
    }
    if (sourceIntakePlan.instantiationRequirements.length !== draft.sourceMappings.length) {
      failures.push(`Source intake plan has ${sourceIntakePlan.instantiationRequirements.length} instantiation requirements for ${draft.sourceMappings.length} source mappings.`);
    }
  }

  for (const mapping of draft.sourceMappings) {
    const intakeContract = findSourceIntakeContractForMapping(sourceIntakePlan, mapping.mappingId);
    if (!intakeContract) {
      failures.push(`${mapping.sourceKind} has no request-block source intake contract.`);
    }
    const widgetRequirementCount = sourceIntakePlan?.widgetDataRequirements.filter((requirement) => requirement.mappingId === mapping.mappingId).length ?? 0;
    if (widgetRequirementCount === 0) {
      failures.push(`${mapping.sourceKind} is not consumed by any widget data contract.`);
    }
    const instantiationRequirement = sourceIntakePlan?.instantiationRequirements.find((requirement) => requirement.sourceMappingId === mapping.mappingId);
    if (!instantiationRequirement?.sourceEventRequired) {
      failures.push(`${mapping.sourceKind} has no source-event instantiation requirement.`);
    }
    const binding = findConnectorBindingForSourceMapping(draft.connectorBindings, mapping);
    if (!binding) {
      failures.push(`${mapping.sourceKind} has no connector binding.`);
      continue;
    }
    if (binding.primitiveRoute !== "accelerator.source.capture") {
      failures.push(`${mapping.sourceKind} bypasses accelerator.source.capture.`);
    }
    if (binding.connectionState !== "connected") {
      failures.push(`${mapping.sourceKind} is ${binding.connectionState}; publish requires connected.`);
    }
    if (!hasExplicitSourceConfiguration(binding)) {
      failures.push(`${mapping.sourceKind} only has generated/default metadata; configure a real source before publish.`);
    }
  }

  return { failures, ok: failures.length === 0 };
}

function findConnectorBindingForSourceMapping(
  bindings: readonly AcceleratorConnectorBindingInput[],
  mapping: PortalSourceMapping,
) {
  return bindings.find((binding) => (
    binding.sourceKind === mapping.sourceKind
    && binding.metadata?.sourceMappingId === mapping.mappingId
  )) ?? null;
}

function hasExplicitSourceConfiguration(binding: AcceleratorConnectorBindingInput) {
  const metadata = binding.metadata ?? {};
  const configuredBy = typeof metadata.configuredBy === "string" ? metadata.configuredBy : null;
  if (configuredBy && configuredBy !== "accelerator_solutions_api") return true;
  return [
    "credentialsRef",
    "connectionId",
    "sourceRef",
    "webhookId",
    "formId",
    "intakeQuestionnaireId",
    "intakeContractId",
    "mcpServerId",
    "manualSourceId",
    "importId",
    "portalNativeSourceId",
  ].some((key) => typeof metadata[key] === "string" && (metadata[key] as string).trim().length > 0)
    || metadata.portalNative === true;
}

export function normalizeClientPortalConnectorBindings(
  bindings: readonly AcceleratorConnectorBindingInput[],
): AcceleratorConnectorBindingInput[] {
  const allowedSourceKinds = new Set<string>(ACCELERATOR_SOURCE_KINDS);
  return bindings.map((binding) => {
    if (!binding.bindingId.trim()) {
      throw new Error("Connector binding id is required.");
    }
    if (!allowedSourceKinds.has(binding.sourceKind)) {
      throw new Error(`Unsupported connector source kind: ${binding.sourceKind}`);
    }
    if (binding.primitiveRoute !== "accelerator.source.capture") {
      throw new Error("Connector bindings must route through accelerator.source.capture.");
    }
    if (
      binding.connectionState !== "connected"
      && binding.connectionState !== "needs_credentials"
      && binding.connectionState !== "disabled"
    ) {
      throw new Error(`Unsupported connector state: ${binding.connectionState}`);
    }

    return {
      bindingId: binding.bindingId,
      sourceKind: binding.sourceKind,
      displayName: binding.displayName.trim() || titleFromSlug(binding.sourceKind),
      connectionState: binding.connectionState,
      primitiveRoute: "accelerator.source.capture",
      metadata: binding.metadata ?? {},
    };
  });
}

export async function resolveClientPortalPublishConnectorBindings(args: {
  db: SupabaseClient;
  draft: ClientPortalSolutionDraft;
  portalId: string;
  requestConnectorBindings?: readonly AcceleratorConnectorBindingInput[] | null;
}): Promise<AcceleratorConnectorBindingInput[]> {
  const persistedDraftBindings = normalizeClientPortalConnectorBindings(args.draft.connectorBindings);
  if (args.requestConnectorBindings) {
    const requestBindings = normalizeClientPortalConnectorBindings(args.requestConnectorBindings);
    if (connectorBindingHash(requestBindings) !== connectorBindingHash(persistedDraftBindings)) {
      throw new Error("Publish uses server-persisted connector bindings. Save connector changes before publishing; request-provided connector readiness is not trusted.");
    }
  }

  const { data, error } = await args.db
    .from("accelerator_solution_connector_bindings")
    .select("*")
    .eq("tenant_id", args.draft.tenantId)
    .eq("portal_id", args.portalId)
    .eq("solution_id", args.draft.solutionId);
  if (error) {
    throw new Error(`Failed to resolve durable connector bindings for publish: ${readErrorMessage(error)}`);
  }

  const rows = Array.isArray(data) ? data as Record<string, unknown>[] : [];
  if (rows.length === 0) {
    const externalBindings = persistedDraftBindings.filter(requiresDurableConnectorReadiness);
    if (externalBindings.length > 0) {
      throw new Error(`Publish requires durable connector readiness for external sources: ${externalBindings.map((binding) => binding.sourceKind).join(", ")}.`);
    }
    await persistDraftConnectorBindingsAsDurableRows({
      bindings: persistedDraftBindings,
      db: args.db,
      draft: args.draft,
      portalId: args.portalId,
    });
    return persistedDraftBindings;
  }
  return normalizeClientPortalConnectorBindings(rows.map((row) => connectorBindingFromDurableRow(row)));
}

async function persistDraftConnectorBindingsAsDurableRows(args: {
  bindings: readonly AcceleratorConnectorBindingInput[];
  db: SupabaseClient;
  draft: ClientPortalSolutionDraft;
  portalId: string;
}) {
  if (args.bindings.length === 0) return;
  const updatedAt = new Date().toISOString();
  const { error } = await args.db.from("accelerator_solution_connector_bindings").upsert(args.bindings.map((binding) => ({
    binding_id: binding.bindingId,
    tenant_id: args.draft.tenantId,
    portal_id: args.portalId,
    solution_id: args.draft.solutionId,
    source_kind: binding.sourceKind,
    display_name: binding.displayName,
    mode: "operator_configured",
    connection_state: binding.connectionState,
    credentials_ref: readMetadataString(binding.metadata, "credentialsRef"),
    primitive_route: binding.primitiveRoute,
    health_json: binding.metadata ?? {},
    accepted_payloads: [],
    readiness_json: {
      productionConnected: binding.connectionState === "connected",
      resolvedFrom: "accelerator_solution_design_sessions",
    },
    updated_at: updatedAt,
  })));
  if (error) {
    throw new Error(`Failed to persist durable connector readiness for publish: ${readErrorMessage(error)}`);
  }
}

function connectorBindingFromDurableRow(row: Record<string, unknown>): AcceleratorConnectorBindingInput {
  const readiness = readRecord(row.readiness_json);
  const health = readRecord(row.health_json);
  const connectionState = readConnectionState(row.connection_state);
  const sourceKind = readString(row, "source_kind") as AcceleratorConnectorBindingInput["sourceKind"];
  if (!readiness || readiness.productionConnected !== true) {
    throw new Error(`${readString(row, "source_kind")} durable connector readiness is not production connected.`);
  }
  if (health && health.status === "blocked") {
    throw new Error(`${readString(row, "source_kind")} durable connector health is blocked.`);
  }
  if (connectionState !== "connected") {
    throw new Error(`${readString(row, "source_kind")} durable connector state is ${connectionState}; publish requires connected.`);
  }

  const credentialsRef = readNullableString(row, "credentials_ref");
  if (requiresCredentialReference(sourceKind, credentialsRef, health)) {
    throw new Error(`${sourceKind} durable connector readiness is missing an active credential reference.`);
  }
  return {
    bindingId: readString(row, "binding_id"),
    sourceKind,
    displayName: readString(row, "display_name"),
    connectionState,
    primitiveRoute: readString(row, "primitive_route") as AcceleratorConnectorBindingInput["primitiveRoute"],
    metadata: {
      ...(health ?? {}),
      ...(credentialsRef ? { credentialsRef } : {}),
    },
  };
}

export function requiresDurableConnectorReadiness(binding: AcceleratorConnectorBindingInput) {
  const connector = getAcceleratorSourceConnector(binding.sourceKind);
  if (!connector) return true;
  return connector.authMode === "service" || connector.authMode === "signed_webhook";
}

function requiresCredentialReference(
  sourceKind: AcceleratorConnectorBindingInput["sourceKind"],
  credentialsRef: string | null,
  health: Record<string, unknown> | null,
) {
  const connector = getAcceleratorSourceConnector(sourceKind);
  if (!connector || (connector.authMode !== "service" && connector.authMode !== "signed_webhook")) return false;
  if (credentialsRef) return false;
  return ![
    "connectionId",
    "credentialsRef",
    "formId",
    "importId",
    "mcpServerId",
    "webhookId",
  ].some((key) => typeof health?.[key] === "string" && (health[key] as string).trim().length > 0);
}

function connectorBindingHash(bindings: readonly AcceleratorConnectorBindingInput[]) {
  return hashAcceleratorPrimitiveValue([...bindings]
    .map((binding) => ({
      bindingId: binding.bindingId,
      connectionState: binding.connectionState,
      displayName: binding.displayName,
      metadata: binding.metadata ?? {},
      primitiveRoute: binding.primitiveRoute,
      sourceKind: binding.sourceKind,
    }))
    .sort((left, right) => left.bindingId.localeCompare(right.bindingId)));
}

function readConnectionState(value: unknown): AcceleratorConnectorBindingInput["connectionState"] {
  if (value === "connected" || value === "disabled" || value === "needs_credentials") return value;
  throw new Error("Durable connector binding has an unsupported connection state.");
}

function readString(row: Record<string, unknown>, field: string) {
  const value = row[field];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Durable connector binding is missing ${field}.`);
  }
  return value.trim();
}

function readNullableString(row: Record<string, unknown>, field: string) {
  const value = row[field];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readMetadataString(metadata: Record<string, unknown> | undefined, field: string) {
  const value = metadata?.[field];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readErrorMessage(error: unknown) {
  return error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? error.message
    : String(error ?? "unknown error");
}
