import { describe, expect, it } from "vitest";
import type {
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireSection,
} from "@/lib/accelerator/questionnaire-templates";
import {
  cloneAcceleratorQuestionnaireBlock,
  insertBlockInSections,
  removeBlockFromSections,
  removeRequestFieldFromBlock,
  setRequestFieldType,
  updateBlockInSections,
} from "@/lib/accelerator/questionnaire-templates";

const questionBlock: AcceleratorQuestionnaireBlock = {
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
};

const requestBlock: AcceleratorQuestionnaireRequestBlock = {
  id: "request-1",
  kind: "request",
  title: "Support request",
  description: null,
  requestPurpose: "founder_help_request",
  required: true,
  fields: [{
    id: "field-1",
    label: "Support detail",
    helpText: null,
    type: "text",
    required: true,
    options: [{ id: "option-1", label: "Existing" }],
    validation: { required: true },
  }],
};

function buildSections(): readonly AcceleratorQuestionnaireSection[] {
  return [{
    id: "section-1",
    title: "Pulse",
    description: null,
    blocks: [questionBlock, requestBlock],
  }];
}

function createIdFactory() {
  let index = 0;
  return (prefix: string) => `copy-${prefix}-${index += 1}`;
}

describe("questionnaire block primitives", () => {
  it("inserts blocks by Notion-style position primitives", () => {
    const uploadBlock: AcceleratorQuestionnaireBlock = {
      id: "upload-1",
      kind: "upload",
      label: "Upload deck",
      helpText: null,
      required: false,
      acceptedFileTypes: ["pdf"],
      maxFiles: 1,
    };

    const result = insertBlockInSections(buildSections(), {
      block: uploadBlock,
      sectionId: "section-1",
      position: { blockId: "question-1", type: "after_block" },
    });

    expect(result.ok).toBe(true);
    expect(result.value[0]?.blocks.map((block) => block.id)).toEqual([
      "question-1",
      "upload-1",
      "request-1",
    ]);
  });

  it("clones request blocks with fresh nested IDs for duplication", () => {
    const duplicate = cloneAcceleratorQuestionnaireBlock(requestBlock, {
      createId: createIdFactory(),
      preserveId: false,
    });

    expect(duplicate.kind).toBe("request");
    if (duplicate.kind !== "request") return;
    expect(duplicate.id).toBe("copy-request-1");
    expect(duplicate.fields[0]?.id).toBe("copy-request-field-2");
    expect(duplicate.fields[0]?.options[0]?.id).toBe("copy-option-3");
    expect(requestBlock.fields[0]?.id).toBe("field-1");
  });

  it("updates blocks and protects the last block in a section by default", () => {
    const updated = updateBlockInSections(buildSections(), "request-1", (block) => (
      block.kind === "request" ? { ...block, title: "Updated request" } : block
    ));
    const request = updated[0]?.blocks.find((block) => block.id === "request-1");
    expect(request?.kind === "request" ? request.title : null).toBe("Updated request");

    const singleBlockSection = [{ ...buildSections()[0]!, blocks: [questionBlock] }];
    const blocked = removeBlockFromSections(singleBlockSection, { blockId: "question-1" });
    expect(blocked.ok).toBe(false);
    expect(blocked.value[0]?.blocks).toHaveLength(1);
  });

  it("seeds and removes request fields through field primitives", () => {
    const blockWithEmptyOptions = {
      ...requestBlock,
      fields: [{ ...requestBlock.fields[0]!, options: [] }],
    } satisfies AcceleratorQuestionnaireRequestBlock;
    const selectBlock = setRequestFieldType(blockWithEmptyOptions, {
      createId: createIdFactory(),
      fieldId: "field-1",
      type: "single_select",
    });

    expect(selectBlock.fields[0]?.options.map((option) => option.label)).toEqual(["Option 1", "Option 2"]);

    const blocked = removeRequestFieldFromBlock(selectBlock, "field-1");
    expect(blocked.ok).toBe(false);
    if (blocked.ok) throw new Error("Expected request field removal to be blocked");
    expect(blocked.reason).toBe("request_block_requires_one_field");
  });
});
