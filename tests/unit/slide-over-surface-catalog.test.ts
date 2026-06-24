import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PanelContent } from "@/components/dashboard/panels/SlideOverPanel";

describe("slide-over surface catalog", () => {
  it("renders the live surface catalog instead of the old template/library registry split", () => {
    const html = renderToStaticMarkup(
      createElement(PanelContent, {
        panelMode: "registry",
        setPanelMode: vi.fn(),
        setDrawerOpen: vi.fn(),
        addWidget: vi.fn(),
        selectedWidget: null,
        selectedStage: null,
        patchWidget: vi.fn(),
        patchStage: vi.fn(),
        contributionRoomOptions: [],
        serializeLines: vi.fn(() => ""),
        parseLines: vi.fn(() => []),
        serializeFields: vi.fn(() => ""),
        parseFields: vi.fn(() => []),
        serializeStageActions: vi.fn(() => ""),
        parseStageActions: vi.fn(() => []),
        stageOptions: [{ id: "recommendation", label: "Proposal" }],
        prototypeEditor: true,
        surfaceCatalogContext: {
          stage: "recommendation",
          stageLabel: "Proposal",
          useCaseDefinition: null,
        },
      }),
    );

    expect(html).toContain("Surface catalog");
    expect(html).toContain("Client surfaces");
    expect(html).toContain("Operator surfaces");
    expect(html).toContain("Shared surfaces");
    expect(html).not.toContain("Mock preview only");
    expect(html).not.toContain("Templates and examples used during the review");
    expect(html).not.toContain("Room builder");
  });
});
