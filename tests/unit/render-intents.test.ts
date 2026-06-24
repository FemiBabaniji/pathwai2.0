import { describe, expect, it } from "vitest";
import { RENDER_INTENT_DEFAULTS } from "@/types/render";

describe("render intent defaults", () => {
  it("includes prospect mode as a first-class render intent", () => {
    expect(RENDER_INTENT_DEFAULTS.prospect_mode).toBeDefined();
    expect(RENDER_INTENT_DEFAULTS.prospect_mode.rooms).toEqual(
      expect.arrayContaining(["scope", "outcomes", "deliverables"])
    );
    expect(RENDER_INTENT_DEFAULTS.prospect_mode.showFeaturedOnly).toBe(true);
  });

  it("keeps core delivery surfaces configured", () => {
    expect(RENDER_INTENT_DEFAULTS.client_portal).toBeDefined();
    expect(RENDER_INTENT_DEFAULTS.pitch_deck).toBeDefined();
    expect(RENDER_INTENT_DEFAULTS.board_summary).toBeDefined();
    expect(RENDER_INTENT_DEFAULTS.handover_doc).toBeDefined();
  });
});
