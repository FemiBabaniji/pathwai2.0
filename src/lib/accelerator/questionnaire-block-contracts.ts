import type {
  AcceleratorFormFieldTemplate,
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireQuestionBlock,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireUploadBlock,
} from "./questionnaire-templates-shared";
import {
  cloneAcceleratorQuestionnaireBlock,
  type AcceleratorQuestionnaireIdFactory,
} from "./questionnaire-block-primitives";

export type AcceleratorQuestionnaireBlockKind = AcceleratorQuestionnaireBlock["kind"];

export type AcceleratorQuestionnaireBlockContract = {
  clone: (
    block: AcceleratorQuestionnaireBlock,
    options?: { createId?: AcceleratorQuestionnaireIdFactory; preserveId?: boolean },
  ) => AcceleratorQuestionnaireBlock;
  idPrefix: string;
  is: (value: unknown) => value is AcceleratorQuestionnaireBlock;
  kind: AcceleratorQuestionnaireBlockKind;
  label: string;
  readDescription: (block: AcceleratorQuestionnaireBlock) => string | null;
  readFields: (block: AcceleratorQuestionnaireBlock) => readonly AcceleratorFormFieldTemplate[];
  readId: (block: AcceleratorQuestionnaireBlock) => string;
  readLabel: (block: AcceleratorQuestionnaireBlock) => string;
  readRequired: (block: AcceleratorQuestionnaireBlock) => boolean;
  setRequired: (block: AcceleratorQuestionnaireBlock, required: boolean) => AcceleratorQuestionnaireBlock;
};

export function isQuestionnaireQuestionBlock(value: unknown): value is AcceleratorQuestionnaireQuestionBlock {
  return isBlockRecord(value) && value.kind === "question" && isRecord(value.field);
}

export function isQuestionnaireUploadBlock(value: unknown): value is AcceleratorQuestionnaireUploadBlock {
  return isBlockRecord(value) && value.kind === "upload";
}

export function isQuestionnaireRequestBlock(value: unknown): value is AcceleratorQuestionnaireRequestBlock {
  return isBlockRecord(value) && value.kind === "request" && Array.isArray(value.fields);
}

export function isQuestionnaireBlock(value: unknown): value is AcceleratorQuestionnaireBlock {
  return isQuestionnaireQuestionBlock(value)
    || isQuestionnaireUploadBlock(value)
    || isQuestionnaireRequestBlock(value);
}

const QUESTION_CONTRACT: AcceleratorQuestionnaireBlockContract = {
  kind: "question",
  label: "Question",
  idPrefix: "question",
  is: isQuestionnaireQuestionBlock,
  clone: cloneAcceleratorQuestionnaireBlock,
  readDescription: (block) => isQuestionnaireQuestionBlock(block) ? block.field.helpText ?? null : null,
  readFields: (block) => isQuestionnaireQuestionBlock(block) ? [block.field] : [],
  readId: (block) => isQuestionnaireQuestionBlock(block) ? block.field.id : block.id,
  readLabel: (block) => isQuestionnaireQuestionBlock(block) ? block.field.label : "",
  readRequired: (block) => isQuestionnaireQuestionBlock(block) ? block.field.required : false,
  setRequired: (block, required) => isQuestionnaireQuestionBlock(block)
    ? {
        ...block,
        field: {
          ...block.field,
          required,
          validation: block.field.validation ? { ...block.field.validation, required } : block.field.validation,
        },
      }
    : block,
};

const UPLOAD_CONTRACT: AcceleratorQuestionnaireBlockContract = {
  kind: "upload",
  label: "Document",
  idPrefix: "upload",
  is: isQuestionnaireUploadBlock,
  clone: cloneAcceleratorQuestionnaireBlock,
  readDescription: (block) => isQuestionnaireUploadBlock(block) ? block.helpText ?? null : null,
  readFields: () => [],
  readId: (block) => block.id,
  readLabel: (block) => isQuestionnaireUploadBlock(block) ? block.label : "",
  readRequired: (block) => isQuestionnaireUploadBlock(block) ? block.required : false,
  setRequired: (block, required) => isQuestionnaireUploadBlock(block) ? { ...block, required } : block,
};

const REQUEST_CONTRACT: AcceleratorQuestionnaireBlockContract = {
  kind: "request",
  label: "Request",
  idPrefix: "request",
  is: isQuestionnaireRequestBlock,
  clone: cloneAcceleratorQuestionnaireBlock,
  readDescription: (block) => isQuestionnaireRequestBlock(block) ? block.description ?? null : null,
  readFields: (block) => isQuestionnaireRequestBlock(block) ? block.fields : [],
  readId: (block) => block.id,
  readLabel: (block) => isQuestionnaireRequestBlock(block) ? block.title : "",
  readRequired: (block) => isQuestionnaireRequestBlock(block) ? block.required : false,
  setRequired: (block, required) => isQuestionnaireRequestBlock(block) ? { ...block, required } : block,
};

const BLOCK_CONTRACTS = [
  QUESTION_CONTRACT,
  UPLOAD_CONTRACT,
  REQUEST_CONTRACT,
] as const;

export function listQuestionnaireBlockContracts() {
  return [...BLOCK_CONTRACTS];
}

export function readQuestionnaireBlockContract(kind: AcceleratorQuestionnaireBlockKind) {
  return BLOCK_CONTRACTS.find((contract) => contract.kind === kind) ?? QUESTION_CONTRACT;
}

export function readQuestionnaireBlockContractForBlock(block: AcceleratorQuestionnaireBlock) {
  return readQuestionnaireBlockContract(block.kind);
}

export function readQuestionnaireBlockId(block: AcceleratorQuestionnaireBlock) {
  return readQuestionnaireBlockContractForBlock(block).readId(block);
}

export function readQuestionnaireBlockLabel(block: AcceleratorQuestionnaireBlock) {
  return readQuestionnaireBlockContractForBlock(block).readLabel(block);
}

function isBlockRecord(value: unknown): value is { id: string; kind: string; field?: unknown; fields?: unknown } {
  return isRecord(value) && typeof value.id === "string" && typeof value.kind === "string";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
