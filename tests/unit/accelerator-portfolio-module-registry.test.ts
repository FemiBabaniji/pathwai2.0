import { describe, expect, it } from "vitest";
import {
  isPortfolioHalfSpanMobileWidget,
  listPortfolioComposerWidgetIds,
  listPortfolioMobileWidgetIds,
  readDefaultPortfolioComposerLayout,
  resolvePortfolioMasonryShellLayout,
} from "@/lib/accelerator/portfolio/module-registry";

describe("accelerator portfolio module registry", () => {
  it("keeps the composer widget library aligned with the shared widget set", () => {
    expect(listPortfolioComposerWidgetIds("accelerator_portfolio_v1")).toEqual([
      "metric_strip",
      "founder_snapshot",
      "venture_summary",
      "program_goals",
      "open_to",
      "contact",
      "venture_website",
      "documents",
      "intro_video",
    ]);
  });

  it("derives reusable default columns from registry metadata", () => {
    expect(readDefaultPortfolioComposerLayout("accelerator_portfolio_v1")).toEqual({
      left: ["founder_snapshot", "program_goals"],
      right: ["metric_strip", "venture_summary", "open_to", "documents"],
    });
  });

  it("preserves the mobile priority order independently from desktop columns", () => {
    expect(listPortfolioMobileWidgetIds("bfn_founder_portfolio_v2", [
      "documents",
      "open_to",
      "founder_snapshot",
    ])).toEqual([
      "founder_snapshot",
      "open_to",
      "documents",
    ]);
    expect(isPortfolioHalfSpanMobileWidget("founder_snapshot")).toBe(true);
    expect(isPortfolioHalfSpanMobileWidget("documents")).toBe(false);
  });

  it("resolves the current shell as a masonry layout without changing widget ownership", () => {
    expect(resolvePortfolioMasonryShellLayout({
      leftColumnWidgetIds: ["founder_snapshot", "program_goals"],
      rightColumnWidgetIds: ["metric_strip", "venture_summary", "open_to", "documents"],
    })).toEqual({
      kind: "masonry",
      columns: {
        left: ["founder_snapshot", "program_goals"],
        right: ["metric_strip", "venture_summary", "documents"],
      },
      fullWidth: [
        {
          ownerColumn: "right",
          widgetId: "open_to",
        },
      ],
    });
  });
});
