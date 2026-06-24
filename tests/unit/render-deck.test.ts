import { describe, expect, it } from "vitest";
import { buildPitchDeck } from "@/lib/render/deck";
import { renderPitchDeckHtml } from "@/lib/render/deck-html";
import type { ComputedRender, EngagementRender } from "@/types/render";

const render: EngagementRender = {
  id: "render-1",
  engagementId: "eng-1",
  name: "Board Pitch",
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
          content: "Clarify the operating model. Align accountabilities. Stabilize weekly decision flow.",
          featured: true,
          masksApplied: [],
        },
        {
          id: "b2",
          blockType: "note",
          content: "Current governance creates avoidable escalations across finance and operations.",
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
          id: "b3",
          blockType: "outcome",
          content: "Reduce cycle time by 30%. Create one operating cadence. Improve executive visibility.",
          featured: true,
          masksApplied: [],
        },
      ],
    },
  ],
  metadata: {
    totalBlocks: 3,
    featuredBlocks: 3,
    maskedFields: 0,
  },
};

describe("pitch deck rendering", () => {
  it("builds a consultant-style deck from computed render output", () => {
    const deck = buildPitchDeck(computed);

    expect(deck.slides[0].kind).toBe("cover");
    expect(deck.slides.some((slide) => slide.kind === "agenda")).toBe(true);
    expect(deck.slides.some((slide) => slide.sourceRoomKey === "scope")).toBe(true);
    expect(deck.quality.estimatedReadingMinutes).toBeGreaterThan(0);
  });

  it("renders HTML preview from the deck model", () => {
    const deck = buildPitchDeck(computed);
    const html = renderPitchDeckHtml(deck);

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("Board Pitch");
    expect(html).toContain("Agenda");
    expect(html).toContain("slide-grid");
  });
});
