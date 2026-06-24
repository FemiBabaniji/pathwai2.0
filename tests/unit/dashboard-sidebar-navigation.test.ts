import { describe, expect, it } from "vitest";
import {
  buildPrimaryItems,
  buildSidebarModeCopy,
  isActivePath,
} from "@/components/dashboard/sidebar/navigation";

describe("dashboard sidebar navigation", () => {
  it("builds accelerator routes with tenant-aware base paths", () => {
    const items = buildPrimaryItems("/bfn-uoft", "accelerator");

    expect(items.map((item) => [item.label, item.href])).toEqual([
      ["Dashboard", "/bfn-uoft/dashboard"],
      ["Fleet", "/bfn-uoft/dashboard/fleet"],
      ["Directory", "/bfn-uoft/directory"],
      ["Requests", "/bfn-uoft/dashboard/requests"],
      ["Results", "/bfn-uoft/dashboard/results"],
      ["Campaigns", "/bfn-uoft/dashboard/campaigns"],
      ["Questionnaires", "/bfn-uoft/dashboard/questionnaires"],
      ["Ask", "/bfn-uoft/dashboard/ask"],
      ["Rollout", "/bfn-uoft/dashboard/rollout"],
      ["Templates", "/templates"],
      ["Intake", "/dashboard/intake"],
      ["Workspace", "/workspace"],
    ]);
  });

  it("preserves the tenant dashboard active state on the shared accelerator route", () => {
    expect(isActivePath("/dashboard/accelerator", "/bfn-uoft/dashboard")).toBe(true);
    expect(isActivePath("/dashboard/accelerator/fleet", "/bfn-uoft/dashboard")).toBe(false);
  });

  it("switches to accelerator copy for accelerator nav mode", () => {
    expect(buildSidebarModeCopy("accelerator")).toEqual({
      description: "Founder operator surface",
      label: "Accelerator",
    });
  });
});
