import { describe, expect, it } from "vitest";
import { normalizePublishedPortalPackages } from "@/lib/hospitality/documents/public-packages";

describe("normalizePublishedPortalPackages", () => {
  it("renders real file-backed documents", () => {
    const packages = normalizePublishedPortalPackages([
      {
        id: "package-decision",
        label: "Decision package",
        stageLabel: "Decision",
        purpose: "Owner sign-off",
        documents: [
          {
            id: "file:management-agreement-v3",
            title: "Management Agreement",
            sourceKind: "file",
            formatLabel: "PDF",
            statusLabel: "client_visible",
            summary: "Final agreement for owner signature",
            updatedLabel: "Today",
            sourceLabel: "Document generation pipeline",
            previewUrl: "https://example.invalid/preview/mgmt.pdf",
            thumbnailUrl: null,
          },
        ],
      },
    ]);

    expect(packages).toHaveLength(1);
    expect(packages[0]?.id).toBe("package-decision");
    expect(packages[0]?.documents).toHaveLength(1);
    expect(packages[0]?.documents[0]?.id).toBe("file:management-agreement-v3");
    expect(packages[0]?.documents[0]?.statusLabel).toBe("client_visible");
  });

  it("filters out seeded documents", () => {
    const packages = normalizePublishedPortalPackages([
      {
        id: "package-decision",
        label: "Decision package",
        documents: [
          {
            id: "file:real-doc",
            title: "Real document",
            sourceKind: "file",
            statusLabel: "client_visible",
          },
          {
            id: "file:seeded-fallback",
            title: "Stage seeded from template",
            sourceKind: "file",
            statusLabel: "seeded",
          },
        ],
      },
    ]);

    expect(packages).toHaveLength(1);
    expect(packages[0]?.documents).toHaveLength(1);
    expect(packages[0]?.documents[0]?.id).toBe("file:real-doc");
  });

  it("filters out superseded documents", () => {
    const packages = normalizePublishedPortalPackages([
      {
        id: "package-recommendation",
        label: "Recommendation",
        documents: [
          {
            id: "file:current",
            title: "Current draft",
            sourceKind: "file",
            statusLabel: "draft_ready",
          },
          {
            id: "file:old",
            title: "Old draft",
            sourceKind: "file",
            statusLabel: "superseded",
          },
        ],
      },
    ]);

    expect(packages[0]?.documents).toHaveLength(1);
    expect(packages[0]?.documents[0]?.id).toBe("file:current");
  });

  it("drops inferred documents that lack file: prefix", () => {
    const packages = normalizePublishedPortalPackages([
      {
        id: "package-decision",
        label: "Decision",
        documents: [
          {
            id: "inferred:stage-default",
            title: "Inferred from template",
            sourceKind: "file",
            statusLabel: "client_visible",
          },
        ],
      },
    ]);

    expect(packages).toHaveLength(0);
  });

  it("drops documents whose sourceKind is not file", () => {
    const packages = normalizePublishedPortalPackages([
      {
        id: "package",
        label: "Package",
        documents: [
          {
            id: "file:real",
            title: "Real",
            sourceKind: "stage_template",
            statusLabel: "client_visible",
          },
        ],
      },
    ]);

    expect(packages).toHaveLength(0);
  });

  it("drops packages whose only documents are filtered out", () => {
    const packages = normalizePublishedPortalPackages([
      {
        id: "all-seeded",
        label: "All seeded",
        documents: [
          { id: "file:a", title: "A", sourceKind: "file", statusLabel: "seeded" },
          { id: "file:b", title: "B", sourceKind: "file", statusLabel: "superseded" },
        ],
      },
      {
        id: "real",
        label: "Real",
        documents: [
          { id: "file:c", title: "C", sourceKind: "file", statusLabel: "client_visible" },
        ],
      },
    ]);

    expect(packages).toHaveLength(1);
    expect(packages[0]?.id).toBe("real");
  });

  it("returns empty array for non-array input", () => {
    expect(normalizePublishedPortalPackages(null)).toEqual([]);
    expect(normalizePublishedPortalPackages(undefined)).toEqual([]);
    expect(normalizePublishedPortalPackages("not-an-array")).toEqual([]);
    expect(normalizePublishedPortalPackages({ id: "x" })).toEqual([]);
  });

  it("preserves ordering and metadata for valid packages", () => {
    const packages = normalizePublishedPortalPackages([
      {
        id: "p1",
        label: "First",
        stageLabel: "Discovery",
        purpose: "Initial",
        documents: [
          { id: "file:1", title: "One", sourceKind: "file", statusLabel: "draft_ready" },
        ],
      },
      {
        id: "p2",
        label: "Second",
        stageLabel: "Decision",
        purpose: "Sign",
        documents: [
          { id: "file:2", title: "Two", sourceKind: "file", statusLabel: "client_visible" },
        ],
      },
    ]);

    expect(packages.map((p) => p.id)).toEqual(["p1", "p2"]);
    expect(packages[0]?.stageLabel).toBe("Discovery");
    expect(packages[1]?.purpose).toBe("Sign");
  });
});
