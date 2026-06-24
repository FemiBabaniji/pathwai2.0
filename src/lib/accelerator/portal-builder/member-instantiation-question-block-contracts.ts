import type {
  PortalBuilderBlockInstantiationQuestionGroup,
  PortalBuilderInstantiationQuestionField,
} from "./question-contracts";

export const MEMBER_INSTANTIATION_QUESTION_BLOCK_CONTRACT_VERSION = 1;

export const memberInstantiationQuestionSurfaces = [
  "compact",
  "sidebar",
  "workspace",
] as const;

export type MemberInstantiationQuestionSurface =
  typeof memberInstantiationQuestionSurfaces[number];

export type MemberInstantiationQuestionParentContract = {
  blockId: string;
  dataMappingPaths: readonly string[];
  instanceId: string;
  label: string;
  projectionPrimitiveId: string;
  runtimeContractHash: string;
  runtimeFieldPaths: readonly string[];
  runtimeKind: string;
  runtimeSubblockIds: readonly string[];
  runtimeSubblocks: readonly MemberInstantiationQuestionRuntimeSubblockContract[];
  sourceBindingKind: string;
  sourceLabel: string;
  surfaces: readonly MemberInstantiationQuestionSurface[];
  widgetId: string;
};

export type MemberInstantiationQuestionRuntimeSubblockContract = {
  id: string;
  tokenRoot: string;
};

export type MemberInstantiationQuestionSurfaceContract = {
  childWrites: boolean;
  fieldPath: string;
  parentAvailable: boolean;
  surface: MemberInstantiationQuestionSurface;
};

export type MemberInstantiationQuestionChildContract = {
  contractHash: string;
  copy: PortalBuilderInstantiationQuestionField["copy"];
  fieldPath: string;
  groupId: string;
  groupTitle: string;
  identity: string;
  label: string;
  questionType: PortalBuilderInstantiationQuestionField["questionType"];
  required: boolean;
  runtimeQuestionType: PortalBuilderInstantiationQuestionField["runtimeQuestionType"];
  sourceField: string;
  surface: MemberInstantiationQuestionSurface;
  surfaceContracts: readonly MemberInstantiationQuestionSurfaceContract[];
  validation: PortalBuilderInstantiationQuestionField["validation"];
  version: PortalBuilderInstantiationQuestionField["version"];
};

export type MemberInstantiationQuestionBlockContract = {
  child: MemberInstantiationQuestionChildContract;
  kind: "accelerator.member_instantiation.question_block_contract";
  parent: MemberInstantiationQuestionParentContract;
  version: typeof MEMBER_INSTANTIATION_QUESTION_BLOCK_CONTRACT_VERSION;
};

export type MemberInstantiationQuestionGroupContract = {
  children: readonly MemberInstantiationQuestionBlockContract[];
  groupId: string;
  kind: "accelerator.member_instantiation.question_group_contract";
  parent: MemberInstantiationQuestionParentContract;
  surface: MemberInstantiationQuestionSurface;
  title: string;
  version: typeof MEMBER_INSTANTIATION_QUESTION_BLOCK_CONTRACT_VERSION;
};

export function buildMemberInstantiationQuestionParentContract(args: {
  blockId: string;
  dataMappingPaths: readonly string[];
  instanceId: string;
  label: string;
  projectionPrimitiveId: string;
  renderSurfaces: readonly string[];
  runtimeContractHash: string;
  runtimeFieldPaths: readonly string[];
  runtimeKind: string;
  runtimeSubblockIds: readonly string[];
  runtimeSubblocks: readonly MemberInstantiationQuestionRuntimeSubblockContract[];
  sourceBindingKind: string;
  sourceLabel: string;
  widgetId: string;
}): MemberInstantiationQuestionParentContract {
  return {
    blockId: args.blockId,
    dataMappingPaths: args.dataMappingPaths,
    instanceId: args.instanceId,
    label: args.label,
    projectionPrimitiveId: args.projectionPrimitiveId,
    runtimeContractHash: args.runtimeContractHash,
    runtimeFieldPaths: args.runtimeFieldPaths,
    runtimeKind: args.runtimeKind,
    runtimeSubblockIds: args.runtimeSubblockIds,
    runtimeSubblocks: args.runtimeSubblocks,
    sourceBindingKind: args.sourceBindingKind,
    sourceLabel: args.sourceLabel,
    surfaces: normalizeMemberInstantiationQuestionSurfaces(args.renderSurfaces),
    widgetId: args.widgetId,
  };
}

export function buildMemberInstantiationQuestionGroupContracts(args: {
  groups: readonly PortalBuilderBlockInstantiationQuestionGroup[];
  parent: MemberInstantiationQuestionParentContract;
}): readonly MemberInstantiationQuestionGroupContract[] {
  return args.groups.map((group) => ({
    children: group.fields.map((field) => buildMemberInstantiationQuestionBlockContract({
      field,
      group,
      parent: args.parent,
    })),
    groupId: group.groupId,
    kind: "accelerator.member_instantiation.question_group_contract",
    parent: args.parent,
    surface: group.surface,
    title: group.title,
    version: MEMBER_INSTANTIATION_QUESTION_BLOCK_CONTRACT_VERSION,
  }));
}

export function buildMemberInstantiationQuestionBlockContract(args: {
  field: PortalBuilderInstantiationQuestionField;
  group: Pick<PortalBuilderBlockInstantiationQuestionGroup, "groupId" | "surface" | "title">;
  parent: MemberInstantiationQuestionParentContract;
}): MemberInstantiationQuestionBlockContract {
  const identity = memberInstantiationQuestionIdentity({
    contractHash: args.field.contractHash,
    fieldPath: args.field.objectField,
    groupId: args.group.groupId,
    instanceId: args.parent.instanceId,
    surface: args.group.surface,
    widgetId: args.parent.widgetId,
  });
  return {
    child: {
      contractHash: args.field.contractHash,
      copy: args.field.copy,
      fieldPath: args.field.objectField,
      groupId: args.group.groupId,
      groupTitle: args.group.title,
      identity,
      label: args.field.label,
      questionType: args.field.questionType,
      required: args.field.required,
      runtimeQuestionType: args.field.runtimeQuestionType,
      sourceField: args.field.sourceField,
      surface: args.group.surface,
      surfaceContracts: memberInstantiationSurfaceContracts({
        fieldPath: args.field.objectField,
        parentSurfaces: args.parent.surfaces,
        questionSurface: args.group.surface,
      }),
      validation: args.field.validation,
      version: args.field.version,
    },
    kind: "accelerator.member_instantiation.question_block_contract",
    parent: args.parent,
    version: MEMBER_INSTANTIATION_QUESTION_BLOCK_CONTRACT_VERSION,
  };
}

export function flattenMemberInstantiationQuestionGroups(
  groups: readonly MemberInstantiationQuestionGroupContract[],
) {
  return groups.flatMap((group) => group.children);
}

export function validateMemberInstantiationQuestionCascade(
  groups: readonly MemberInstantiationQuestionGroupContract[],
) {
  const failures: string[] = [];
  const identities = new Set<string>();
  for (const group of groups) {
    if (!group.parent.runtimeContractHash) {
      failures.push(`${group.parent.widgetId}: missing runtime contract hash`);
    }
    if (!group.parent.projectionPrimitiveId) {
      failures.push(`${group.parent.widgetId}: missing projection primitive`);
    }
    if (group.parent.runtimeSubblocks.length === 0) {
      failures.push(`${group.parent.widgetId}: missing runtime subblock hierarchy`);
    }
    if (!group.parent.surfaces.includes(group.surface)) {
      failures.push(`${group.parent.widgetId}/${group.groupId}: ${group.surface} is not available on parent widget`);
    }
    for (const child of group.children) {
      if (identities.has(child.child.identity)) {
        failures.push(`${child.child.identity}: duplicate child question identity`);
      }
      identities.add(child.child.identity);
      if (!child.child.surfaceContracts.some((surface) => surface.childWrites && surface.parentAvailable)) {
        failures.push(`${child.child.identity}: child question has no writable parent surface`);
      }
      if (!child.child.contractHash || !child.child.fieldPath || !child.child.sourceField) {
        failures.push(`${child.child.identity}: child question is missing field ownership metadata`);
      }
      if (!parentOwnsQuestionField(group.parent, child.child)) {
        failures.push(`${child.child.identity}: child field is not owned by parent runtime/data paths`);
      }
    }
  }
  return { failures, ok: failures.length === 0 };
}

export function normalizeMemberInstantiationQuestionSurfaces(values: readonly string[]) {
  const surfaceSet = new Set(values.flatMap((value) => (
    memberInstantiationQuestionSurfaces.includes(value as MemberInstantiationQuestionSurface)
      ? [value as MemberInstantiationQuestionSurface]
      : []
  )));
  return memberInstantiationQuestionSurfaces.filter((surface) => surfaceSet.has(surface));
}

export function describeMemberInstantiationQuestionSurfaces(
  surfaces: readonly MemberInstantiationQuestionSurface[],
) {
  return surfaces.join(" + ");
}

function memberInstantiationSurfaceContracts(args: {
  fieldPath: string;
  parentSurfaces: readonly MemberInstantiationQuestionSurface[];
  questionSurface: MemberInstantiationQuestionSurface;
}) {
  return memberInstantiationQuestionSurfaces.map((surface) => ({
    childWrites: surface === args.questionSurface,
    fieldPath: args.fieldPath,
    parentAvailable: args.parentSurfaces.includes(surface),
    surface,
  }));
}

function parentOwnsQuestionField(
  parent: MemberInstantiationQuestionParentContract,
  child: MemberInstantiationQuestionChildContract,
) {
  const childPaths = [normalizeContractPath(child.fieldPath), normalizeContractPath(child.sourceField)];
  const parentPaths = [...parent.dataMappingPaths, ...parent.runtimeFieldPaths].map(normalizeContractPath);
  const pathOwned = parentPaths.some((path) => childPaths.some((childPath) => pathEndsWith(path, childPath)));
  const subblockOwned = parent.runtimeSubblocks
    .map((subblock) => normalizeContractPath(subblock.tokenRoot))
    .some((path) => childPaths.some((childPath) => pathEndsWith(path, childPath))
      || childPaths.some((childPath) => pathStartsWith(childPath, pathLeaf(path))));
  return pathOwned && subblockOwned;
}

function normalizeContractPath(value: string) {
  return value.split(".").map((part) => part.toLowerCase().replace(/[^a-z0-9]/g, "")).filter(Boolean);
}

function pathEndsWith(path: readonly string[], suffix: readonly string[]) {
  return suffix.length > 0
    && suffix.length <= path.length
    && suffix.every((part, index) => path[path.length - suffix.length + index] === part);
}

function pathStartsWith(path: readonly string[], prefix: readonly string[]) {
  return prefix.length > 0
    && prefix.length <= path.length
    && prefix.every((part, index) => path[index] === part);
}

function pathLeaf(path: readonly string[]) {
  return path.length > 0 ? [path[path.length - 1] ?? ""] : [];
}

function memberInstantiationQuestionIdentity(args: {
  contractHash: string;
  fieldPath: string;
  groupId: string;
  instanceId: string;
  surface: MemberInstantiationQuestionSurface;
  widgetId: string;
}) {
  return [
    args.widgetId,
    args.instanceId,
    args.groupId,
    args.surface,
    args.contractHash,
    args.fieldPath,
  ].join("::");
}
