import { describe, expect, it } from "vitest";
import {
  buildTenantPortalDirectoryPath,
  buildTenantPortalPath,
} from "@/lib/accelerator/portal-routes";

describe("accelerator portal routes", () => {
  it("builds the founder directory route with token, invite, and from context", () => {
    expect(buildTenantPortalDirectoryPath({
      slug: "naomi-clarke",
      token: "share-123",
      invite: "invite-456",
      from: "naomi-clarke",
    })).toBe("/t/portal/naomi-clarke/directory?token=share-123&invite=invite-456&from=naomi-clarke");
  });

  it("preserves optional search filters on founder directory links", () => {
    expect(buildTenantPortalDirectoryPath({
      slug: "naomi-clarke",
      from: "naomi-clarke",
      query: "climate founders",
      scope: "pilot",
      searchMode: "keyword",
    })).toBe("/t/portal/naomi-clarke/directory?from=naomi-clarke&q=climate+founders&scope=pilot&mode=keyword");
  });

  it("allows portal-to-portal links to carry read-only back-navigation context", () => {
    expect(buildTenantPortalPath({
      slug: "atlas-health",
      searchParams: {
        from: "naomi-clarke",
      },
    })).toBe("/t/portal/atlas-health?from=naomi-clarke");
  });
});
