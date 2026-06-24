import { describe, expect, it } from "vitest";
import { mapTenantExternalPathToInternal } from "@/lib/tenant/resolve";

describe("mapTenantExternalPathToInternal", () => {
  it("rewrites generic tenant-host slugs to the tenant portal surface", () => {
    expect(mapTenantExternalPathToInternal("/acme-startup")).toBe("/t/portal/acme-startup");
  });

  it("routes immigration-workspace tenant-host slugs to the immigration portal surface", () => {
    expect(
      mapTenantExternalPathToInternal("/case-review", { runtimeFamily: "immigration" }),
    ).toBe("/i/portal/case-review");
  });

  it("leaves shared hospitality portal paths on the hospitality namespace", () => {
    expect(
      mapTenantExternalPathToInternal("/portal/client-room", { runtimeFamily: "hospitality" }),
    ).toBeNull();
  });

  it("preserves reserved tenant-native single-segment routes", () => {
    expect(mapTenantExternalPathToInternal("/directory")).toBeNull();
    expect(mapTenantExternalPathToInternal("/founder-intake")).toBeNull();
    expect(mapTenantExternalPathToInternal("/invite/test-token")).toBeNull();
    expect(mapTenantExternalPathToInternal("/browser-extension-test")).toBeNull();
  });

  it("preserves global PathWAI community routes on tenant hosts", () => {
    expect(mapTenantExternalPathToInternal("/community/create")).toBeNull();
  });

  it("preserves tenant-scoped accelerator routes when already namespaced by slug", () => {
    expect(
      mapTenantExternalPathToInternal("/bfn-uoft/directory", { tenantSlug: "bfn-uoft" }),
    ).toBeNull();
    expect(
      mapTenantExternalPathToInternal("/bfn-uoft/founder-intake", { tenantSlug: "bfn-uoft" }),
    ).toBeNull();
  });
});
