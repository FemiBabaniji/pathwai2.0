import { readPortalBuilderQuestionCopyOverrides } from "@/lib/accelerator/portal-builder/question-copy-overrides";
import { type PortalBlockInstance, type PortalSourceMapping } from "@/lib/accelerator/portal-builder";
import { buildDefaultClientPortalMetricContracts, normalizeClientPortalMetricContracts, readMetricContractsFromMetadata } from "../metric-contracts";
import { buildSolutionSourceIntakePlan, withSolutionSourceIntakePlanMetadata } from "../source-intake-contracts";
import { selectClientPortalBlocks } from "./blueprint-builder";
import { buildDefaultConnectorBindings } from "./connector-defaults";
import { normalizeClientPortalConnectorBindings } from "./connectors";
import { validateClientPortalSolutionDraft } from "./validation";
import { buildSourceIntakeWidgetContractsFromBlueprint } from "./widget-contract-builder";
import type { ClientPortalDraftEditorUpdateArgs } from "./draft-update-types";
import type { ClientPortalSolutionDraft } from "./types";

export function resolveEditorConnectorBindings(args: {
  args: ClientPortalDraftEditorUpdateArgs;
  sourceMappings: readonly PortalSourceMapping[];
  updatesPortalBlocks: boolean;
  updatesSources: boolean;
}) {
  if (args.args.update.connectorBindings) {
    return normalizeClientPortalConnectorBindings(args.args.update.connectorBindings);
  }
  if (!args.updatesSources && !args.updatesPortalBlocks) return args.args.draft.connectorBindings;
  return buildDefaultConnectorBindings({
    tenantId: args.args.draft.tenantId,
    solutionSlug: args.args.draft.solutionSlug,
    portalId: args.args.draft.portalId,
    sourceMappings: args.sourceMappings,
  });
}

export function resolveEditorMetricContracts(args: {
  args: ClientPortalDraftEditorUpdateArgs;
  base: ClientPortalSolutionDraft;
  blockInstances: readonly PortalBlockInstance[];
  sourceMappings: readonly PortalSourceMapping[];
}) {
  return normalizeClientPortalMetricContracts(args.args.update.metricContracts ?? null)
    ?? readMetricContractsFromMetadata(args.base.metadata)
    ?? buildDefaultClientPortalMetricContracts({
      blockInstances: args.blockInstances,
      solutionId: args.args.draft.solutionId,
      sourceMappings: args.sourceMappings,
      tenantId: args.args.draft.tenantId,
    });
}

export function buildEditorSourceIntakePlan(args: {
  args: ClientPortalDraftEditorUpdateArgs;
  base: ClientPortalSolutionDraft;
  blocks: ReturnType<typeof selectClientPortalBlocks>;
  blockInstances: readonly PortalBlockInstance[];
  sourceMappings: readonly PortalSourceMapping[];
  updatedAt: string;
}) {
  return buildSolutionSourceIntakePlan({
    generatedAt: args.updatedAt,
    objectClass: args.args.draft.objectClass,
    portalId: args.args.draft.portalId,
    questionCopyOverrides: readPortalBuilderQuestionCopyOverrides(args.base.metadata),
    solutionSlug: args.args.draft.solutionSlug,
    sourceMappings: args.sourceMappings,
    tenantId: args.args.draft.tenantId,
    title: args.base.title,
    widgetContracts: buildSourceIntakeWidgetContractsFromBlueprint({
      blueprint: {
        ...args.base.blueprint,
        blockInstances: args.blockInstances,
      },
      blocks: args.blocks,
    }),
  });
}

export function buildUpdatedEditorDraft(args: {
  args: ClientPortalDraftEditorUpdateArgs;
  base: ClientPortalSolutionDraft;
  blockInstances: readonly PortalBlockInstance[];
  connectorBindings: ClientPortalSolutionDraft["connectorBindings"];
  functionBindings: ClientPortalSolutionDraft["functionBindings"];
  metricContracts: ClientPortalSolutionDraft["metricContracts"];
  sourceIntakePlan: ReturnType<typeof buildEditorSourceIntakePlan>;
  sourceMappings: readonly PortalSourceMapping[];
  updatedAt: string;
}) {
  const pages = args.base.blueprint.pages.map((page, index) => (
    index === 0 && args.args.update.layout
      ? { ...page, layout: args.args.update.layout }
      : page
  ));
  return {
    ...args.args.draft,
    title: args.base.title,
    status: "draft",
    blueprint: {
      ...args.base.blueprint,
      pages,
      blockInstances: args.blockInstances,
      sourceMappingIds: args.sourceMappings.map((mapping) => mapping.mappingId),
      functionBindingIds: args.functionBindings.map((binding) => binding.bindingId),
      draftUpdatedAt: args.updatedAt,
    },
    sourceMappings: args.sourceMappings,
    functionBindings: args.functionBindings,
    connectorBindings: args.connectorBindings,
    metricContracts: args.metricContracts,
    metadata: withSolutionSourceIntakePlanMetadata({
      ...args.base.metadata,
      solution_metric_contracts: args.metricContracts,
    }, args.sourceIntakePlan),
    updatedBy: args.args.actorUserId,
    updatedAt: args.updatedAt,
  } satisfies ClientPortalSolutionDraft;
}

export function applyValidationStatus(draft: ClientPortalSolutionDraft, checkedAt: string) {
  const validation = validateClientPortalSolutionDraft(draft, {
    requirePortalBinding: Boolean(draft.portalId),
    checkedAt,
  });
  return {
    ...draft,
    status: validation.ok ? "validated" : "draft",
    validation,
  } satisfies ClientPortalSolutionDraft;
}
