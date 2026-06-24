import { ACCELERATOR_SOURCE_KINDS, type AcceleratorPortalObjectClass, type AcceleratorSourceKind } from "@/lib/accelerator/object-system";
import { buildPortalSourceMapping, type PortalBlueprintKind, type PortalBuilderBlock, type PortalSourceFieldMapping, type PortalSourceMapping } from "@/lib/accelerator/portal-builder";
import { DEFAULT_CLIENT_SOURCE_KINDS } from "./constants";

export function buildMemberInstantiationSourceMappingsFromBlocks(args: {
  tenantId: string;
  portalId: string | null;
  objectClass: AcceleratorPortalObjectClass;
  blocks: readonly PortalBuilderBlock[];
  solutionType: PortalBlueprintKind;
}): PortalSourceMapping[] {
  return args.blocks.flatMap((block) => {
    const fieldMappings = buildMemberInstantiationFieldMappingsForBlock(block, args.solutionType);
    if (fieldMappings.length === 0) return [];
    return buildPortalSourceMapping({
      tenantId: args.tenantId,
      portalId: args.portalId,
      sourceKind: "portal_form",
      objectClass: args.objectClass,
      fieldMappings,
      mappingScope: `widget:${block.widgetId}`,
    });
  });
}

export function buildSourceFieldMappingsForKind(args: {
  blocks: readonly PortalBuilderBlock[];
  sourceKind: AcceleratorSourceKind;
  solutionType: PortalBlueprintKind;
}) {
  return dedupePortalSourceFields(args.blocks
    .filter((block) => block.sourceBindingKinds.some((bindingKind) => sourceKindMatchesBlockBinding(args.sourceKind, bindingKind)))
    .flatMap((block) => buildMemberInstantiationFieldMappingsForBlock(block, args.solutionType)));
}

export function resolveMemberInstantiationWidgetBindingKind(block: PortalBuilderBlock) {
  if (block.sourceBindingKinds.includes("manual")) return "manual";
  if (block.sourceBindingKinds.includes("tally")) return "tally";
  return block.sourceBindingKinds[0] ?? "unbound";
}

export function normalizeSourceKinds(sourceKinds: readonly AcceleratorSourceKind[] | null) {
  const kinds = sourceKinds?.length ? sourceKinds : DEFAULT_CLIENT_SOURCE_KINDS;
  const allowed = new Set<string>(ACCELERATOR_SOURCE_KINDS);
  const normalized = Array.from(new Set(kinds.map((kind) => String(kind).trim()).filter(Boolean)));
  const invalid = normalized.filter((kind) => !allowed.has(kind));
  if (invalid.length > 0) {
    throw new Error(`Unsupported source kinds: ${invalid.join(", ")}`);
  }
  return normalized as AcceleratorSourceKind[];
}

function buildMemberInstantiationFieldMappingsForBlock(
  block: PortalBuilderBlock,
  solutionType: PortalBlueprintKind,
): PortalSourceFieldMapping[] {
  const parentInstanceId = `${solutionType}.block.${block.widgetId}`;
  return dedupePortalSourceFields(block.dataMappingContract.instantiationQuestionGroups.flatMap((group) => (
    group.fields.map((field) => {
      const questionBlockIdentity = questionIdentityForField({ block, field, groupId: group.groupId, parentInstanceId, surface: group.surface });
      return {
        identity: false,
        objectField: field.objectField,
        parentInstanceId,
        parentWidgetId: block.widgetId,
        questionBlockIdentity,
        questionContractHash: field.contractHash,
        questionCopyKey: questionBlockIdentity,
        questionSurface: group.surface,
        required: field.required,
        sourceField: field.sourceField,
      };
    })
  )));
}

function dedupePortalSourceFields(fields: readonly PortalSourceFieldMapping[]) {
  const byObjectField = new Map<string, PortalSourceFieldMapping>();
  for (const field of fields) {
    const previous = byObjectField.get(field.objectField);
    byObjectField.set(field.objectField, previous
      ? {
          ...previous,
          identity: previous.identity || field.identity,
          parentInstanceId: previous.parentInstanceId ?? field.parentInstanceId,
          parentWidgetId: previous.parentWidgetId ?? field.parentWidgetId,
          questionBlockIdentity: previous.questionBlockIdentity ?? field.questionBlockIdentity,
          questionContractHash: previous.questionContractHash ?? field.questionContractHash,
          questionCopyKey: previous.questionCopyKey ?? field.questionCopyKey,
          questionSurface: previous.questionSurface ?? field.questionSurface,
          required: previous.required || field.required,
        }
      : field);
  }
  return [...byObjectField.values()];
}

function questionIdentityForField(args: {
  block: PortalBuilderBlock;
  field: PortalBuilderBlock["dataMappingContract"]["instantiationQuestionGroups"][number]["fields"][number];
  groupId: string;
  parentInstanceId: string;
  surface: NonNullable<PortalSourceFieldMapping["questionSurface"]>;
}) {
  return [
    args.block.widgetId,
    args.parentInstanceId,
    args.groupId,
    args.surface,
    args.field.contractHash,
    args.field.objectField,
  ].join("::");
}

function sourceKindMatchesBlockBinding(sourceKind: string, widgetBindingKind: string) {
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
