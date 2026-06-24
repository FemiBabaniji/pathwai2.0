import { describe, expect, it } from "vitest";
import {
  DEFAULT_WORKSPACE_PORTAL_BLUEPRINT,
  canProvisionCustomPortal,
  normalizeWorkspacePortalBlueprint,
} from "@/lib/workspace-portal";

describe("workspace portal blueprint", () => {
  it("normalizes invalid values to constrained defaults", () => {
    expect(normalizeWorkspacePortalBlueprint({
      template: "invalid",
      brandName: "  My Portal  ",
      accentColor: "red",
      headline: "",
      intro: "",
      sections: ["Overview", "", "Overview", 4],
    })).toEqual({
      ...DEFAULT_WORKSPACE_PORTAL_BLUEPRINT,
      brandName: "My Portal",
      sections: ["Overview"],
    });
  });

  it("only allows custom portal provisioning for active or trialing billing", () => {
    expect(canProvisionCustomPortal("active")).toBe(true);
    expect(canProvisionCustomPortal("trialing")).toBe(true);
    expect(canProvisionCustomPortal("inactive")).toBe(false);
    expect(canProvisionCustomPortal("past_due")).toBe(false);
    expect(canProvisionCustomPortal(null)).toBe(false);
  });
});
