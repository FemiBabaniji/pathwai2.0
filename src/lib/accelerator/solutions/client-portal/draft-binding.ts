import { buildPortalSourceMapping, type PortalBlueprint } from "@/lib/accelerator/portal-builder";
import { readPortalBuilderQuestionCopyOverrides } from "@/lib/accelerator/portal-builder/question-copy-overrides";
import type { AcceleratorConnectorBindingInput } from "@/lib/accelerator/state-engine";
import { buildSolutionSourceIntakePlan, withSolutionSourceIntakePlanMetadata } from "../source-intake-contracts";
import { buildDefaultConnectorBindings } from "./connector-defaults";
import { validateClientPortalSolutionDraft } from "./validation";
import { buildSourceIntakeWidgetContractsFromBlueprint } from "./widget-contract-builder";
import type { ClientPortalSolutionDraft } from "./types";

export function bindClientPortalSolutionDraftToPortal(args: {
  draft: ClientPortalSolutionDraft;
  portalId: string;
  connectorBindings?: readonly AcceleratorConnectorBindingInput[] | null;
  boundAt?: string | null;
}): ClientPortalSolutionDraft {
  const boundAt = args.boundAt ?? new Date().toISOString();
  const sourceMappings = args.draft.sourceMappings.map((mapping) => buildPortalSourceMapping({
    tenantId: args.draft.tenantId,
    portalId: args.portalId,
    sourceKind: mapping.sourceKind,
    objectClass: args.draft.objectClass,
    fieldMappings: mapping.fieldMappings,
    mappingScope: mapping.mappingScope,
  }));
  const blueprint = {
    ...args.draft.blueprint,
    sourceMappingIds: sourceMappings.map((mapping) => mapping.mappingId),
    draftUpdatedAt: boundAt,
  } satisfies PortalBlueprint;
  const connectorBindings = args.connectorBindings?.length
    ? remapConnectorBindingsToBoundMappings({
        bindings: args.connectorBindings,
        previousMappings: args.draft.sourceMappings,
        sourceMappings,
      })
    : buildDefaultConnectorBindings({
        tenantId: args.draft.tenantId,
        solutionSlug: args.draft.solutionSlug,
        portalId: args.portalId,
        sourceMappings,
      });
  const sourceIntakePlan = buildSolutionSourceIntakePlan({
    generatedAt: boundAt,
    objectClass: args.draft.objectClass,
    portalId: args.portalId,
    questionCopyOverrides: readPortalBuilderQuestionCopyOverrides(args.draft.metadata),
    solutionSlug: args.draft.solutionSlug,
    sourceMappings,
    tenantId: args.draft.tenantId,
    title: args.draft.title,
    widgetContracts: buildSourceIntakeWidgetContractsFromBlueprint({ blueprint }),
  });
  const boundDraft = {
    ...args.draft,
    status: "draft",
    portalId: args.portalId,
    blueprint,
    sourceMappings,
    connectorBindings,
    metadata: withSolutionSourceIntakePlanMetadata({
      ...args.draft.metadata,
      solution_metric_contracts: args.draft.metricContracts,
    }, sourceIntakePlan),
    updatedAt: boundAt,
  } satisfies ClientPortalSolutionDraft;
  const validation = validateClientPortalSolutionDraft(boundDraft, {
    requirePortalBinding: true,
    checkedAt: boundAt,
  });

  return {
    ...boundDraft,
    status: validation.ok ? "validated" : "draft",
    validation,
  };
}

function remapConnectorBindingsToBoundMappings(args: {
  bindings: readonly AcceleratorConnectorBindingInput[];
  previousMappings: ClientPortalSolutionDraft["sourceMappings"];
  sourceMappings: ClientPortalSolutionDraft["sourceMappings"];
}) {
  const boundMappingByPreviousId = new Map(args.previousMappings.map((mapping, index) => [
    mapping.mappingId,
    args.sourceMappings[index]?.mappingId ?? null,
  ]));
  const boundMappingIds = new Set(args.sourceMappings.map((mapping) => mapping.mappingId));
  return args.bindings.map((binding) => {
    const sourceMappingId = typeof binding.metadata?.sourceMappingId === "string"
      ? binding.metadata.sourceMappingId
      : null;
    const boundSourceMappingId = sourceMappingId && boundMappingIds.has(sourceMappingId)
      ? sourceMappingId
      : sourceMappingId
        ? boundMappingByPreviousId.get(sourceMappingId) ?? sourceMappingId
        : null;
    return {
      ...binding,
      metadata: {
        ...binding.metadata,
        ...(boundSourceMappingId ? { sourceMappingId: boundSourceMappingId } : {}),
      },
    };
  });
}
