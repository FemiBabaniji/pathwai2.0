import { ACCELERATOR_SOURCE_KINDS } from "@/lib/accelerator/object-system";
import { buildPortalSourceMapping, type PortalSourceFieldMapping, type PortalSourceMapping } from "@/lib/accelerator/portal-builder";
import { findUnmappedSourceIntakeQuestionnaireFields, mapSourceMappingsFromQuestionnaireSections } from "../source-intake-contracts";
import { buildClientPortalSolutionDraft } from "./draft-builder";
import type { ClientPortalDraftEditorUpdateArgs } from "./draft-update-types";
import type { ClientPortalSolutionDraft, ClientPortalSolutionDraftUpdate } from "./types";

export function resolveSelectedWidgetIds(args: ClientPortalDraftEditorUpdateArgs) {
  return args.update.selectedWidgetIds
    ?? args.update.blockInstances?.map((instance) => instance.widgetId)
    ?? args.draft.blueprint.blockInstances.map((instance) => instance.widgetId);
}

export function buildEditorBaseDraft(args: {
  args: ClientPortalDraftEditorUpdateArgs;
  selectedWidgetIds: readonly string[];
  updatedAt: string;
}) {
  return buildClientPortalSolutionDraft({
    tenantId: args.args.draft.tenantId,
    actorUserId: args.args.draft.createdBy,
    title: args.args.update.title ?? args.args.draft.title,
    solutionSlug: args.args.draft.solutionSlug,
    solutionType: args.args.draft.solutionType,
    objectClass: args.args.draft.objectClass,
    selectedWidgetIds: args.selectedWidgetIds,
    sourceKinds: args.args.update.sourceKinds
      ?? args.args.update.sourceMappings?.map((mapping) => mapping.sourceKind)
      ?? null,
    connectorBindings: args.args.draft.connectorBindings,
    metadata: {
      ...args.args.draft.metadata,
      ...args.args.update.metadata,
    },
    generatedAt: args.updatedAt,
  });
}

export function resolveEditorSourceMappings(args: {
  args: ClientPortalDraftEditorUpdateArgs;
  base: ClientPortalSolutionDraft;
  updatesPortalBlocks: boolean;
}) {
  const baseSourceMappings = resolveBaseEditorSourceMappings(args);
  assertSourceIntakeSectionsMapped(args.args.update.sourceIntakeSections);
  return args.args.update.sourceIntakeSections
    ? mapSourceMappingsFromQuestionnaireSections({
        sections: args.args.update.sourceIntakeSections,
        sourceMappings: baseSourceMappings,
      })
    : baseSourceMappings;
}

function resolveBaseEditorSourceMappings(args: {
  args: ClientPortalDraftEditorUpdateArgs;
  base: ClientPortalSolutionDraft;
  updatesPortalBlocks: boolean;
}) {
  if (args.args.update.sourceMappings) {
    return normalizeEditorSourceMappings({
      draft: args.args.draft,
      mappings: args.args.update.sourceMappings,
      referenceMappings: args.base.sourceMappings,
    });
  }
  if (args.args.update.sourceKinds || args.updatesPortalBlocks) return args.base.sourceMappings;
  return args.args.draft.sourceMappings.length > 0
    ? args.args.draft.sourceMappings
    : args.base.sourceMappings;
}

function assertSourceIntakeSectionsMapped(
  sections: ClientPortalSolutionDraftUpdate["sourceIntakeSections"],
) {
  if (!sections) return;
  const mappingIssues = findUnmappedSourceIntakeQuestionnaireFields(sections);
  if (mappingIssues.length > 0) {
    throw new Error(`Member instantiation intake has unmapped fields: ${mappingIssues.map((issue) => issue.message).join("; ")}`);
  }
}

function normalizeEditorSourceMappings(args: {
  draft: ClientPortalSolutionDraft;
  mappings: readonly PortalSourceMapping[];
  referenceMappings: readonly PortalSourceMapping[];
}) {
  return args.mappings.map((mapping) => {
    if (mapping.tenantId !== args.draft.tenantId) {
      throw new Error(`Source mapping ${mapping.mappingId} is not scoped to this tenant.`);
    }
    if (mapping.objectClass !== args.draft.objectClass) {
      throw new Error(`Source mapping ${mapping.mappingId} must target ${args.draft.objectClass} objects.`);
    }
    if (!ACCELERATOR_SOURCE_KINDS.includes(mapping.sourceKind)) {
      throw new Error(`Unsupported source mapping kind: ${mapping.sourceKind}`);
    }
    const fieldMappings = mapping.fieldMappings.map((field) => enrichSourceFieldMapping({
      field,
      referenceMappings: args.referenceMappings,
      sourceKind: mapping.sourceKind,
    }));
    if (mapping.portalId === args.draft.portalId) return { ...mapping, fieldMappings };
    return buildPortalSourceMapping({
      tenantId: args.draft.tenantId,
      portalId: args.draft.portalId,
      sourceKind: mapping.sourceKind,
      objectClass: args.draft.objectClass,
      fieldMappings,
      mappingScope: mapping.mappingScope,
    });
  });
}

function enrichSourceFieldMapping(args: {
  field: PortalSourceFieldMapping;
  referenceMappings: readonly PortalSourceMapping[];
  sourceKind: PortalSourceMapping["sourceKind"];
}): PortalSourceFieldMapping {
  const reference = args.referenceMappings
    .filter((mapping) => mapping.sourceKind === args.sourceKind)
    .flatMap((mapping) => mapping.fieldMappings)
    .find((field) => field.objectField === args.field.objectField && field.sourceField === args.field.sourceField);
  if (!reference) return args.field;
  return {
    ...args.field,
    parentInstanceId: args.field.parentInstanceId ?? reference.parentInstanceId,
    parentWidgetId: args.field.parentWidgetId ?? reference.parentWidgetId,
    questionBlockIdentity: args.field.questionBlockIdentity ?? reference.questionBlockIdentity,
    questionContractHash: args.field.questionContractHash ?? reference.questionContractHash,
    questionCopyKey: args.field.questionCopyKey ?? reference.questionCopyKey,
    questionSurface: args.field.questionSurface ?? reference.questionSurface,
  };
}
