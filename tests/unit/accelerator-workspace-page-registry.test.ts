import { describe, expect, it } from "vitest";
import {
  findAcceleratorWorkspacePageByRouteSegment,
  listAcceleratorWorkspacePages,
} from "@/components/dashboard/accelerator/sidebar/accelerator-workspace-page-registry";

describe("accelerator workspace page registry", () => {
  it("keeps route chrome and action metadata in one reusable registry", () => {
    expect(findAcceleratorWorkspacePageByRouteSegment("solutions")).toMatchObject({
      key: "solutions",
      toolingArea: "tooling",
      actionFamily: "configure",
      chrome: {
        lockViewport: false,
        mobileTitle: "Solutions",
        wrapWithShell: false,
      },
    });
    expect(findAcceleratorWorkspacePageByRouteSegment("campaigns")).toMatchObject({
      key: "campaigns",
      toolingArea: "campaigns",
      actionFamily: "compose",
      chrome: {
        lockViewport: true,
        mobileTitle: "Campaigns",
        wrapWithShell: true,
      },
    });
  });

  it("includes non-sidebar workspace surfaces without forcing them into nav rendering", () => {
    expect(findAcceleratorWorkspacePageByRouteSegment("fleet")).toMatchObject({
      key: "fleet",
      label: "Fleet",
    });
    expect(listAcceleratorWorkspacePages("secondary").map((page) => page.key)).toEqual(["settings"]);
  });

  it("filters registry lookups against enabled workspace pages", () => {
    expect(listAcceleratorWorkspacePages("primary", ["directory", "results", "ask"]).map((page) => page.key)).toEqual([
      "directory",
      "results",
      "ask",
    ]);
    expect(findAcceleratorWorkspacePageByRouteSegment("campaigns", ["directory", "results"])).toBeNull();
  });
});
