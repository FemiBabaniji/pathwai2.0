import { describe, expect, it } from "vitest";
import { computeRender } from "@/lib/render/service";
import type { EngagementRender } from "@/types/render";

const render: EngagementRender = {
  id: "render-1",
  engagementId: "eng-1",
  name: "Client Portal",
  intent: "client_portal",
  roomSelections: [
    { roomId: "scope", roomKey: "scope", included: true },
    { roomId: "outcomes", roomKey: "outcomes", included: true },
  ],
  renderConfig: {
    intent: "client_portal",
    showFeaturedOnly: true,
    masks: {
      clientName: "[Client Name]",
      participantNames: ["[Stakeholder]"],
      figures: "pattern",
      applyManualMasks: false,
    },
  },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe("computeRender", () => {
  it("filters to featured blocks and applies masks", () => {
    const computed = computeRender(
      render,
      [
        {
          id: "scope",
          key: "scope",
          label: "Scope",
          blocks: [
            {
              id: "b1",
              block_type: "decision",
              content: "ACME approved the $120,000 scope.",
              featured: true,
            },
            {
              id: "b2",
              block_type: "note",
              content: "Unfeatured detail",
              featured: false,
            },
          ],
        },
      ],
      {
        clientName: "ACME",
        participantNames: [],
      },
      false
    );

    expect(computed.rooms).toHaveLength(1);
    expect(computed.rooms[0].blocks).toHaveLength(1);
    expect(computed.rooms[0].blocks[0].content).toContain("[Client Name]");
    expect(computed.rooms[0].blocks[0].content).toContain("$XX,XXX");
  });

  it("attaches a deck model for pitch deck renders", () => {
    const computed = computeRender(
      {
        ...render,
        intent: "pitch_deck",
        renderConfig: {
          intent: "pitch_deck",
          showFeaturedOnly: true,
        },
      },
      [
        {
          id: "scope",
          key: "scope",
          label: "Scope",
          blocks: [
            {
              id: "b1",
              block_type: "decision",
              content: "Define the transformation scope. Align stakeholders. Stabilize decisions.",
              featured: true,
            },
          ],
        },
      ],
      undefined,
      true,
    );

    expect(computed.deck).toBeDefined();
    expect(computed.deck?.slides[0].kind).toBe("cover");
  });
});
