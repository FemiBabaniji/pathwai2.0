import { describe, expect, it } from "vitest";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";

describe("accelerator workspace routes", () => {
  it("always builds tenant-scoped workspace paths", () => {
    expect(buildAcceleratorWorkspacePaths("BFN-UOFT")).toEqual({
      tenantBase: "/bfn-uoft",
      dashboard: "/bfn-uoft/dashboard",
      directory: "/bfn-uoft/directory",
      fleet: "/bfn-uoft/dashboard/fleet",
      results: "/bfn-uoft/dashboard/results",
      campaigns: "/bfn-uoft/dashboard/campaigns",
      requests: "/bfn-uoft/dashboard/requests",
      questionnaires: "/bfn-uoft/dashboard/questionnaires",
      smartIntakes: "/bfn-uoft/dashboard/smart-intakes",
      records: "/bfn-uoft/dashboard/records",
      ask: "/bfn-uoft/dashboard/ask",
      settings: "/bfn-uoft/dashboard/settings",
      rollout: "/bfn-uoft/dashboard/rollout",
    });
  });
});
