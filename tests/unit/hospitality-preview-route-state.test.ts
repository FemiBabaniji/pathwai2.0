import { describe, expect, it } from "vitest";
import {
  buildPortalPreviewHref,
  resolvePreviewRouteState,
  resolvePreviewSurfaceMode,
} from "@/lib/hospitality/preview/route-state";

describe("hospitality preview route state", () => {
  it("defaults to client mode and intake tab", () => {
    expect(resolvePreviewRouteState(undefined)).toEqual({
      previewState: "draft",
      mode: "client",
      fullscreen: false,
      controlsTab: "intake",
      section: undefined,
      stage: null,
    });
  });

  it("maps legacy controls query params into controls mode", () => {
    expect(resolvePreviewSurfaceMode({ controls: "1" })).toBe("controls");
    expect(resolvePreviewRouteState({
      controls: "1",
      view: "live",
      tab: "packet",
      stage: "delivery",
    })).toEqual({
      previewState: "live",
      mode: "controls",
      fullscreen: false,
      controlsTab: "packet",
      section: undefined,
      stage: "delivery",
    });
  });

  it("builds canonical operator-mode hrefs without reintroducing controls flags", () => {
    expect(buildPortalPreviewHref({
      engagementId: "eng-1",
      currentStageId: "recommendation",
      previewState: "live",
      mode: "operator",
      fullscreen: true,
      stage: "decision",
    })).toBe("/dashboard/portal-preview/eng-1?view=live&mode=operator&fullscreen=1&stage=decision");
  });

  it("omits client mode from the canonical default href", () => {
    expect(buildPortalPreviewHref({
      engagementId: "eng-1",
      currentStageId: "recommendation",
      previewState: "draft",
      mode: "client",
      stage: "recommendation",
    })).toBe("/dashboard/portal-preview/eng-1");
  });
});
