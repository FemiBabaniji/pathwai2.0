import { describe, expect, it } from "vitest";
import {
  buildTemplateBackedDocumentOutput,
  inferLiveDealRoomDocumentOutputKind,
} from "@/lib/live-deal-room/api";

describe("live deal room template-backed document output", () => {
  it("renders template placeholders from the slot snapshot", () => {
    const output = buildTemplateBackedDocumentOutput({
      engagementName: "Greyshore Capital",
      outputKind: "proposal",
      instructions: "Keep the tone warm and direct.",
      inputSnapshot: {
        template: {
          template_key: "updated_proposal",
          display_name: "Updated proposal",
          prompt_template:
            "Proposal for {{client.company}}\nStay: [[stay.check_in_date]] to [[stay.check_out_date]]",
          slotSnapshot: {
            "client.company": {
              value_summary: "Greyshore Capital",
            },
            "stay.check_in_date": {
              value_summary: "May 12, 2026",
            },
            "stay.check_out_date": {
              value_summary: "August 10, 2026",
            },
          },
        },
      },
    });

    expect(output.title).toContain("Greyshore Capital");
    expect(output.body).toContain("Proposal for Greyshore Capital");
    expect(output.body).toContain("Stay: May 12, 2026 to August 10, 2026");
    expect(output.body).toContain("Keep the tone warm and direct.");
  });

  it("includes saved references in the fallback draft body", () => {
    const output = buildTemplateBackedDocumentOutput({
      engagementName: "Greyshore Capital",
      outputKind: "proposal",
      inputSnapshot: {
        template: {
          template_key: "owner_package",
          display_name: "Owner package",
          slotSnapshot: {
            "owner.name": {
              value_summary: "Sofia Ramirez",
            },
          },
        },
        references: [
          {
            id: "ref-1",
            evidenceItemId: "evidence-1",
            sourceType: "document",
            sourceId: "doc-1",
            title: "March operating statement",
            preview: "Net monthly revenue trended 14% above the prior quarter after furnishings were upgraded.",
            sourceData: {
              title: "March operating statement",
              body: "Net monthly revenue trended 14% above the prior quarter after furnishings were upgraded.",
            },
          },
        ],
      },
    });

    expect(output.body).toContain("Saved references");
    expect(output.body).toContain("March operating statement");
    expect(output.metadata).toMatchObject({
      referenceCount: 1,
    });
  });

  it("infers contract output kind for signable agreement templates", () => {
    expect(inferLiveDealRoomDocumentOutputKind({
      display_name: "MSA v3",
      signable: true,
      mode: "template_fill",
    })).toBe("contract");
  });
});
