import { describe, expect, it } from "vitest";
import {
  adaptResolvedContextForFounderDocumentClassification,
  classifyFounderDocument,
  getFounderDocumentClassificationLabel,
  getFounderDocumentPortalBucket,
} from "@/lib/accelerator/founder-document-classification";

describe("founder document classification", () => {
  it("classifies investor decks into the deck bucket", () => {
    const classification = classifyFounderDocument({
      fileName: "sora-seed-deck.pdf",
      mimeType: "application/pdf",
      resolvedContext: {
        fileRef: "https://example.com/sora-seed-deck.pdf",
        kind: "pdf",
        contentType: "application/pdf",
        title: "Sora Health Seed Deck",
        extractedText: "Problem\nSolution\nTraction\nAsk",
      },
    });

    expect(classification).toBe("pitch_deck");
    expect(getFounderDocumentClassificationLabel(classification)).toBe("Pitch deck");
    expect(getFounderDocumentPortalBucket(classification)).toBe("deck");
  });

  it("classifies metric-heavy reports and keeps the AI excerpt focused on traction lines", () => {
    const classification = classifyFounderDocument({
      fileName: "may-traction-report.pdf",
      mimeType: "application/pdf",
      resolvedContext: {
        fileRef: "https://example.com/may-traction-report.pdf",
        kind: "pdf",
        contentType: "application/pdf",
        title: "May traction report",
        extractedText: [
          "Monthly growth report",
          "MRR grew to $18,000 across 24 clinics.",
          "User retention improved to 68% month over month.",
          "Founder reflection about team energy.",
        ].join("\n"),
      },
    });

    expect(classification).toBe("traction_report");

    const adapted = adaptResolvedContextForFounderDocumentClassification({
      classification,
      resolvedContext: {
        fileRef: "https://example.com/may-traction-report.pdf",
        kind: "pdf",
        contentType: "application/pdf",
        title: "May traction report",
        extractedText: [
          "Monthly growth report",
          "MRR grew to $18,000 across 24 clinics.",
          "User retention improved to 68% month over month.",
          "Founder reflection about team energy.",
        ].join("\n"),
      },
    });

    expect(adapted?.extractedText).toContain("MRR grew to $18,000");
    expect(adapted?.extractedText).toContain("User retention improved to 68%");
  });
});
