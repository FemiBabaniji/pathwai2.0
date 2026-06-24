import { describe, expect, it } from "vitest";
import { exportPitchDeckPptx } from "@/lib/render/pptx";
import type { ComputedRender, EngagementRender } from "@/types/render";

const render: EngagementRender = {
  id: "render-1",
  engagementId: "eng-1",
  name: "Operating Model Pitch",
  intent: "pitch_deck",
  roomSelections: [
    { roomId: "scope", roomKey: "scope", included: true },
    { roomId: "outcomes", roomKey: "outcomes", included: true },
  ],
  renderConfig: {
    intent: "pitch_deck",
    showFeaturedOnly: true,
  },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const computed: ComputedRender = {
  render,
  rooms: [
    {
      roomId: "scope",
      roomKey: "scope",
      label: "Scope",
      blocks: [
        {
          id: "b1",
          blockType: "decision",
          content: "Clarify the operating model. Reassign decision rights. Reduce escalation noise.",
          featured: true,
          masksApplied: [],
        },
      ],
    },
    {
      roomId: "outcomes",
      roomKey: "outcomes",
      label: "Outcomes",
      blocks: [
        {
          id: "b2",
          blockType: "outcome",
          content: "Create one cadence. Improve visibility. Accelerate cross-functional delivery.",
          featured: true,
          masksApplied: [],
        },
      ],
    },
  ],
  metadata: {
    totalBlocks: 2,
    featuredBlocks: 2,
    maskedFields: 0,
  },
};

describe("pitch deck pptx export", () => {
  it("creates a non-empty pptx buffer", async () => {
    const { buffer, deck } = await exportPitchDeckPptx(computed);

    expect(deck.slides.length).toBeGreaterThan(0);
    expect(buffer.byteLength).toBeGreaterThan(1000);
    expect(buffer.subarray(0, 2).toString()).toBe("PK");
  });
});
