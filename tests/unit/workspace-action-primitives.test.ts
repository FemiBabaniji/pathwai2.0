import { describe, expect, it, vi } from "vitest";
import type { AcceleratorQuestionnaireBlock } from "@/lib/accelerator/questionnaire-templates";
import {
  listQuestionnaireBlockActions,
  runQuestionnaireBlockAction,
} from "@/lib/accelerator/questionnaire-templates";

const questionBlock = {
  id: "question-1",
  kind: "question",
  field: {
    id: "question-1",
    label: "What changed?",
    helpText: null,
    type: "text",
    required: true,
    options: [],
    saveTarget: {
      kind: "custom_questionnaire_field",
      fieldKey: "what_changed",
    },
    validation: null,
  },
} satisfies AcceleratorQuestionnaireBlock;

const uploadBlock = {
  id: "upload-1",
  kind: "upload",
  label: "Upload deck",
  helpText: null,
  required: false,
  acceptedFileTypes: ["pdf"],
  maxFiles: 1,
} satisfies AcceleratorQuestionnaireBlock;

describe("workspace action primitives", () => {
  it("resolves block actions from backend definitions", () => {
    expect(listQuestionnaireBlockActions({ block: questionBlock, sectionBlockCount: 2 }).map((action) => action.id))
      .toEqual(["duplicate", "configure"]);
    expect(listQuestionnaireBlockActions({ block: uploadBlock, sectionBlockCount: 2 }).map((action) => action.id))
      .toEqual(["duplicate", "delete"]);
  });

  it("runs block action handlers through one adapter", () => {
    const duplicateBlock = vi.fn();
    const configureQuestion = vi.fn();
    const deleteBlock = vi.fn();

    runQuestionnaireBlockAction("duplicate", { block: uploadBlock, sectionBlockCount: 2 }, {
      configureQuestion,
      deleteBlock,
      duplicateBlock,
    });
    runQuestionnaireBlockAction("configure", { block: questionBlock, sectionBlockCount: 2 }, {
      configureQuestion,
      deleteBlock,
      duplicateBlock,
    });
    runQuestionnaireBlockAction("delete", { block: uploadBlock, sectionBlockCount: 2 }, {
      configureQuestion,
      deleteBlock,
      duplicateBlock,
    });

    expect(duplicateBlock).toHaveBeenCalledWith(uploadBlock);
    expect(configureQuestion).toHaveBeenCalledWith(questionBlock.field);
    expect(deleteBlock).toHaveBeenCalledWith(uploadBlock);
  });
});
