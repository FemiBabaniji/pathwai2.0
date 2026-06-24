import { describe, expect, it } from "vitest";
import type {
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireSection,
} from "@/lib/accelerator/questionnaire-templates";
import {
  buildQuestionnaireBlockSequence,
  insertBlockInQuestionnaireSequence,
  isQuestionnaireQuestionBlock,
  isQuestionnaireRequestBlock,
  listQuestionnaireBlockContracts,
  readQuestionnaireBlockId,
  readQuestionnaireBlockLabel,
  removeBlockFromQuestionnaireSequence,
} from "@/lib/accelerator/questionnaire-templates";

const questionBlock = {
  id: "question-1",
  kind: "question",
  field: {
    id: "question-1",
    label: "What changed?",
    helpText: "Share traction.",
    type: "text",
    required: false,
    options: [],
    saveTarget: {
      kind: "custom_questionnaire_field",
      fieldKey: "what_changed",
    },
    validation: null,
  },
} satisfies AcceleratorQuestionnaireBlock;

const requestBlock = {
  id: "request-1",
  kind: "request",
  title: "Support request",
  description: "Tell us what you need.",
  requestPurpose: "founder_help_request",
  required: true,
  fields: [{
    id: "field-1",
    label: "Request detail",
    helpText: null,
    type: "textarea",
    required: true,
    options: [],
    validation: null,
  }],
} satisfies AcceleratorQuestionnaireRequestBlock;

const uploadBlock = {
  id: "upload-1",
  kind: "upload",
  label: "Upload deck",
  helpText: null,
  required: false,
  acceptedFileTypes: ["pdf"],
  maxFiles: 1,
} satisfies AcceleratorQuestionnaireBlock;

function buildSections(): readonly AcceleratorQuestionnaireSection[] {
  return [
    {
      id: "section-1",
      title: "First",
      description: null,
      blocks: [questionBlock, uploadBlock],
    },
    {
      id: "section-2",
      title: "Second",
      description: null,
      blocks: [requestBlock],
    },
  ];
}

describe("questionnaire block contracts and sequence", () => {
  it("exposes block contracts with is guards and common readers", () => {
    const contracts = listQuestionnaireBlockContracts();
    expect(contracts.map((contract) => contract.kind)).toEqual(["question", "upload", "request"]);
    expect(isQuestionnaireQuestionBlock(questionBlock)).toBe(true);
    expect(isQuestionnaireRequestBlock(requestBlock)).toBe(true);
    expect(readQuestionnaireBlockId(questionBlock)).toBe("question-1");
    expect(readQuestionnaireBlockLabel(requestBlock)).toBe("Support request");

    const requestContract = contracts.find((contract) => contract.kind === "request");
    expect(requestContract?.readFields(requestBlock).map((field) => field.id)).toEqual(["field-1"]);
    expect(requestContract?.setRequired(requestBlock, false)).toMatchObject({ required: false });
  });

  it("treats sectioned questionnaires as a sequence of blocks", () => {
    const sequence = buildQuestionnaireBlockSequence(buildSections());
    expect(sequence.map((item) => [item.id, item.previousBlockId, item.nextBlockId])).toEqual([
      ["question-1", null, "upload-1"],
      ["upload-1", "question-1", "request-1"],
      ["request-1", "upload-1", null],
    ]);
    expect(sequence[2]?.sectionId).toBe("section-2");
    expect(sequence[2]?.sequenceIndex).toBe(2);
  });

  it("inserts and removes blocks through sequence primitives", () => {
    const inserted = insertBlockInQuestionnaireSequence(buildSections(), {
      afterBlockId: "upload-1",
      block: {
        ...questionBlock,
        id: "question-2",
        field: { ...questionBlock.field, id: "question-2", label: "Next question" },
      },
    });
    expect(inserted.ok).toBe(true);
    expect(buildQuestionnaireBlockSequence(inserted.value).map((item) => item.id)).toEqual([
      "question-1",
      "upload-1",
      "question-2",
      "request-1",
    ]);

    const removed = removeBlockFromQuestionnaireSequence(inserted.value, { blockId: "question-2" });
    expect(removed.ok).toBe(true);
    expect(buildQuestionnaireBlockSequence(removed.value).map((item) => item.id)).toEqual([
      "question-1",
      "upload-1",
      "request-1",
    ]);
  });
});
