import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import {
  buildSolutionSourceIntakePlan,
  evaluateSolutionSourceIntakePlan,
  evaluateSolutionSourceWidgetContractReadiness,
  readSolutionSourceIntakePlanFromMetadata,
} from "@/lib/accelerator/solutions/source-intake-contracts";
import {
  readPortalBuilderQuestionCopyOverrides,
} from "@/lib/accelerator/portal-builder/question-copy-overrides";
import type {
  AcceleratorSolutionEditorPayload,
  AcceleratorSolutionPortalBlockDesignerState,
} from "./solutions-client-contracts";

export function buildSolutionReleaseReviewState(args: {
  builder: AcceleratorSolutionPortalBlockDesignerState;
  solution: AcceleratorSolutionEditorPayload;
}): {
  approvals: {
    meta: string;
    status: string;
    title: string;
  };
  diffHash: string;
  diffRows: readonly string[];
  blockingReasons: readonly string[];
  publishable: boolean;
  readiness: {
    label: string;
    passed: boolean;
    sub: string;
  }[];
} {
  const validationChecks = new Map(args.solution.validation.checks?.map((check) => [check.id, check.status]) ?? []);
  const connectorCount = args.solution.connectorBindings.length;
  const sourceCount = args.solution.sourceMappings.length;
  const sourceBindingReadiness = evaluateSourceBindingReadiness(args.solution);
  const widgetContracts = buildSourceIntakeWidgetContractsFromBuilder(args.builder);
  const widgetContractReadiness = evaluateSolutionSourceWidgetContractReadiness({
    sourceMappings: args.solution.sourceMappings,
    widgetContracts,
  });
  const generatedSourceIntakePlan = buildSolutionSourceIntakePlan({
    objectClass: args.solution.objectClass,
    portalId: args.solution.portalId,
    questionCopyOverrides: readPortalBuilderQuestionCopyOverrides(args.solution.metadata),
    solutionSlug: args.solution.solutionSlug,
    sourceMappings: args.solution.sourceMappings,
    tenantId: args.solution.tenantId,
    title: args.solution.title,
    widgetContracts,
  });
  const persistedSourceIntakePlan = readSolutionSourceIntakePlanFromMetadata(args.solution.metadata);
  const persistedPlanCurrent = Boolean(
    persistedSourceIntakePlan
      && persistedSourceIntakePlan.blockStringHash === generatedSourceIntakePlan.blockStringHash,
  );
  const sourceIntakeReadiness = evaluateSolutionSourceIntakePlan({
    objectClass: args.solution.objectClass,
    plan: persistedSourceIntakePlan,
    sourceMappings: args.solution.sourceMappings,
  });
  const metricCount = args.solution.metricContracts.length;
  const requiredMetricCount = args.solution.metricContracts.filter((contract) => contract.requiredForPublish).length;
  const readiness = [
    readinessRow("Solution validation", args.solution.validation.ok, `${passedValidationCount(args.solution)} validation checks passing`),
    readinessRow("Required source mappings bound", validationChecks.get("source.mappings") === "pass", `${sourceCount} source mappings referenced by blueprint`),
    readinessRow("Widget data contracts mapped", widgetContractReadiness.ok, widgetContractReadiness.summary),
    readinessRow("Source intake questionnaire", sourceIntakeReadiness.ok, sourceIntakeReadiness.summary),
    readinessRow("Persisted intake contract current", persistedPlanCurrent, persistedSourceIntakePlan
      ? `stored ${persistedSourceIntakePlan.blockStringHash.slice(0, 12)} generated ${generatedSourceIntakePlan.blockStringHash.slice(0, 12)}`
      : "no persisted member-instantiation source intake plan"),
    readinessRow("Source connectors live", sourceBindingReadiness.connectedCount === sourceCount && sourceCount > 0, sourceBindingReadiness.connectionSummary),
    readinessRow("Source provenance explicit", sourceBindingReadiness.explicitCount === sourceCount && sourceCount > 0, sourceBindingReadiness.provenanceSummary),
    readinessRow("Connector bindings staged", connectorCount >= sourceCount && sourceBindingReadiness.missingCount === 0, `${connectorCount} of ${sourceCount} source connectors registered`),
    readinessRow("Portal blocks defined", validationChecks.get("blueprint.blocks") === "pass", `${args.builder.blockRows.length} blocks, ${args.builder.blockSummary.fullyBound} fully bound`),
    readinessRow("Metric contracts persisted", validationChecks.get("metric.contracts") === "pass", `${metricCount} contracts, ${requiredMetricCount} required for publish`),
    readinessRow("Runtime language compiled", validationChecks.get("contract.language") === "pass", `${args.builder.blockRows.length} block languages with compact/sidebar/workspace surfaces`),
    readinessRow("Instantiation route locked", validationChecks.get("primitive.route") === "pass", args.builder.runtimeRoutes.instantiatePrimitiveId),
  ];
  const blockingReasons = readiness
    .filter((row) => !row.passed)
    .map((row) => `${row.label}: ${row.sub}`);
  return {
    approvals: {
      meta: "1 required",
      status: "Publish requires a signed, release-scoped Super Admin intent and matching typed phrase.",
      title: "Signed Super Admin publish intent",
    },
    diffHash: `sha256:${hashAcceleratorPrimitiveValue({
      blueprint: args.solution.blueprint,
      connectorBindings: args.solution.connectorBindings,
      metricContracts: args.solution.metricContracts,
      sourceMappings: args.solution.sourceMappings,
      sourceIntakePlanHash: persistedSourceIntakePlan?.blockStringHash ?? null,
    }).slice(0, 12)}`,
    diffRows: buildDiffRows(args),
    blockingReasons,
    publishable: blockingReasons.length === 0,
    readiness,
  };
}

function buildDiffRows(args: {
  builder: AcceleratorSolutionPortalBlockDesignerState;
  solution: AcceleratorSolutionEditorPayload;
}) {
  const widgetContracts = buildSourceIntakeWidgetContractsFromBuilder(args.builder);
  const sourceIntakePlan = buildSolutionSourceIntakePlan({
    objectClass: args.solution.objectClass,
    portalId: args.solution.portalId,
    questionCopyOverrides: readPortalBuilderQuestionCopyOverrides(args.solution.metadata),
    solutionSlug: args.solution.solutionSlug,
    sourceMappings: args.solution.sourceMappings,
    tenantId: args.solution.tenantId,
    title: args.solution.title,
    widgetContracts,
  });
  const persistedSourceIntakePlan = readSolutionSourceIntakePlanFromMetadata(args.solution.metadata);
  return [
    `solution: ${args.solution.solutionSlug}`,
    `object_class: ${args.solution.objectClass}`,
    `portal_kind: ${args.solution.solutionType}`,
    `blueprint: ${args.builder.blockRows.length} widgets (${args.builder.blockRows.map((row) => `${row.widgetId}:${row.contractLanguage.render_surfaces.join("+")}`).join(", ")})`,
    `source_intake: ${sourceIntakePlan.questionnaireId} request_blocks=${sourceIntakePlan.requestBlocks.length} contracts=${sourceIntakePlan.contracts.length} block_string_sha=${sourceIntakePlan.blockStringHash.slice(0, 12)}`,
    `persisted_source_intake: ${persistedSourceIntakePlan?.questionnaireId ?? "missing"} block_string_sha=${persistedSourceIntakePlan?.blockStringHash.slice(0, 12) ?? "missing"}`,
    ...sourceIntakePlan.widgetDataRequirements.map((requirement) => `widget_data_contract: ${requirement.widgetId}.${requirement.instanceId} source=${requirement.sourceKind}.${requirement.mappingId} fields=${requirement.consumesObjectFields.join(",") || "none"} primitive=${requirement.projectionPrimitiveId}`),
    ...sourceIntakePlan.contracts.map((contract) => `source_intake_contract: ${contract.sourceKind}.${contract.mappingId} request_block=${contract.requestBlockId} fields=${contract.fieldBindings.length} workflow=${contract.temporalWorkflow}`),
    ...sourceIntakePlan.instantiationRequirements.map((requirement) => `instantiation_requirement: ${requirement.sourceKind}.${requirement.sourceMappingId} source_event=${requirement.sourceEventRequired ? "required" : "optional"} widgets=${requirement.widgetIds.join(",") || "source-only"}`),
    ...args.solution.sourceMappings.map((mapping) => sourceDiff(args.solution, mapping)),
    ...args.solution.connectorBindings.map((binding) => connectorDiff(binding)),
    ...args.solution.metricContracts.map((contract) => `metric: ${contract.metricKey} ${operatorSymbol(contract.operator)}${contract.threshold}`),
    `publish: accelerator.solution.publish_release -> solution_releases`,
    `release_graph: ${args.builder.runtimeRoutes.publishPrimitiveId}`,
    `instantiate: ${args.builder.runtimeRoutes.instantiatePrimitiveId}`,
  ];
}

function readinessRow(label: string, passed: boolean, sub: string) {
  return { label, passed, sub };
}

function passedValidationCount(solution: AcceleratorSolutionEditorPayload) {
  const checks = solution.validation.checks ?? [];
  return checks.filter((check) => check.status === "pass").length;
}

function connectorDiff(value: unknown) {
  const record = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const metadata = readRecord(record.metadata);
  const explicitRef = readExplicitSourceRef(metadata);
  return `connector: ${record.sourceKind ?? "unknown"} ${record.connectionState ?? "unknown"}${explicitRef ? ` ref=${explicitRef}` : " ref=missing"}`;
}

function sourceDiff(
  solution: AcceleratorSolutionEditorPayload,
  mapping: AcceleratorSolutionEditorPayload["sourceMappings"][number],
) {
  const connector = findConnectorBinding(solution.connectorBindings, mapping);
  const state = connector?.connectionState ?? "missing";
  const explicitRef = readExplicitSourceRef(connector?.metadata ?? null);
  const fields = mapping.fieldMappings.map((field) => field.objectField).filter(Boolean).join(",");
  return `source: ${mapping.sourceKind}.${mapping.mappingId} -> ${mapping.objectClass ?? solution.objectClass} (${state}, fields=${fields || "none"}, ref=${explicitRef ?? "missing"})`;
}

function evaluateSourceBindingReadiness(solution: AcceleratorSolutionEditorPayload) {
  const sourceCount = solution.sourceMappings.length;
  let connectedCount = 0;
  let explicitCount = 0;
  let missingCount = 0;
  const failures: string[] = [];

  for (const mapping of solution.sourceMappings) {
    const connector = findConnectorBinding(solution.connectorBindings, mapping);
    if (!connector) {
      missingCount += 1;
      failures.push(`${mapping.sourceKind}: missing connector`);
      continue;
    }
    if (connector.primitiveRoute !== "accelerator.source.capture") {
      failures.push(`${mapping.sourceKind}: bypasses source capture`);
    }
    if (connector.connectionState === "connected") {
      connectedCount += 1;
    } else {
      failures.push(`${mapping.sourceKind}: ${connector.connectionState}`);
    }
    if (hasExplicitSourceConfiguration(connector)) {
      explicitCount += 1;
    } else {
      failures.push(`${mapping.sourceKind}: no credential/source provenance`);
    }
  }

  return {
    connectedCount,
    connectionSummary: failures.length > 0
      ? `${connectedCount} of ${sourceCount} connected; blocked by ${failures.join("; ")}`
      : `${connectedCount} of ${sourceCount} connected through accelerator.source.capture`,
    explicitCount,
    missingCount,
    provenanceSummary: explicitCount === sourceCount && sourceCount > 0
      ? `${explicitCount} of ${sourceCount} connector bindings include explicit credential/source provenance`
      : `${explicitCount} of ${sourceCount} have explicit credential/source provenance`,
  };
}

type ConnectorBindingRecord = {
  bindingId: string | null;
  sourceKind: string | null;
  displayName: string | null;
  connectionState: string;
  primitiveRoute: string | null;
  metadata: Record<string, unknown> | null;
};

function findConnectorBinding(
  bindings: readonly unknown[],
  mapping: AcceleratorSolutionEditorPayload["sourceMappings"][number],
) {
  const connectors = bindings.map(readConnectorBinding).filter((binding): binding is ConnectorBindingRecord => Boolean(binding));
  return connectors.find((binding) => (
    binding.sourceKind === mapping.sourceKind
    && binding.metadata?.sourceMappingId === mapping.mappingId
  )) ?? connectors.find((binding) => binding.sourceKind === mapping.sourceKind) ?? null;
}

function readConnectorBinding(value: unknown): ConnectorBindingRecord | null {
  const record = readRecord(value);
  if (!record) return null;
  return {
    bindingId: readString(record.bindingId),
    sourceKind: readString(record.sourceKind),
    displayName: readString(record.displayName),
    connectionState: readString(record.connectionState) ?? "missing",
    primitiveRoute: readString(record.primitiveRoute),
    metadata: readRecord(record.metadata),
  };
}

function buildSourceIntakeWidgetContractsFromBuilder(
  builder: AcceleratorSolutionPortalBlockDesignerState,
) {
  return builder.blockRows.map((block) => ({
    blockId: block.blockId,
    dataMappingPaths: block.dataMappingPaths,
    instanceId: block.id,
    instantiationQuestionGroups: block.instantiationQuestionGroups,
    label: block.label,
    mappingMode: block.mappingMode,
    projectionPrimitiveId: block.contractPrimitive,
    renderSurfaces: block.contractLanguage.render_surfaces,
    runtimeContractHash: block.contractLanguage.language_hash,
    runtimeFieldPaths: block.runtimeFieldPaths,
    runtimeKind: block.runtimeKind,
    runtimeSubblockIds: block.contractLanguage.subblocks.map((subblock) => subblock.id),
    runtimeSubblocks: block.contractLanguage.subblocks.map((subblock) => ({
      id: subblock.id,
      tokenRoot: subblock.token_root,
    })),
    sourceBindingKind: block.sourceBindingKind,
    widgetId: block.widgetId,
  }));
}

function hasExplicitSourceConfiguration(binding: ConnectorBindingRecord) {
  const metadata = binding.metadata ?? {};
  const configuredBy = readString(metadata.configuredBy);
  if (configuredBy && configuredBy !== "accelerator_solutions_api") return true;
  return Boolean(readExplicitSourceRef(metadata)) || metadata.portalNative === true;
}

function readExplicitSourceRef(metadata: Record<string, unknown> | null) {
  if (!metadata) return null;
  for (const key of ["credentialsRef", "connectionId", "sourceRef", "webhookId", "formId", "mcpServerId", "manualSourceId", "importId", "portalNativeSourceId"]) {
    const value = readString(metadata[key]);
    if (value) return value;
  }
  return null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function operatorSymbol(operator: "gte" | "lte") {
  return operator === "lte" ? "<=" : ">=";
}
