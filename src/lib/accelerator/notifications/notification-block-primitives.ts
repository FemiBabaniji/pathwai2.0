import type {
  AcceleratorFormFieldTemplate,
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireSection,
} from "@/lib/accelerator/questionnaire-templates-shared";
import { cloneAcceleratorQuestionnaireBlock } from "@/lib/accelerator/questionnaire-block-primitives";
import { buildDefaultAcceleratorRequestConfig } from "@/lib/accelerator/request-config-helpers";

export type AcceleratorNotificationBlockType = "question" | "image" | "request";

export type AcceleratorNotificationBlockPrimitive = {
  description: string;
  label: string;
  notificationDescription: string;
  notificationTitle: string;
  previewBlock: AcceleratorQuestionnaireBlock;
  slug: string;
  type: AcceleratorNotificationBlockType;
};

export type AcceleratorNotificationBlockDraft = {
  block: AcceleratorQuestionnaireBlock;
  type: AcceleratorNotificationBlockType;
};

const DOCUMENT_REQUEST_ACCEPTED_FILE_TYPES = [
  "pdf",
  "doc",
  "docx",
  "ppt",
  "pptx",
  "xls",
  "xlsx",
  "csv",
] as const;

const NOTIFICATION_BLOCK_PRIMITIVES: readonly AcceleratorNotificationBlockPrimitive[] = [
  {
    type: "question",
    label: "Question",
    description: "Send a single structured question founders can answer in the portal.",
    notificationTitle: "Question request",
    notificationDescription: "Share a short written update in response to this question.",
    previewBlock: buildQuestionBlock(),
    slug: "results-single-block-question",
  },
  {
    type: "image",
    label: "Document",
    description: "Ask founders to upload a document or file through the portal.",
    notificationTitle: "Document request",
    notificationDescription: "Upload the requested file through the portal.",
    previewBlock: buildImageBlock(),
    slug: "results-single-block-image",
  },
  {
    type: "request",
    label: "Request",
    description: "Send a single embedded help-request block founders can fill out in the portal.",
    notificationTitle: "Request",
    notificationDescription: "Share the support request details the team needs to review.",
    previewBlock: buildRequestBlock(),
    slug: "results-single-block-request",
  },
] as const;

export function listAcceleratorNotificationBlockPrimitives() {
  return [...NOTIFICATION_BLOCK_PRIMITIVES];
}

export function readAcceleratorNotificationBlockPrimitive(type: AcceleratorNotificationBlockType) {
  return NOTIFICATION_BLOCK_PRIMITIVES.find((primitive) => primitive.type === type)
    ?? NOTIFICATION_BLOCK_PRIMITIVES[0];
}

export function createAcceleratorNotificationBlockDraft(type: AcceleratorNotificationBlockType): AcceleratorNotificationBlockDraft {
  return {
    block: cloneNotificationBlock(readAcceleratorNotificationBlockPrimitive(type).previewBlock),
    type,
  };
}

export function buildAcceleratorNotificationBlockPayload(args: {
  draft: AcceleratorNotificationBlockDraft;
  sourceReference?: string | null;
  targetPortalIds: readonly string[];
}) {
  const config = buildDefaultAcceleratorRequestConfig("one_time");

  return {
    title: readAcceleratorNotificationBlockDraftTitle(args.draft),
    description: readAcceleratorNotificationBlockDraftDescription(args.draft),
    requestType: config.requestType,
    launchMode: config.launchMode,
    audience: config.targetMode,
    targetPortalIds: [...new Set(args.targetPortalIds)],
    schedule: config.schedule,
    reminders: config.reminders,
    automationFlags: config.automationFlags,
    sections: [buildNotificationBlockSection(args.draft)],
    ui: {
      sourceReference: args.sourceReference ?? `notification_block:${args.draft.type}`,
      blockType: args.draft.type,
    },
  };
}

export function readAcceleratorNotificationBlockDraftTitle(draft: AcceleratorNotificationBlockDraft) {
  if (draft.block.kind === "question") return draft.block.field.label;
  if (draft.block.kind === "upload") return draft.block.label;
  return draft.block.title;
}

export function readAcceleratorNotificationBlockDraftDescription(draft: AcceleratorNotificationBlockDraft) {
  const primitive = readAcceleratorNotificationBlockPrimitive(draft.type);
  if (draft.block.kind === "question") {
    return draft.block.field.helpText?.trim() || primitive.notificationDescription;
  }
  if (draft.block.kind === "upload") {
    return draft.block.helpText?.trim() || primitive.notificationDescription;
  }
  return draft.block.description?.trim() || primitive.notificationDescription;
}

function buildNotificationBlockSection(draft: AcceleratorNotificationBlockDraft): AcceleratorQuestionnaireSection {
  const primitive = readAcceleratorNotificationBlockPrimitive(draft.type);
  return {
    id: "section_main",
    title: primitive.label,
    description: null,
    blocks: [cloneNotificationBlock(draft.block)],
  };
}

function buildQuestionBlock(): AcceleratorQuestionnaireBlock {
  return {
    id: "question_block",
    kind: "question",
    metadata: {
      questionType: "question",
      answerType: "text",
    },
    field: {
      id: "results_single_question",
      label: "Question",
      helpText: null,
      type: "text",
      required: true,
      options: [],
      saveTarget: {
        kind: "custom_questionnaire_field",
        fieldKey: "results_single_question",
      },
      validation: {
        required: true,
      },
    },
  };
}

function buildImageBlock(): AcceleratorQuestionnaireBlock {
  return {
    id: "image_block",
    kind: "upload",
    label: "Document upload",
    helpText: "Ask the founder to upload a document in the portal. Saved files feed the documents workspace.",
    required: true,
    acceptedFileTypes: [...DOCUMENT_REQUEST_ACCEPTED_FILE_TYPES],
    maxFiles: 1,
    metadata: {
      questionType: "image",
    },
  };
}

function buildRequestBlock(): AcceleratorQuestionnaireBlock {
  return {
    id: "request_block",
    kind: "request",
    title: "Request",
    description: "Collect the details needed before the team reviews this request.",
    requestPurpose: "founder_help_request",
    required: true,
    metadata: {
      questionType: "request",
    },
    fields: [buildRequestField({
      id: "support_detail",
      label: "Request detail",
      helpText: null,
      minLength: 1,
      type: "text",
    })],
  };
}

function buildRequestField(args: {
  helpText: string | null;
  id: string;
  label: string;
  minLength: number;
  type: "text" | "textarea";
}) {
  return {
    id: args.id,
    label: args.label,
    helpText: args.helpText,
    type: args.type,
    required: true,
    options: [],
    validation: {
      required: true,
      minLength: args.minLength,
    },
  } satisfies AcceleratorFormFieldTemplate;
}

function cloneNotificationBlock(block: AcceleratorQuestionnaireBlock): AcceleratorQuestionnaireBlock {
  return cloneAcceleratorQuestionnaireBlock(block);
}
