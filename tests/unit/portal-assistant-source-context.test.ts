import { describe, expect, it } from "vitest";
import { buildPortalAssistantChunkSourceContext } from "@/lib/portal-ai/core/source-context";

describe("portal assistant source context", () => {
  it("includes chunk provenance and trust metadata in the assistant context block", () => {
    const context = buildPortalAssistantChunkSourceContext({
      matches: [{
        label: "Investor deck",
        fileRef: "https://example.com/deck.pdf",
        sourceKind: "pdf",
        documentClassification: "pitch_deck",
        contentOrigin: "upload",
        uploadedAt: "2026-04-12T09:15:00.000Z",
        actorType: "user",
        content: "We help clinics reduce patient no-shows by 38%.",
      }],
    });

    expect(context.summaryText).toContain("Source 1: Investor deck");
    expect(context.summaryText).toContain("Context: [classification=pitch_deck · source_kind=pdf · content_origin=upload · uploaded_at=2026-04-12 · actor_type=user]");
    expect(context.summaryText).toContain("We help clinics reduce patient no-shows by 38%.");
    expect(context.sourcesUsed).toEqual([{
      title: "Investor deck",
      kind: "pdf",
      href: "https://example.com/deck.pdf",
    }]);
  });

  it("normalizes external links to external_url in the provenance line", () => {
    const context = buildPortalAssistantChunkSourceContext({
      matches: [{
        label: "Press coverage",
        fileRef: "https://example.com/press",
        sourceKind: "html",
        documentClassification: "press",
        contentOrigin: "external",
        uploadedAt: null,
        actorType: "system",
        content: "The company announced two hospital partnerships.",
      }],
    });

    expect(context.summaryText).toContain("content_origin=external_url");
    expect(context.summaryText).toContain("uploaded_at=unknown");
  });
});
