import type {
  ImmigrationWorkspaceQuestion,
  ImmigrationWorkspaceStageKey,
} from "@/lib/immigration/workspace/types";
import { SMART_INTAKE_BANK_CATALOG_VERSION } from "./bank-service";
import type {
  JsonRecord,
  SmartIntakeCompiledQuestion,
  SmartIntakeCompiledQuestionnaire,
  SmartIntakeBankInputType,
  SmartIntakeFormTemplateVersion,
  SmartIntakeSupplementalQuestion,
} from "./types";

export const SMART_INTAKE_COMPILER_VERSION = "2026-05-07.v1";

function slugify(value: string, fallback: string) {
  const normalized = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
  return normalized || fallback;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as string[];
  }

  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function inferQuestionType(path: string): ImmigrationWorkspaceQuestion["type"] {
  if (path.endsWith(".dob") || path.endsWith("_date") || path.endsWith("_expiry")) {
    return "date";
  }
  if (path.includes(".list") || path.includes("_history") || path.includes("_summary") || path.includes("address")) {
    return "textarea";
  }
  if (path.endsWith("accompanying")) {
    return "single_select";
  }
  return "text";
}

function fallbackLabelFromPath(path: string) {
  const normalized = path
    .replaceAll(".", " ")
    .replaceAll("_", " ")
    .trim();
  const sentence = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  return `Provide ${sentence}.`;
}

function extractCanonicalPaths(version: SmartIntakeFormTemplateVersion) {
  if (version.bankRequirements?.length) {
    return [...new Set(version.bankRequirements.map((requirement) => requirement.canonicalIdentifier))];
  }

  const fieldMappingPaths = Object.keys(version.fieldMappingJson ?? {});
  const ruleRecord = readRecord(version.ruleJson) ?? {};
  const additionalPaths = readStringArray(ruleRecord.additionalCanonicalPaths);
  const conditionalPaths = readStringArray(ruleRecord.conditionalCanonicalPaths);
  return [...new Set([...fieldMappingPaths, ...additionalPaths, ...conditionalPaths])];
}

function mapBankInputTypeToWorkspaceQuestionType(inputType: SmartIntakeBankInputType): ImmigrationWorkspaceQuestion["type"] {
  switch (inputType) {
    case "date":
      return "date";
    case "boolean":
    case "select":
      return "single_select";
    case "file":
    case "longtext":
    case "multi_select":
    case "repeating":
    case "structured":
      return "textarea";
    case "number":
    case "text":
    default:
      return "text";
  }
}

function buildCatalogQuestion(args: {
  canonicalPath: string;
  neededByFormVersionIds: string[];
  sourceRequirement?: NonNullable<SmartIntakeFormTemplateVersion["bankRequirements"]>[number];
}): SmartIntakeCompiledQuestion {
  const questionType = args.sourceRequirement
    ? mapBankInputTypeToWorkspaceQuestionType(args.sourceRequirement.inputType)
    : inferQuestionType(args.canonicalPath);

  return {
    id: `smart_${slugify(args.canonicalPath, "question")}`,
    label: args.sourceRequirement?.prompt ?? fallbackLabelFromPath(args.canonicalPath),
    type: questionType,
    required: args.sourceRequirement
      ? args.sourceRequirement.validationJson.required !== false
      : true,
    helpText: args.sourceRequirement?.helpText ?? null,
    options: questionType === "single_select"
      ? [...(args.sourceRequirement?.options ?? [
        { id: "yes", label: "Yes" },
        { id: "no", label: "No" },
      ])]
      : [],
    canonicalPath: args.canonicalPath,
    source: args.sourceRequirement ? "catalog" : "fallback",
    neededByFormVersionIds: args.neededByFormVersionIds,
    neededByCount: args.neededByFormVersionIds.length,
    metadata: args.sourceRequirement
      ? {
          inputType: args.sourceRequirement.inputType,
          questionVersionId: args.sourceRequirement.questionVersionId,
          validation: args.sourceRequirement.validationJson,
        }
      : null,
  };
}

function sortQuestions(left: SmartIntakeCompiledQuestion, right: SmartIntakeCompiledQuestion) {
  const leftOrder = readNumber(readRecord(left.metadata)?.sortOrder) ?? Number.MAX_SAFE_INTEGER;
  const rightOrder = readNumber(readRecord(right.metadata)?.sortOrder) ?? Number.MAX_SAFE_INTEGER;

  if (leftOrder !== rightOrder) {
    return leftOrder - rightOrder;
  }

  return left.canonicalPath.localeCompare(right.canonicalPath);
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function compileSmartIntakeQuestionnaire(args: {
  title: string;
  description?: string | null;
  stageKey: ImmigrationWorkspaceStageKey;
  templateId?: string | null;
  templateSlug?: string | null;
  formVersions: readonly SmartIntakeFormTemplateVersion[];
  supplementalQuestions?: readonly SmartIntakeSupplementalQuestion[] | null;
}) : SmartIntakeCompiledQuestionnaire {
  const neededByPath = new Map<string, Set<string>>();
  const requirementByPath = new Map<string, NonNullable<SmartIntakeFormTemplateVersion["bankRequirements"]>[number]>();
  const questionVersionIds = new Set<string>();

  args.formVersions.forEach((version) => {
    version.bankRequirements?.forEach((requirement) => {
      const set = neededByPath.get(requirement.canonicalIdentifier) ?? new Set<string>();
      set.add(version.id);
      neededByPath.set(requirement.canonicalIdentifier, set);
      const existing = requirementByPath.get(requirement.canonicalIdentifier);
      if (!existing || requirement.sortOrder < existing.sortOrder) {
        requirementByPath.set(requirement.canonicalIdentifier, requirement);
      }
      questionVersionIds.add(requirement.questionVersionId);
    });

    if (version.bankRequirements?.length) {
      return;
    }

    extractCanonicalPaths(version).forEach((canonicalPath) => {
      const set = neededByPath.get(canonicalPath) ?? new Set<string>();
      set.add(version.id);
      neededByPath.set(canonicalPath, set);
    });
  });

  const baseQuestions = [...neededByPath.entries()]
    .map(([canonicalPath, versionIds]) => buildCatalogQuestion({
      canonicalPath,
      neededByFormVersionIds: [...versionIds],
      sourceRequirement: requirementByPath.get(canonicalPath),
    }))
    .map((question) => ({
      ...question,
      metadata: {
        ...(readRecord(question.metadata)),
        sortOrder: requirementByPath.get(question.canonicalPath)?.sortOrder ?? null,
      },
    }))
    .sort(sortQuestions);

  const supplementalQuestions: SmartIntakeCompiledQuestion[] = (args.supplementalQuestions ?? []).map((question, index) => ({
    ...question,
    id: question.id || `smart_supplemental_${index + 1}`,
    helpText: question.helpText ?? null,
    options: [...(question.options ?? [])],
    canonicalPath: readString(question.canonicalPath) ?? `supplemental.${index + 1}`,
    source: "supplemental",
    neededByFormVersionIds: [],
    neededByCount: 0,
    metadata: readRecord(question.metadata) ?? null,
  }));

  const questions = [...baseQuestions, ...supplementalQuestions];

  return {
    id: `smart_intake_${slugify(args.title, "intake")}`,
    title: args.title,
    description: args.description ?? null,
    questions,
    metadata: {
      smartIntake: {
        compilerVersion: SMART_INTAKE_COMPILER_VERSION,
        fieldCatalogVersion: SMART_INTAKE_BANK_CATALOG_VERSION,
        questionVersionIds: [...questionVersionIds],
        templateId: args.templateId ?? null,
        templateSlug: args.templateSlug ?? null,
        stageKey: args.stageKey,
        formTemplateVersionIds: args.formVersions.map((version) => version.id),
        canonicalPaths: baseQuestions.map((question) => question.canonicalPath),
        supplementalQuestionCount: supplementalQuestions.length,
        compiledAt: new Date().toISOString(),
      },
    },
  };
}
