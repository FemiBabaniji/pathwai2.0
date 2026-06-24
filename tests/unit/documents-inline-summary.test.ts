import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  DocumentsInlineSummaryCard,
  resolveInlineDocumentTypeLabel,
} from "@/components/accelerator/portfolio/widgets/documents/shared";

describe("documents inline summary", () => {
  it("derives compact type labels from content type and extension before falling back", () => {
    expect(resolveInlineDocumentTypeLabel({
      label: "Deck",
      description: null,
      href: "https://example.com/deck.pdf",
      kind: "deck",
      contentType: "application/pdf",
      contentOrigin: "external",
    })).toBe("PDF");

    expect(resolveInlineDocumentTypeLabel({
      label: "Memo",
      description: null,
      href: "https://example.com/memo.docx",
      kind: "document",
      contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      contentOrigin: "upload",
    })).toBe("DOCX");

    expect(resolveInlineDocumentTypeLabel({
      label: "Slides",
      description: null,
      href: "https://example.com/slides.pptx",
      kind: "document",
      contentType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      contentOrigin: "upload",
    })).toBe("PPTX");

    expect(resolveInlineDocumentTypeLabel({
      label: "Pilot results",
      description: null,
      href: "https://docs.google.com/spreadsheets/d/example/edit",
      kind: "link",
      contentType: null,
      contentOrigin: "external",
    })).toBe("Sheet");
  });

  it("renders at most three inline rows and keeps the empty CTA visible", () => {
    const populated = renderToStaticMarkup(
      createElement(DocumentsInlineSummaryCard, {
        items: [
          { label: "Deck", description: null, href: "https://example.com/deck.pdf", kind: "deck", contentType: "application/pdf", contentOrigin: "external" },
          { label: "One-pager", description: null, href: "https://example.com/one-pager.pdf", kind: "document", contentType: "application/pdf", contentOrigin: "external" },
          { label: "Pilot results", description: null, href: "https://docs.google.com/spreadsheets/d/example/edit", kind: "link", contentType: null, contentOrigin: "external" },
          { label: "Should hide", description: null, href: "https://example.com/hidden.docx", kind: "document", contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", contentOrigin: "upload" },
        ],
        actionLabel: "Open documents",
      }),
    );

    expect(populated).toContain("Deck");
    expect(populated).toContain("One-pager");
    expect(populated).toContain("Pilot results");
    expect(populated).not.toContain("Should hide");

    const empty = renderToStaticMarkup(
      createElement(DocumentsInlineSummaryCard, {
        items: [],
        actionLabel: "Open documents",
      }),
    );

    expect(empty).toContain("No documents shared yet.");
    expect(empty).toContain("Open documents");
  });
});
