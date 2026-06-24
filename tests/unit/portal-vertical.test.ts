import { describe, expect, it } from "vitest";
import { resolvePortalVertical } from "@/lib/portal-vertical/resolver";
import { isTenantVerticalPreset, parsePortalVertical } from "@/lib/portal-vertical/types";

describe("portal vertical contracts", () => {
  it("accepts accelerator as a first-class tenant vertical preset", () => {
    expect(isTenantVerticalPreset("accelerator")).toBe(true);
    expect(parsePortalVertical("immigration")).toBe("immigration");
    expect(isTenantVerticalPreset("unknown")).toBe(false);
  });

  it("resolves portal vertical precedence from snapshot to template to tenant", () => {
    expect(resolvePortalVertical({
      portalSnapshot: { portalVertical: "accelerator" },
      templateMetadata: { vertical: "hospitality" },
      tenantMetadata: { metadata: { vertical: "hospitality" } },
    })).toEqual({
      vertical: "accelerator",
      source: "portalSnapshot",
    });

    expect(resolvePortalVertical({
      templateMetadata: { metadata: { vertical: "accelerator" } },
      tenantMetadata: { vertical: "hospitality" },
    })).toEqual({
      vertical: "accelerator",
      source: "templateMetadata",
    });

    expect(resolvePortalVertical({
      tenantMetadata: { metadata: { vertical: "hospitality" } },
    })).toEqual({
      vertical: "hospitality",
      source: "tenantMetadata",
    });
  });

  it("rejects unknown explicit portal verticals", () => {
    expect(() => resolvePortalVertical({
      portalSnapshot: { vertical: "bfn" },
    })).toThrow('Unknown portal vertical "bfn" at portalSnapshot.vertical');

    expect(() => parsePortalVertical("bfn", "template.vertical")).toThrow(
      "Unknown portal vertical at template.vertical",
    );
  });
});
