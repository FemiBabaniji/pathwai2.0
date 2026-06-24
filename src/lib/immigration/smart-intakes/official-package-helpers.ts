import type {
  JsonRecord,
  SmartIntakeBankInputType,
  SmartIntakeBankQuestionOption,
} from "./types";
import type {
  OfficialFormPackageRequirement,
  OfficialFormPackageXfaPath,
} from "./official-form-packages";

export const MARITAL_STATUS_OPTIONS: readonly SmartIntakeBankQuestionOption[] = [
  { id: "single", label: "Single" },
  { id: "married", label: "Married" },
  { id: "common_law", label: "Common-law" },
  { id: "separated", label: "Separated" },
  { id: "divorced", label: "Divorced" },
  { id: "widowed", label: "Widowed" },
  { id: "annulled", label: "Annulled" },
] as const;

export const LANGUAGE_OPTIONS: readonly SmartIntakeBankQuestionOption[] = [
  { id: "english", label: "English" },
  { id: "french", label: "French" },
] as const;

export const YES_NO_OPTIONS: readonly SmartIntakeBankQuestionOption[] = [
  { id: "yes", label: "Yes" },
  { id: "no", label: "No" },
] as const;

export const SPONSOR_STATUS_OPTIONS: readonly SmartIntakeBankQuestionOption[] = [
  { id: "citizen", label: "Citizen" },
  { id: "permanent_resident", label: "Permanent Resident" },
  { id: "registered_indian", label: "Registered Indian" },
] as const;

export function deriveXfaDatasetPathFromTemplate(xfaPathTemplate: string) {
  return `$record/${xfaPathTemplate.replace(/\./g, "/")}`;
}

export function buildBinding(args: {
  xfaPathTemplate: string;
  xfaDatasetPath?: string | null;
  valuePath?: string | null;
  transformKey?: string | null;
  repeatIndexStrategy?: string | null;
  validationRuleRef?: string | null;
  sourceIndex?: number | null;
}) {
  const binding: JsonRecord = {
    xfaPathTemplate: args.xfaPathTemplate,
    xfaDatasetPath: args.xfaDatasetPath ?? deriveXfaDatasetPathFromTemplate(args.xfaPathTemplate),
  };

  if (args.valuePath) {
    binding.valuePath = args.valuePath;
  }
  if (args.transformKey) {
    binding.transformKey = args.transformKey;
  }
  if (args.repeatIndexStrategy) {
    binding.repeatIndexStrategy = args.repeatIndexStrategy;
  }
  if (args.validationRuleRef) {
    binding.validationRuleRef = args.validationRuleRef;
  }
  if (typeof args.sourceIndex === "number" && Number.isInteger(args.sourceIndex)) {
    binding.sourceIndex = args.sourceIndex;
  }

  return binding;
}

export function buildBindingGroup(bindings: readonly JsonRecord[]) {
  return {
    bindings: [...bindings],
  } satisfies JsonRecord;
}

export function buildMappedRequirement(args: {
  packageKey: string;
  canonicalPath: string;
  prompt: string;
  helpText?: string | null;
  inputType: SmartIntakeBankInputType;
  validationJson?: JsonRecord;
  options?: readonly SmartIntakeBankQuestionOption[];
  sortOrder: number;
  formatterKey?: string | null;
  mappingJson: JsonRecord;
  metadata?: JsonRecord;
}): OfficialFormPackageRequirement {
  return {
    canonicalPath: args.canonicalPath,
    prompt: args.prompt,
    helpText: args.helpText ?? null,
    inputType: args.inputType,
    validationJson: args.validationJson ?? {},
    options: args.options,
    sortOrder: args.sortOrder,
    formatterKey: args.formatterKey ?? null,
    mappingJson: args.mappingJson,
    metadata: {
      source: "official_ircc_package",
      packageKey: args.packageKey,
      mappingStatus: "mapped",
      ...args.metadata,
    },
  };
}

export function buildPilotXfaPath(args: {
  xfaPathTemplate: string;
  fieldType: string;
  repeatMode?: string;
  isRequired?: boolean;
  xfaDatasetPath?: string | null;
  irccValidationJson?: JsonRecord;
  verificationStatus?: string;
}): OfficialFormPackageXfaPath {
  return {
    xfaPathTemplate: args.xfaPathTemplate,
    xfaDatasetPath: args.xfaDatasetPath ?? deriveXfaDatasetPathFromTemplate(args.xfaPathTemplate),
    fieldType: args.fieldType,
    repeatMode: args.repeatMode ?? "single",
    isRequired: args.isRequired ?? false,
    irccValidationJson: args.irccValidationJson ?? {},
    verificationStatus: args.verificationStatus ?? "pilot",
  };
}
