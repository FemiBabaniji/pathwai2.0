import type { FounderQuestionnaireQuestionType, FounderQuestionnaireValidation } from "@/lib/accelerator/portfolio/schema";
import type {
  AcceleratorFormFieldTemplate,
  AcceleratorQuestionnaireQuestionBlock,
  AcceleratorQuestionnaireQuestionSaveTarget,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireSection,
  AcceleratorQuestionnaireUploadBlock,
} from "./questionnaire-templates-shared";
import { slugify } from "./questionnaire-templates-normalize-shared";

export function createField(args: {
  id: string;
  label: string;
  helpText?: string | null;
  type?: FounderQuestionnaireQuestionType;
  required?: boolean;
  options?: readonly string[];
  validation?: FounderQuestionnaireValidation | null;
}): AcceleratorFormFieldTemplate {
  return {
    id: args.id,
    label: args.label,
    helpText: args.helpText ?? null,
    type: args.type ?? "text",
    required: args.required ?? false,
    options: (args.options ?? []).map((label, index) => ({
      id: `${slugify(label) || "option"}-${index + 1}`,
      label,
    })),
    validation: args.validation ?? null,
  };
}

export function createQuestion(args: {
  id: string;
  label: string;
  helpText?: string | null;
  type?: FounderQuestionnaireQuestionType;
  required?: boolean;
  options?: readonly string[];
  saveTarget: AcceleratorQuestionnaireQuestionSaveTarget;
  validation?: FounderQuestionnaireValidation | null;
}): AcceleratorQuestionnaireQuestionBlock {
  const field = createField(args);
  return {
    id: args.id,
    kind: "question",
    field: {
      ...field,
      saveTarget: args.saveTarget,
    },
  };
}

export function createUploadBlock(args: {
  id: string;
  label: string;
  helpText?: string | null;
  required?: boolean;
  acceptedFileTypes?: readonly string[];
  maxFiles?: number;
}): AcceleratorQuestionnaireUploadBlock {
  return {
    id: args.id,
    kind: "upload",
    label: args.label,
    helpText: args.helpText ?? null,
    required: args.required ?? false,
    acceptedFileTypes: [...(args.acceptedFileTypes ?? ["pdf", "png", "jpg", "jpeg", "webp"])],
    maxFiles: Math.max(1, args.maxFiles ?? 1),
  };
}

export function createRequestBlock(args: {
  id: string;
  title: string;
  description?: string | null;
  required?: boolean;
  fields: readonly AcceleratorFormFieldTemplate[];
}): AcceleratorQuestionnaireRequestBlock {
  return {
    id: args.id,
    kind: "request",
    title: args.title,
    description: args.description ?? null,
    requestPurpose: "founder_help_request",
    required: args.required ?? false,
    fields: args.fields,
  };
}

export function createSection(args: {
  id: string;
  title: string;
  description?: string | null;
  blocks: AcceleratorQuestionnaireSection["blocks"];
}): AcceleratorQuestionnaireSection {
  return {
    id: args.id,
    title: args.title,
    description: args.description ?? null,
    blocks: args.blocks,
  };
}
