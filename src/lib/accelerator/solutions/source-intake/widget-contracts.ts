import {
  buildMemberInstantiationQuestionGroupContracts,
  buildMemberInstantiationQuestionParentContract,
  flattenMemberInstantiationQuestionGroups,
  validateMemberInstantiationQuestionCascade,
} from "@/lib/accelerator/portal-builder/member-instantiation-question-block-contracts";
import type {
  AcceleratorSolutionSourceIntakeWidgetContractInput,
  AcceleratorSolutionSourceIntakeWidgetRequirement,
  SourceIntakeMapping,
} from "./types";
import { normalizePathPart } from "./utils";

type NormalizedWidgetContract = AcceleratorSolutionSourceIntakeWidgetContractInput & {
  label: string;
  renderSurfaces: readonly string[];
  runtimeContractHash: string | null;
};

export function evaluateSolutionSourceWidgetContractReadiness(args: {
  sourceMappings: readonly SourceIntakeMapping[];
  widgetContracts: readonly AcceleratorSolutionSourceIntakeWidgetContractInput[];
}) {
  const requirements = buildSourceIntakeWidgetRequirements(args);
  const failures: string[] = [];
  const mappedSourceKinds = new Set(args.sourceMappings.map((mapping) => mapping.sourceKind));
  const activeWidgetContracts = normalizeWidgetContracts(args.widgetContracts)
    .filter((widget) => widget.sourceBindingKind !== "unbound")
    .filter(widgetHasMemberInstantiationQuestions);

  for (const widget of activeWidgetContracts) {
    const hasCompatibleMapping = [...mappedSourceKinds].some((sourceKind) => (
      sourceKindMatchesWidgetBinding(sourceKind, widget.sourceBindingKind)
    ));
    if (!hasCompatibleMapping) failures.push(`${widget.widgetId}: ${widget.sourceBindingKind} has no source mapping`);
    if (widget.runtimeFieldPaths.length === 0 && widget.dataMappingPaths.length === 0) {
      failures.push(`${widget.widgetId}: no widget data contract paths`);
    }
    if (widget.instantiationQuestionGroups?.flatMap((group) => group.fields).length === 0) {
      failures.push(`${widget.widgetId}: no instantiation question contracts`);
    }
    if (!widget.runtimeContractHash) failures.push(`${widget.widgetId}: no runtime contract hash`);
    const groupContracts = buildQuestionGroupContractsForWidget(widget);
    const cascade = validateMemberInstantiationQuestionCascade(groupContracts);
    if (!cascade.ok) failures.push(...cascade.failures);
  }

  return {
    failures,
    ok: activeWidgetContracts.length > 0 && failures.length === 0,
    requirementCount: requirements.length,
    summary: failures.length > 0
      ? `${requirements.length} widget-source requirements; blocked by ${failures.join("; ")}`
      : `${requirements.length} widget-source requirements cover ${activeWidgetContracts.length} portal blocks`,
  };
}

export function buildSourceIntakeWidgetRequirements(args: {
  sourceMappings: readonly SourceIntakeMapping[];
  widgetContracts: readonly AcceleratorSolutionSourceIntakeWidgetContractInput[];
}) {
  return normalizeWidgetContracts(args.widgetContracts).flatMap((widget) => {
    if (widget.sourceBindingKind === "unbound") return [];
    if (!widgetHasMemberInstantiationQuestions(widget)) return [];
    const compatibleMappings = args.sourceMappings.filter((candidate) => (
      sourceKindMatchesWidgetBinding(candidate.sourceKind, widget.sourceBindingKind)
    ));
    const mapping = compatibleMappings.find((candidate) => candidate.fieldMappings.some((field) => (
      widgetConsumesObjectField(widget, field.objectField)
    ))) ?? compatibleMappings[0];
    if (!mapping) return [];
    const objectFields = mapping.fieldMappings.map((field) => field.objectField);
    const consumedFields = objectFields.filter((field) => widgetConsumesObjectField(widget, field));
    const fields = consumedFields.length > 0 ? consumedFields : objectFields;
    const questionGroupContracts = buildQuestionGroupContractsForWidget(widget);
    const questionBlockContracts = flattenMemberInstantiationQuestionGroups(questionGroupContracts);
    return [{
      blockId: widget.blockId,
      consumesObjectFields: fields,
      dataMappingPaths: widget.dataMappingPaths,
      instanceId: widget.instanceId,
      mappingId: mapping.mappingId,
      mappingMode: widget.mappingMode,
      projectionPrimitiveId: widget.projectionPrimitiveId,
      questionBlockContracts,
      questionContracts: questionContractsForFields(widget, fields),
      questionGroupContracts,
      runtimeContractHash: widget.runtimeContractHash,
      runtimeFieldPaths: widget.runtimeFieldPaths,
      runtimeKind: widget.runtimeKind,
      sourceKind: mapping.sourceKind,
      widgetId: widget.widgetId,
    } satisfies AcceleratorSolutionSourceIntakeWidgetRequirement];
  });
}

export function summarizeWidgetRequirements(
  requirements: readonly AcceleratorSolutionSourceIntakeWidgetRequirement[],
) {
  const widgetIds = [...new Set(requirements.map((requirement) => requirement.widgetId))];
  return widgetIds.length > 0 ? `${widgetIds.join(", ")} widget contracts` : "portal instantiation source contract";
}

export function summarizeFieldWidgetUsage(
  objectField: string,
  requirements: readonly AcceleratorSolutionSourceIntakeWidgetRequirement[],
) {
  const widgetIds = requirements
    .filter((requirement) => requirement.consumesObjectFields.includes(objectField))
    .map((requirement) => requirement.widgetId);
  return widgetIds.length > 0
    ? `Required by ${[...new Set(widgetIds)].join(", ")}.`
    : "Required by instantiation source mapping.";
}

function normalizeWidgetContracts(
  widgets: readonly AcceleratorSolutionSourceIntakeWidgetContractInput[],
): NormalizedWidgetContract[] {
  return widgets.map((widget) => ({
    ...widget,
    instantiationQuestionGroups: widget.instantiationQuestionGroups ?? [],
    label: widget.label ?? widget.widgetId,
    renderSurfaces: widget.renderSurfaces ?? [],
    runtimeContractHash: widget.runtimeContractHash ?? null,
    runtimeSubblockIds: widget.runtimeSubblockIds ?? [],
    runtimeSubblocks: widget.runtimeSubblocks ?? [],
  }));
}

function widgetHasMemberInstantiationQuestions(widget: NormalizedWidgetContract) {
  return (widget.instantiationQuestionGroups ?? [])
    .some((group) => group.fields.length > 0);
}

function buildQuestionGroupContractsForWidget(widget: NormalizedWidgetContract) {
  if (!widget.runtimeContractHash) return [];
  return buildMemberInstantiationQuestionGroupContracts({
    groups: widget.instantiationQuestionGroups ?? [],
    parent: buildMemberInstantiationQuestionParentContract({
      blockId: widget.blockId,
      dataMappingPaths: widget.dataMappingPaths,
      instanceId: widget.instanceId,
      label: widget.label,
      projectionPrimitiveId: widget.projectionPrimitiveId,
      renderSurfaces: widget.renderSurfaces,
      runtimeContractHash: widget.runtimeContractHash,
      runtimeFieldPaths: widget.runtimeFieldPaths,
      runtimeKind: widget.runtimeKind,
      runtimeSubblockIds: widget.runtimeSubblockIds ?? [],
      runtimeSubblocks: widget.runtimeSubblocks ?? [],
      sourceBindingKind: widget.sourceBindingKind,
      sourceLabel: widget.sourceBindingKind.replace(/_/g, " "),
      widgetId: widget.widgetId,
    }),
  });
}

function questionContractsForFields(
  widget: NormalizedWidgetContract,
  objectFields: readonly string[],
) {
  const fieldSet = new Set(objectFields);
  const seen = new Set<string>();
  return (widget.instantiationQuestionGroups ?? [])
    .flatMap((group) => group.fields)
    .filter((field) => fieldSet.has(field.objectField))
    .filter((field) => {
      const key = `${field.contractHash}:${field.objectField}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function sourceKindMatchesWidgetBinding(sourceKind: string, widgetBindingKind: string) {
  if (sourceKind === widgetBindingKind) return true;
  const aliases: Record<string, readonly string[]> = {
    airtable: ["manual"],
    csv: ["manual"],
    mcp_import: ["manual"],
    portal_activity: ["manual"],
    portal_form: ["manual", "tally"],
    portal_upload: ["document_workspace"],
    webhook: ["manual"],
  };
  return aliases[sourceKind]?.includes(widgetBindingKind) === true;
}

function widgetConsumesObjectField(
  widget: AcceleratorSolutionSourceIntakeWidgetContractInput,
  objectField: string,
) {
  const normalized = normalizePathPart(objectField);
  return [...widget.runtimeFieldPaths, ...widget.dataMappingPaths].some((path) => normalizePathPart(path).includes(normalized));
}
