import { describe, expect, it } from "vitest";
import {
  hasGeneratedDirectoryAppArtifact,
  loadGeneratedDirectoryAppPageData,
} from "@/lib/accelerator/network-directory/generated-app-artifact";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const DIRECTORY_ARTIFACT_TABLE = "accelerator_directory_app_artifacts";

describe("generated directory app artifacts", () => {
  it("does not load another tenant's artifact when the current tenant slug collides with another tenant id", async () => {
    const db = createArtifactDb([{
      app_slug: "directory",
      artifact_id: "artifact_other_tenant",
      artifact_json: {
        generatedAt: "2026-05-21T00:00:00.000Z",
        profiles: [{
          company: "Wrong Tenant Co",
          managedObjectId: "wrong_tenant_member",
          name: "Wrong Tenant Member",
        }],
        routePath: "/other-tenant/directory",
      },
      generated_at: "2026-05-21T00:00:00.000Z",
      route_path: "/other-tenant/directory",
      status: "generated",
      tenant_id: "tenant-slug-collision",
      tenant_slug: "other-tenant",
    }]);

    const pageData = await loadGeneratedDirectoryAppPageData({
      db: db as never,
      params: {},
      productConfig: {} as never,
      tenant: {
        hostname: null,
        id: "tenant-real-id",
        name: "Slug Collision Tenant",
        slug: "tenant-slug-collision",
      },
    });

    expect(pageData).toBeNull();
    expect(findQuery(db.queries, DIRECTORY_ARTIFACT_TABLE, "select", (query) => (
      query.filters.some((filter) => (
        filter.op === "eq"
        && filter.column === "tenant_id"
        && filter.value === "tenant-real-id"
      ))
      && query.filters.some((filter) => (
        filter.op === "eq"
        && filter.column === "tenant_slug"
        && filter.value === "tenant-slug-collision"
      ))
      && !query.filters.some((filter) => (
        filter.op === "in"
        && filter.column === "tenant_id"
      ))
    ))).toBeTruthy();
  });

  it("checks generated app layout eligibility by tenant slug and app slug", async () => {
    const db = createArtifactDb([{
      app_slug: "directory",
      artifact_id: "artifact_current_tenant",
      artifact_json: {},
      generated_at: "2026-05-21T00:00:00.000Z",
      route_path: "/current-tenant/directory",
      status: "published",
      tenant_id: "tenant_current",
      tenant_slug: "current-tenant",
    }]);

    await expect(hasGeneratedDirectoryAppArtifact({
      db: db as never,
      tenantId: "tenant_current",
      tenantSlug: "current-tenant",
    })).resolves.toBe(true);

    expect(findQuery(db.queries, DIRECTORY_ARTIFACT_TABLE, "select", (query) => (
      query.filters.some((filter) => (
        filter.op === "eq"
        && filter.column === "tenant_id"
        && filter.value === "tenant_current"
      ))
      && query.filters.some((filter) => (
        filter.op === "eq"
        && filter.column === "tenant_slug"
        && filter.value === "current-tenant"
      ))
      && query.filters.some((filter) => (
        filter.op === "eq"
        && filter.column === "app_slug"
        && filter.value === "directory"
      ))
      && query.filters.some((filter) => (
        filter.op === "is"
        && filter.column === "scope_managed_object_id"
        && filter.value === null
      ))
      && query.filters.some((filter) => (
        filter.op === "is"
        && filter.column === "scope_member_id"
        && filter.value === null
      ))
      && query.filters.some((filter) => (
        filter.op === "is"
        && filter.column === "scope_primitive_run_id"
        && filter.value === null
      ))
    ))).toBeTruthy();
  });

  it("does not expose operator portal-builder preview links as directory profile links", async () => {
    const db = createArtifactDb([{
      app_slug: "directory",
      artifact_id: "artifact_current_tenant",
      artifact_json: {
        generatedAt: "2026-05-21T00:00:00.000Z",
        profiles: [{
          company: "Signal Loom",
          links: [{
            href: "linkedin.com/in/maya-okafor",
            kind: "link",
            label: "Maya on LinkedIn",
          }, {
            href: "/admin/accelerator/solutions/directory-portal-builder-preview?preview=portal-builder&previewObjectId=managed_object_signal_loom&tenantSlug=current-tenant",
            kind: "link",
            label: "Operator preview",
          }],
          managedObjectId: "managed_object_signal_loom",
          name: "Maya Okafor",
          portalHref: "/admin/accelerator/solutions/directory-portal-builder-preview?preview=portal-builder&previewObjectId=managed_object_signal_loom&tenantSlug=current-tenant",
        }],
        routePath: "/current-tenant/directory",
      },
      generated_at: "2026-05-21T00:00:00.000Z",
      route_path: "/current-tenant/directory",
      status: "generated",
      tenant_id: "tenant_current",
      tenant_slug: "current-tenant",
    }]);

    const pageData = await loadGeneratedDirectoryAppPageData({
      db: db as never,
      params: {},
      productConfig: {} as never,
      tenant: {
        hostname: null,
        id: "tenant_current",
        name: "Current Tenant",
        slug: "current-tenant",
      },
    });

    expect(pageData?.initialMatches[0]?.profile.portalHref).toBeNull();
    expect(pageData?.initialMatches[0]?.profile.links).toEqual([{
      href: "https://linkedin.com/in/maya-okafor",
      kind: "linkedin",
      label: "Maya on LinkedIn",
    }]);
  });

  it("keeps member-scoped MCP generations from replacing the tenant-wide directory app", async () => {
    const db = createArtifactDb([{
      app_slug: "directory",
      artifact_id: "artifact_member_scoped",
      artifact_json: {
        generatedAt: "2026-05-21T00:02:00.000Z",
        primitiveScope: {
          managedObjectId: "managed_object_scoped",
          memberId: "member_scoped",
        },
        profiles: [{
          company: "Scoped Only Co",
          managedObjectId: "managed_object_scoped",
          name: "Scoped Member",
        }],
        routePath: "/current-tenant/directory",
      },
      generated_at: "2026-05-21T00:02:00.000Z",
      route_path: "/current-tenant/directory",
      scope_managed_object_id: "managed_object_scoped",
      scope_member_id: "member_scoped",
      scope_primitive_run_id: "primitive_run_scoped",
      status: "generated",
      tenant_id: "tenant_current",
      tenant_slug: "current-tenant",
    }, {
      app_slug: "directory",
      artifact_id: "artifact_tenant_wide",
      artifact_json: {
        generatedAt: "2026-05-21T00:01:00.000Z",
        profiles: [{
          company: "Tenant Wide Co",
          managedObjectId: "managed_object_tenant_wide",
          name: "Tenant Wide Member",
        }],
        routePath: "/current-tenant/directory",
      },
      generated_at: "2026-05-21T00:01:00.000Z",
      route_path: "/current-tenant/directory",
      status: "generated",
      tenant_id: "tenant_current",
      tenant_slug: "current-tenant",
    }]);

    const pageData = await loadGeneratedDirectoryAppPageData({
      db: db as never,
      params: {},
      productConfig: {} as never,
      tenant: {
        hostname: null,
        id: "tenant_current",
        name: "Current Tenant",
        slug: "current-tenant",
      },
    });

    expect(pageData?.initialMatches[0]?.profile.startupName).toBe("Tenant Wide Co");
    expect(pageData?.initialMatches.map((match) => match.profile.id)).not.toContain("managed_object_scoped");
  });
});

function createArtifactDb(rows: readonly Record<string, unknown>[]) {
  return createSupabaseMock((query) => {
    if (query.table !== DIRECTORY_ARTIFACT_TABLE) {
      return { data: null, error: null };
    }

    return {
      data: rows.filter((row) => query.filters.every((filter) => {
        if (!filter.column) return true;
        if (filter.op === "eq") {
          return row[filter.column] === filter.value;
        }
        if (filter.op === "in" && Array.isArray(filter.value)) {
          return filter.value.includes(row[filter.column]);
        }
        if (filter.op === "is") {
          return filter.value === null ? row[filter.column] == null : row[filter.column] === filter.value;
        }
        return true;
      })),
      error: null,
    };
  });
}
