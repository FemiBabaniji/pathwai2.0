import { selectClientPortalBlocks } from "./blueprint-builder";
import {
  buildEditorBaseDraft,
  resolveEditorSourceMappings,
  resolveSelectedWidgetIds,
} from "./draft-update-context";
import {
  buildEditorFunctionBindings,
  resolveEditorBlockInstances,
} from "./draft-update-blocks";
import {
  applyValidationStatus,
  buildEditorSourceIntakePlan,
  buildUpdatedEditorDraft,
  resolveEditorConnectorBindings,
  resolveEditorMetricContracts,
} from "./draft-update-assembly";
import type { ClientPortalDraftEditorUpdateArgs } from "./draft-update-types";
import type { ClientPortalSolutionDraft } from "./types";

export function updateClientPortalSolutionDraftFromEditor(
  args: ClientPortalDraftEditorUpdateArgs,
): ClientPortalSolutionDraft {
  const updatedAt = args.update.updatedAt ?? new Date().toISOString();
  const selectedWidgetIds = resolveSelectedWidgetIds(args);
  const blocks = selectClientPortalBlocks(selectedWidgetIds, args.draft.objectClass, args.draft.solutionType);
  const updatesPortalBlocks = Boolean(args.update.selectedWidgetIds || args.update.blockInstances);
  const updatesSources = Boolean(args.update.sourceKinds || args.update.sourceMappings);
  const base = buildEditorBaseDraft({ args, selectedWidgetIds, updatedAt });
  const sourceMappings = resolveEditorSourceMappings({
    args,
    base,
    updatesPortalBlocks,
  });
  const blockInstances = resolveEditorBlockInstances({ args, base, blocks });
  const functionBindings = buildEditorFunctionBindings(blocks, args.draft.objectClass);
  const connectorBindings = resolveEditorConnectorBindings({
    args,
    sourceMappings,
    updatesPortalBlocks,
    updatesSources,
  });
  const metricContracts = resolveEditorMetricContracts({
    args,
    base,
    blockInstances,
    sourceMappings,
  });
  const sourceIntakePlan = buildEditorSourceIntakePlan({
    args,
    base,
    blocks,
    blockInstances,
    sourceMappings,
    updatedAt,
  });
  const updated = buildUpdatedEditorDraft({
    args,
    base,
    blockInstances,
    connectorBindings,
    functionBindings,
    metricContracts,
    sourceIntakePlan,
    sourceMappings,
    updatedAt,
  });

  return applyValidationStatus(updated, updatedAt);
}
