import { describe, expect, it } from "vitest";
import {
  buildHospitalityEditorPreviewPortalState,
  collectHospitalityTemplateTokens,
  countHospitalityTemplateBlocks,
  summarizeHospitalityTemplateBlock,
} from "@/lib/hospitality/editor-preview";
import { getHospitalityTemplate } from "@/lib/hospitality/templates";

describe("hospitality editor preview helpers", () => {
  it("overlays the current draft block document onto preview portal state", () => {
    const template = getHospitalityTemplate("corporate");
    if (!template?.blocksByStage || !template.shell) {
      throw new Error("Corporate template v2 document not found");
    }

    const nextState = buildHospitalityEditorPreviewPortalState({
      templateSlug: template.slug,
      templateName: template.name,
      draft: {
        stages: template.stages,
        intakeFields: template.intakeFields,
        documents: template.documents,
        enrichmentSources: template.enrichmentSources,
        portfolioPreview: template.portfolioPreview,
        listenerConfig: template.listenerConfig,
        automationConfig: template.automationConfig,
        schemaVersion: 2,
        shell: template.shell,
        blocksByStage: {
          ...template.blocksByStage,
          intake: [
            {
              ...template.blocksByStage.intake[0],
              props: {
                ...template.blocksByStage.intake[0].props,
                headline: "Custom editor headline",
              },
            },
          ],
        },
      },
      basePortalState: {
        hospitalityTemplate: {
          branding: { colors: { accent: "#000000" } },
          seedData: { company: "Meridian Labs" },
        },
        hospitalityDataPack: {
          corporate: {
            shortlist: {
              heroTitle: "Seeded hero",
            },
          },
        },
      },
    }) as {
      hospitalityTemplate?: Record<string, unknown>;
      hospitalityDataPack?: Record<string, unknown>;
    };

    expect(nextState.hospitalityDataPack).toMatchObject({
      templateSlug: "corporate",
      corporate: {
        shortlist: {
          heroTitle: "Seeded hero",
        },
      },
    });
    expect(nextState.hospitalityTemplate).toMatchObject({
      slug: "corporate",
      name: template.name,
      schemaVersion: 2,
      branding: { colors: { accent: "#000000" } },
      seedData: { company: "Meridian Labs" },
      shell: {
        header: { type: "portal_header", locked: true },
        tabNavigation: { type: "tab_navigation", locked: true },
        footer: { type: "portal_footer", locked: true },
      },
    });

    const blocksByStage = nextState.hospitalityTemplate?.blocksByStage as Record<string, Array<{ props: Record<string, unknown> }>>;
    expect(blocksByStage.intake[0]?.props.headline).toBe("Custom editor headline");
  });

  it("forces the selected preview stage instead of inheriting the base portal stage", () => {
    const template = getHospitalityTemplate("owner");
    if (!template) {
      throw new Error("Owner template not found");
    }

    const nextState = buildHospitalityEditorPreviewPortalState({
      templateSlug: template.slug,
      templateName: template.name,
      draft: {
        stages: template.stages,
        intakeFields: template.intakeFields,
        documents: template.documents,
        enrichmentSources: template.enrichmentSources,
        portfolioPreview: template.portfolioPreview,
        listenerConfig: template.listenerConfig,
        automationConfig: template.automationConfig,
        ...(template.schemaVersion !== undefined ? { schemaVersion: template.schemaVersion } : {}),
        ...(template.shell ? { shell: template.shell } : {}),
        ...(template.blocksByStage ? { blocksByStage: template.blocksByStage } : {}),
      },
      basePortalState: {
        revenueRoom: {
          currentStage: "discovery",
        },
      },
      currentStage: "decision",
    }) as {
      revenueRoom?: Record<string, unknown>;
    };

    expect(nextState.revenueRoom).toMatchObject({
      currentStage: "decision",
    });
  });

  it("summarizes and indexes block trees for the editor outline", () => {
    const blocks = [
      {
        id: "hero-1",
        type: "hero",
        props: {
          headline: "{{datapack.corporate.shortlist.heroTitle}}",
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
    ];

    expect(countHospitalityTemplateBlocks(blocks)).toBe(2);
    expect(collectHospitalityTemplateTokens(blocks)).toEqual([
      "datapack.corporate.shortlist.heroTitle",
      "customer.name",
    ]);
    expect(summarizeHospitalityTemplateBlock(blocks[0])).toBe("{{datapack.corporate.shortlist.heroTitle}}");
    expect(summarizeHospitalityTemplateBlock(blocks[0].children?.[0] ?? blocks[0])).toBe("Hello {{customer.name}}");
  });
});
