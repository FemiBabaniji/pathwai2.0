import type {
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireUploadBlock,
} from "./questionnaire-templates-shared";
import {
  resolveWorkspaceActions,
  type AcceleratorWorkspaceActionDefinition,
} from "./workspace-action-primitives";

export type AcceleratorQuestionnaireBlockActionId = "configure" | "delete" | "duplicate";

export type AcceleratorQuestionnaireBlockActionContext = {
  block: AcceleratorQuestionnaireBlock;
  sectionBlockCount: number;
};

export type AcceleratorQuestionnaireBlockActionHandlers = {
  configureQuestion: (question: AcceleratorQuestionnaireQuestion) => void;
  deleteBlock: (block: AcceleratorQuestionnaireUploadBlock | AcceleratorQuestionnaireRequestBlock) => void;
  duplicateBlock: (block: AcceleratorQuestionnaireBlock) => void;
};

export const ACCELERATOR_QUESTIONNAIRE_BLOCK_ACTIONS = [
  {
    id: "duplicate",
    label: "Duplicate",
    description: "Clone this block and insert it after the current block.",
  },
  {
    id: "configure",
    label: "More",
    description: "Open question-specific actions.",
    isAvailable: ({ block }) => block.kind === "question",
  },
  {
    id: "delete",
    label: "Remove",
    description: "Remove this block from the section.",
    isAvailable: ({ block }) => block.kind !== "question",
    tone: "danger",
  },
] satisfies readonly AcceleratorWorkspaceActionDefinition<
  AcceleratorQuestionnaireBlockActionId,
  AcceleratorQuestionnaireBlockActionContext
>[];

export function listQuestionnaireBlockActions(context: AcceleratorQuestionnaireBlockActionContext) {
  return resolveWorkspaceActions(ACCELERATOR_QUESTIONNAIRE_BLOCK_ACTIONS, context);
}

export function runQuestionnaireBlockAction(
  actionId: AcceleratorQuestionnaireBlockActionId,
  context: AcceleratorQuestionnaireBlockActionContext,
  handlers: AcceleratorQuestionnaireBlockActionHandlers,
) {
  if (actionId === "duplicate") {
    handlers.duplicateBlock(context.block);
    return;
  }

  if (actionId === "configure" && context.block.kind === "question") {
    handlers.configureQuestion(context.block.field);
    return;
  }

  if (actionId === "delete" && context.block.kind !== "question") {
    handlers.deleteBlock(context.block);
  }
}
