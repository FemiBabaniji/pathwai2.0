import type {
  AcceleratorWorkspaceQuestionCopy,
  AcceleratorWorkspaceQuestionEditorModel,
  AcceleratorWorkspaceWidgetLibraryOption,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type {
  MemberInstantiationQuestionBlockContract,
  MemberInstantiationQuestionGroupContract,
  MemberInstantiationQuestionParentContract,
} from "@/lib/accelerator/portal-builder/member-instantiation-question-block-contracts";
import {
  buildMemberInstantiationQuestionGroupContracts,
  buildMemberInstantiationQuestionParentContract,
  describeMemberInstantiationQuestionSurfaces,
  flattenMemberInstantiationQuestionGroups,
  validateMemberInstantiationQuestionCascade,
} from "@/lib/accelerator/portal-builder/member-instantiation-question-block-contracts";
import type {
  AcceleratorSolutionAvailableWidget,
  AcceleratorSolutionDesignWorkspacePageData,
} from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import {
  contractFieldIdentity,
  contractQuestionCopyForField,
  contractQuestionTypeForField,
} from "./SolutionDesignQuestionnaireFieldAdapter";

export type BuilderState = NonNullable<AcceleratorSolutionDesignWorkspacePageData["builder"]>;

export type SolutionDesignQuestionModel = AcceleratorWorkspaceQuestionEditorModel & {
  copy: AcceleratorWorkspaceQuestionCopy;
  primitive: string;
  surfaces: string;
  typeExplicit: boolean;
  widgetId: string;
  widgetLabel: string;
};

export type SolutionDesignQuestionGroupModel = {
  block: BuilderState["blockRows"][number];
  contracts: readonly MemberInstantiationQuestionGroupContract[];
  countLabel: string;
  id: string;
  questions: readonly SolutionDesignQuestionModel[];
  sourceLabel: string;
  sourceTone: "airtable" | "form" | "manual" | "upload";
  status: string;
  statusTone: "ready" | "warn";
  subtitle: string;
  surfaces: string;
  title: string;
  tokenCount: number;
  widgetId: string;
};

export type SolutionDesignQuestionnaireModel = {
  contractReady: number;
  contractTotal: number;
  groups: readonly SolutionDesignQuestionGroupModel[];
  isBlank: boolean;
  questionCount: number;
  sourceCount: number;
  widgetLibraryOptions: readonly AcceleratorWorkspaceWidgetLibraryOption[];
};

export function buildSolutionDesignQuestionnaireModel(
  builder: BuilderState,
  widgets: readonly AcceleratorSolutionAvailableWidget[],
): SolutionDesignQuestionnaireModel {
  const widgetsById = new Map(widgets.map((widget) => [widget.widgetId, widget]));
  const groups = builder.blockRows.map((block) => buildQuestionGroup(block, widgetsById.get(block.widgetId) ?? null));
  return {
    contractReady: builder.blockSummary.fullyBound,
    contractTotal: builder.blockSummary.total,
    groups,
    isBlank: builder.sourceRows.length === 0 && builder.blockRows.length === 0,
    questionCount: groups.reduce((sum, group) => sum + group.questions.length, 0),
    sourceCount: builder.sourceRows.length,
    widgetLibraryOptions: builder.availableBlockRows.map((block) => ({
      category: block.appCategoryLabel,
      id: block.id,
      instantiationQuestionGroups: block.instantiationQuestionGroups,
      label: block.label,
      primitive: block.primitive,
      surfaceConfigurations: block.surfaceConfigurations,
      surfaces: block.allowedSurfaces,
    })),
  };
}

export function filterQuestionGroups(
  groups: readonly SolutionDesignQuestionGroupModel[],
  query: string,
): readonly SolutionDesignQuestionGroupModel[] {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return groups;

  return groups
    .map((group) => {
      const groupMatches = textMatches(normalizedQuery, group.title, group.subtitle, group.sourceLabel, group.block.contractPrimitive);
      const questions = group.questions.filter((question) => questionMatches(question, normalizedQuery));
      return groupMatches ? group : { ...group, questions };
    })
    .filter((group) => group.questions.length > 0 || textMatches(normalizedQuery, group.title, group.subtitle));
}

export function findQuestionByKey(
  groups: readonly SolutionDesignQuestionGroupModel[],
  key: string | null,
): SolutionDesignQuestionModel | null {
  if (!key) return null;
  for (const group of groups) {
    const question = group.questions.find((item) => item.key === key);
    if (question) return question;
  }
  return null;
}

function buildQuestionGroup(
  block: BuilderState["blockRows"][number],
  widget: AcceleratorSolutionAvailableWidget | null,
): SolutionDesignQuestionGroupModel {
  const contractGroups = widget?.dataMappingContract.instantiationQuestionGroups ?? block.instantiationQuestionGroups;
  const parentContract = buildParentContract({ block, sourceLabel: sourceKindLabel(block.sourceBindingKind) });
  const contracts = buildMemberInstantiationQuestionGroupContracts({
    groups: contractGroups,
    parent: parentContract,
  });
  const questions = flattenMemberInstantiationQuestionGroups(contracts)
    .map((contract, index) => buildQuestion({ block, contract, index, parentContract }));
  const surfaces = describeMemberInstantiationQuestionSurfaces(parentContract.surfaces);
  const tokenCount = questions.length;
  const status = groupStatus(questions, contracts);

  return {
    block,
    contracts,
    countLabel: `${tokenCount} questions`,
    id: block.id,
    questions,
    sourceLabel: sourceKindLabel(block.sourceBindingKind),
    sourceTone: sourceBadgeClass(block.sourceBindingKind),
    status,
    statusTone: status === "Ready" ? "ready" : "warn",
    subtitle: questionGroupSubtitle(block.label, contractGroups),
    surfaces,
    title: `${block.label} questions`,
    tokenCount,
    widgetId: block.widgetId,
  };
}

function buildQuestion({
  block,
  contract,
  index,
  parentContract,
}: {
  block: BuilderState["blockRows"][number];
  contract: MemberInstantiationQuestionBlockContract;
  index: number;
  parentContract: MemberInstantiationQuestionParentContract;
}): SolutionDesignQuestionModel {
  const field = contract.child;
  const type = contractQuestionTypeForField(field);
  const key = contractFieldIdentity({ contract });
  return {
    contract,
    copy: contractQuestionCopyForField(field),
    fieldPath: field.fieldPath,
    index,
    key,
    label: field.label,
    primitive: block.contractPrimitive,
    required: field.required,
    surfaces: describeMemberInstantiationQuestionSurfaces(parentContract.surfaces),
    typeExplicit: type.explicit,
    typeId: type.typeId,
    widgetId: block.widgetId,
    widgetLabel: block.label,
    wiringRows: [
      { code: true, label: "Maps to", value: field.fieldPath },
      { code: true, label: "Source field", value: field.sourceField },
      { label: "Intake group", value: field.groupTitle },
      { label: "Widget", value: block.label },
      { code: true, label: "Widget contract", value: block.widgetId },
      { code: true, label: "Runtime", value: block.contractPrimitive },
      { code: true, label: "Surfaces", value: describeMemberInstantiationQuestionSurfaces(parentContract.surfaces) },
      { code: true, label: "Question surface", value: field.surface },
      { code: true, label: "Question identity", value: contract.child.identity },
    ],
  };
}

function questionMatches(question: SolutionDesignQuestionModel, query: string) {
  return textMatches(query, question.label, question.fieldPath, question.widgetLabel, question.primitive, question.copy.prompt);
}

function textMatches(query: string, ...values: readonly string[]) {
  return values.some((value) => value.toLowerCase().includes(query));
}

function sourceKindLabel(kind: string) {
  if (kind.includes("upload")) return "Upload";
  if (kind.includes("airtable")) return "Airtable";
  if (kind.includes("manual")) return "Manual";
  if (kind.includes("form")) return "Portal form";
  return kind.replace(/_/g, " ");
}

function sourceBadgeClass(kind: string): "airtable" | "form" | "manual" | "upload" {
  if (kind.includes("upload")) return "upload";
  if (kind.includes("airtable")) return "airtable";
  if (kind.includes("manual")) return "manual";
  return "form";
}

type WidgetContractGroups = NonNullable<AcceleratorSolutionAvailableWidget["dataMappingContract"]["instantiationQuestionGroups"]>;

function groupStatus(
  questions: readonly SolutionDesignQuestionModel[],
  contracts: readonly MemberInstantiationQuestionGroupContract[],
) {
  if (questions.length === 0) return "Needs intake";
  if (questions.some((question) => !question.typeExplicit)) return "Needs type metadata";
  if (contracts.length === 0 || !validateMemberInstantiationQuestionCascade(contracts).ok) {
    return "Needs surface contract";
  }
  return "Ready";
}

function questionGroupSubtitle(label: string, groups: WidgetContractGroups) {
  const titles = [...new Set(groups.map((group) => group.title))];
  return titles.length ? titles.join(" · ") : `No member intake contract has been defined for ${label}.`;
}

function buildParentContract({
  block,
  sourceLabel,
}: {
  block: BuilderState["blockRows"][number];
  sourceLabel: string;
}): MemberInstantiationQuestionParentContract {
  return buildMemberInstantiationQuestionParentContract({
    blockId: block.blockId,
    instanceId: block.id,
    label: block.label,
    dataMappingPaths: block.dataMappingPaths,
    runtimeFieldPaths: block.runtimeFieldPaths,
    projectionPrimitiveId: block.contractPrimitive,
    renderSurfaces: block.contractLanguage.render_surfaces,
    runtimeContractHash: block.contractLanguage.language_hash,
    runtimeKind: block.runtimeKind,
    runtimeSubblockIds: block.contractLanguage.subblocks.map((subblock) => subblock.id),
    runtimeSubblocks: block.contractLanguage.subblocks.map((subblock) => ({
      id: subblock.id,
      tokenRoot: subblock.token_root,
    })),
    sourceLabel,
    sourceBindingKind: block.sourceBindingKind,
    widgetId: block.widgetId,
  });
}
