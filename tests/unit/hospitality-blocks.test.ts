import { describe, expect, it } from "vitest";
import {
  HOSPITALITY_BLOCK_TYPES,
  parseHospitalityTemplateBlock,
  parseHospitalityTemplateBlockTree,
} from "@/lib/hospitality/blocks";
import { getHospitalityTemplate } from "@/lib/hospitality/templates";

type BlockTreeNode = {
  type: string;
  children?: BlockTreeNode[];
};

const CORPORATE_REQUIRED_BLOCK_TYPES = [
  "action_registry",
  "agreement_preview",
  "billing_status",
  "booking_embed",
  "divider",
  "documents",
  "extension_cta",
  "heading",
  "hero",
  "inventory_gallery",
  "issues_list",
  "metric_card_grid",
  "next_steps_tracker",
  "overview_card",
  "portal_footer",
  "portal_header",
  "pricing_summary",
  "pricing_table",
  "resources_list",
  "stakeholder_card",
  "tab_navigation",
  "team_roster",
  "text",
] as const;

function collectBlockTypes(blocks: BlockTreeNode[]) {
  const types = new Set<string>();

  const visit = (block: BlockTreeNode) => {
    types.add(block.type);
    block.children?.forEach((child) => visit(child));
  };

  blocks.forEach((block) => visit(block));
  return types;
}

describe("hospitality blocks", () => {
  it("seeds the corporate template with a complete v2 block document", () => {
    const template = getHospitalityTemplate("corporate");
    if (!template) {
      throw new Error("Corporate template not found");
    }

    expect(template.schemaVersion).toBe(2);
    expect(template.shell).toMatchObject({
      header: { type: "portal_header", locked: true },
      tabNavigation: { type: "tab_navigation", locked: true },
      footer: { type: "portal_footer", locked: true },
    });

    const stageEntries = Object.entries(template.blocksByStage ?? {});
    expect(stageEntries.map(([stageSlug]) => stageSlug)).toEqual(["intake", "scoping", "agreement", "account_hub"]);

    const coveredTypes = new Set<string>([
      template.shell?.header.type ?? "",
      template.shell?.tabNavigation?.type ?? "",
      template.shell?.footer.type ?? "",
    ].filter(Boolean));

    for (const [, blocks] of stageEntries) {
      const parsed = parseHospitalityTemplateBlockTree(blocks);
      collectBlockTypes(parsed).forEach((type) => coveredTypes.add(type));
    }

    expect(CORPORATE_REQUIRED_BLOCK_TYPES.every((type) => HOSPITALITY_BLOCK_TYPES.includes(type))).toBe(true);
    expect(Array.from(coveredTypes).sort()).toEqual([...CORPORATE_REQUIRED_BLOCK_TYPES].sort());
  });

  it("rejects malformed block props early", () => {
    expect(() => parseHospitalityTemplateBlock({
      id: "bad-hero",
      type: "hero",
      props: {
        headline: "",
      },
    })).toThrow();

    expect(() => parseHospitalityTemplateBlock({
      id: "unknown",
      type: "not_a_real_block",
      props: {},
    })).toThrow("Unknown hospitality block type");
  });
});
