import { describe, expect, it } from "vitest";
import {
  buildFounderIntakePortalPath,
  resolveFounderIntakeCanonicalUrl,
  resolveFounderIntakeSuccessHref,
} from "@/lib/accelerator/intake/navigation";

describe("founder intake navigation helpers", () => {
  it("builds a local portal fallback path from slug and token", () => {
    expect(buildFounderIntakePortalPath({
      portalSlug: "northline-carbon-labs",
      portalToken: "share-123",
    })).toBe("/t/portal/northline-carbon-labs?token=share-123");
  });

  it("keeps same-origin intake success URLs on the current host", () => {
    expect(resolveFounderIntakeSuccessHref({
      portalUrl: "http://bfn-uoft.lvh.me:3000/northline-carbon-labs?token=share-123",
      portalSlug: "northline-carbon-labs",
      portalToken: "share-123",
      currentOrigin: "http://bfn-uoft.lvh.me:3000",
    })).toBe("/northline-carbon-labs?token=share-123");
  });

  it("falls back to the local portal route when the API returns a cross-host URL", () => {
    expect(resolveFounderIntakeSuccessHref({
      portalUrl: "http://bfn-uoft.lvh.me:3000/northline-carbon-labs?token=share-123",
      portalSlug: "northline-carbon-labs",
      portalToken: "share-123",
      currentOrigin: "http://lvh.me:3000",
    })).toBe("/t/portal/northline-carbon-labs?token=share-123");
  });

  it("redirects default-host tenants from compatibility paths onto the tenant host", () => {
    expect(resolveFounderIntakeCanonicalUrl({
      publicRouteStyle: "default_host",
      tenantHostname: "bfn-uoft.coarray.com",
      currentHost: "lvh.me:3000",
      pathname: "/founder-intake",
    })).toBe("http://bfn-uoft.lvh.me:3000/founder-intake");
  });

  it("does not redirect when the request is already on the canonical tenant host", () => {
    expect(resolveFounderIntakeCanonicalUrl({
      publicRouteStyle: "default_host",
      tenantHostname: "bfn-uoft.coarray.com",
      currentHost: "bfn-uoft.lvh.me:3000",
      pathname: "/founder-intake",
    })).toBeNull();
  });

  it("does not redirect tenant-slug style products", () => {
    expect(resolveFounderIntakeCanonicalUrl({
      publicRouteStyle: "tenant_slug",
      tenantHostname: "atlas.coarray.com",
      currentHost: "lvh.me:3000",
      pathname: "/founder-intake",
    })).toBeNull();
  });
});
