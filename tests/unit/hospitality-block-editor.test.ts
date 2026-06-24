import { describe, expect, it } from "vitest";
import {
  duplicateHospitalityStageBlock,
  insertHospitalityStageBlock,
  moveHospitalityStageBlock,
  patchHospitalityTemplateBlockProps,
  removeHospitalityStageBlock,
  replaceHospitalityStageBlockType,
  updateHospitalityStageBlock,
} from "@/lib/hospitality/block-editor";
import { EDITABLE_HOSPITALITY_BLOCK_TYPES, parseHospitalityTemplateBlock } from "@/lib/hospitality/blocks";
import type { HospitalityTemplateBlock } from "@/lib/hospitality/templates";

const SAMPLE_BLOCKS: HospitalityTemplateBlock[] = [
  {
    id: "hero-1",
    type: "hero",
    props: {
      headline: "Welcome",
    },
    children: [
      {
        id: "text-1",
        type: "text",
        props: {
          text: "Hello {{customer.name}}",
        },
      },
    ],
  },
  {
    id: "resources-1",
    type: "resources_list",
    props: {
      title: "Resources",
    },
  },
  {
    id: "footer-1",
    type: "divider",
    props: {},
  },
];

describe("hospitality block editor helpers", () => {
  it("reorders top-level stage blocks without mutating the input array", () => {
    const movedUp = moveHospitalityStageBlock(SAMPLE_BLOCKS, 1, "up");
    expect(movedUp.map((block) => block.id)).toEqual(["resources-1", "hero-1", "footer-1"]);
    expect(SAMPLE_BLOCKS.map((block) => block.id)).toEqual(["hero-1", "resources-1", "footer-1"]);

    const movedDown = moveHospitalityStageBlock(SAMPLE_BLOCKS, 1, "down");
    expect(movedDown.map((block) => block.id)).toEqual(["hero-1", "footer-1", "resources-1"]);
  });

  it("duplicates a block tree with fresh ids", () => {
    let nextId = 0;
    const duplicated = duplicateHospitalityStageBlock(
      SAMPLE_BLOCKS,
      0,
      (block) => `copy-${block.type}-${++nextId}`,
    );

    expect(duplicated).toHaveLength(4);
    expect(duplicated[1]).toMatchObject({
      type: "hero",
      props: {
        headline: "Welcome",
      },
    });
    expect(duplicated[1]?.id).toBe("copy-hero-1");
    expect(duplicated[1]?.children?.[0]?.id).toBe("copy-text-2");
    expect(duplicated[1]?.children?.[0]?.props).toEqual({
      text: "Hello {{customer.name}}",
    });
    expect(duplicated[0]?.id).toBe("hero-1");
    expect(duplicated[0]?.children?.[0]?.id).toBe("text-1");
  });

  it("removes only the selected block", () => {
    const trimmed = removeHospitalityStageBlock(SAMPLE_BLOCKS, 1);
    expect(trimmed.map((block) => block.id)).toEqual(["hero-1", "footer-1"]);
  });

  it("creates valid inserted and replaced blocks from the registry defaults", () => {
    expect(EDITABLE_HOSPITALITY_BLOCK_TYPES).toContain("hero");
    expect(EDITABLE_HOSPITALITY_BLOCK_TYPES).not.toContain("portal_header");

    const inserted = insertHospitalityStageBlock(SAMPLE_BLOCKS, "documents", 1);
    expect(inserted).toHaveLength(4);
    expect(inserted[1]?.type).toBe("documents");
    expect(() => parseHospitalityTemplateBlock(inserted[1]!)).not.toThrow();

    const replaced = replaceHospitalityStageBlockType(SAMPLE_BLOCKS, 0, "resources_list");
    expect(replaced[0]?.id).toBe("hero-1");
    expect(replaced[0]?.type).toBe("resources_list");
    expect(() => parseHospitalityTemplateBlock(replaced[0]!)).not.toThrow();
  });

  it("updates a block in place without rewriting untouched items", () => {
    const updated = updateHospitalityStageBlock(SAMPLE_BLOCKS, 0, (block) => ({
      ...block,
      props: {
        ...block.props,
        headline: "Updated",
      },
    }));

    expect(updated[0]?.props).toMatchObject({ headline: "Updated" });
    expect(updated[1]).toBe(SAMPLE_BLOCKS[1]);
  });

  it("patches block props without committing invalid schema changes", () => {
    const validBlock = insertHospitalityStageBlock([], "hero")[0]!;
    const withDescription = patchHospitalityTemplateBlockProps(validBlock, {
      subhead: "Secondary copy",
    });
    expect(withDescription.props).toMatchObject({ subhead: "Secondary copy" });

    const invalid = patchHospitalityTemplateBlockProps(validBlock, {
      headline: "",
    });
    expect(invalid).toBe(validBlock);
  });
});
