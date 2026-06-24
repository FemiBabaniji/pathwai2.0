import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildImmigrationWorkspaceAcceleratorTenantMetadataOverride,
  buildImmigrationWorkspaceAcceleratorTenantSettingsOverride,
} from "@/lib/accelerator/productization/immigration-workspace-tenant-config";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const getDemoAdminClientMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

function createProvisionDb() {
  return createSupabaseMock((state) => {
    if (state.table === "tenants" && state.action === "select") {
      return { data: null };
    }

    if (state.table === "tenant_domains" && state.action === "select") {
      return { data: [] };
    }

    if (state.table === "tenants" && state.action === "insert") {
      return {
        data: {
          id: "tenant-1",
          name: "BFN Incubator UofT",
          slug: "bfn-uoft",
          owner_user_id: "owner-1",
          status: "active",
          settings: {},
          metadata: { vertical: "accelerator" },
          created_at: "2026-04-29T12:00:00.000Z",
        },
      };
    }

    if (state.table === "tenant_domains" && state.action === "insert") {
      return {
        data: [
          {
            tenant_id: "tenant-1",
            hostname: "bfn-uoft.coarray.com",
            is_primary: true,
            kind: "subdomain",
          },
        ],
      };
    }

    if (state.table === "fleets" && state.action === "select") {
      return {
        data: {
          id: "fleet-portfolio",
        },
      };
    }

    if (state.table === "portal_templates" && state.action === "select") {
      return { data: null };
    }

    if (state.table === "portal_templates" && state.action === "insert") {
      return {
        data: {
          id: "template-1",
          tenant_id: "tenant-1",
          slug: "startup_portfolio",
          name: "Startup Portfolio",
          section: "Portfolio",
          summary: "Startup portfolio page for incubator and accelerator tenants.",
          is_planned: false,
          fleet_id: "fleet-portfolio",
          version: 1,
          published_at: "2026-04-29T12:00:00.000Z",
          updated_at: "2026-04-29T12:00:00.000Z",
          draft: {},
          published: {},
          active_draft_version_id: null,
          active_published_version_id: null,
        },
      };
    }

    if (state.table === "portal_template_versions" && state.action === "select") {
      return {
        data: {
          version: 0,
        },
      };
    }

    if (state.table === "portal_template_versions" && state.action === "insert") {
      return {
        data: {
          id: "template-version-1",
        },
      };
    }

    if (state.table === "portal_templates" && state.action === "update") {
      return {
        data: {
          id: "template-1",
          tenant_id: "tenant-1",
          slug: "startup_portfolio",
          name: "Startup Portfolio",
          section: "Portfolio",
          summary: "Startup portfolio page for incubator and accelerator tenants.",
          is_planned: false,
          fleet_id: "fleet-portfolio",
          version: 1,
          published_at: "2026-04-29T12:00:00.000Z",
          updated_at: "2026-04-29T12:00:00.000Z",
          draft: {},
          published: {},
          active_draft_version_id: "template-version-1",
          active_published_version_id: "template-version-1",
        },
      };
    }

    return { data: null };
  });
}

describe("accelerator tenant provisioning", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("seeds accelerator fleets and a published startup portfolio template for new tenants", async () => {
    const supabase = createProvisionDb();
    getDemoAdminClientMock.mockReturnValue(supabase);

    const { provisionTenant } = await import("@/lib/tenant/provision");
    await provisionTenant({
      name: "BFN Incubator UofT",
      slug: "bfn-uoft",
      primaryHostname: "bfn-uoft.coarray.com",
      verticalPreset: "accelerator",
      ownerUserId: "owner-1",
      createdBy: "admin-1",
    });

    expect(findQuery(supabase.queries, "fleets", "insert")).toBeTruthy();
    expect(findQuery(supabase.queries, "portal_templates", "insert")).toBeTruthy();
    expect(findQuery(supabase.queries, "portal_template_versions", "insert")).toBeTruthy();
    expect(findQuery(supabase.queries, "portal_templates", "update", (query) => (
      (query.values as Record<string, unknown>).active_published_version_id === "template-version-1"
    ))).toBeTruthy();
  });

  it("rejects non-canonical coarray platform hostnames during tenant provisioning", async () => {
    const supabase = createProvisionDb();
    getDemoAdminClientMock.mockReturnValue(supabase);

    const { provisionTenant } = await import("@/lib/tenant/provision");
    await expect(provisionTenant({
      name: "BFN Incubator UofT",
      slug: "bfn-uoft",
      primaryHostname: "admin.coarray.com",
      verticalPreset: "accelerator",
      ownerUserId: "owner-1",
      createdBy: "admin-1",
    })).rejects.toThrow(/tenant canonical hostname/);

    expect(findQuery(supabase.queries, "tenants", "insert")).toBeFalsy();
    expect(findQuery(supabase.queries, "tenant_domains", "insert")).toBeFalsy();
  });

  it("keeps custom hostnames pending while activating only the canonical tenant subdomain", async () => {
    const supabase = createProvisionDb();
    getDemoAdminClientMock.mockReturnValue(supabase);

    const { provisionTenant } = await import("@/lib/tenant/provision");
    await provisionTenant({
      name: "BFN Incubator UofT",
      slug: "bfn-uoft",
      primaryHostname: "community.example.com",
      verticalPreset: "accelerator",
      ownerUserId: "owner-1",
      createdBy: "admin-1",
    });

    const domainInsert = findQuery(supabase.queries, "tenant_domains", "insert");
    const domains = domainInsert?.values as Array<Record<string, unknown>>;
    expect(domains).toEqual(expect.arrayContaining([
      expect.objectContaining({
        dns_target: "bfn-uoft.coarray.com",
        hostname: "community.example.com",
        is_primary: true,
        kind: "custom",
        ssl_status: "pending",
        verified_at: null,
      }),
      expect.objectContaining({
        dns_target: null,
        hostname: "bfn-uoft.coarray.com",
        is_primary: false,
        kind: "subdomain",
        ssl_status: "active",
        verification_token: null,
      }),
    ]));
    expect(domains.find((domain) => domain.hostname === "community.example.com")?.verification_token)
      .toEqual(expect.stringContaining("coarray-domain-verification=bfn-uoft-"));
  });

  it("provisions Global Bridge as an immigration tenant with the explicit workspace preset and seeded startup portfolio", async () => {
    const supabase = createProvisionDb();
    getDemoAdminClientMock.mockReturnValue(supabase);

    const { provisionTenant } = await import("@/lib/tenant/provision");
    await provisionTenant({
      name: "Global Bridge",
      slug: "global-bridge",
      primaryHostname: "global-bridge.coarray.com",
      provisioningType: "immigration_workspace",
      verticalPreset: "accelerator",
      settingsOverrides: buildImmigrationWorkspaceAcceleratorTenantSettingsOverride({
        brandName: "Global Bridge",
      }),
      metadataOverrides: buildImmigrationWorkspaceAcceleratorTenantMetadataOverride({
        brandName: "Global Bridge",
      }),
      createdBy: "admin-1",
    });

    expect(findQuery(supabase.queries, "tenants", "insert", (query) => {
      const values = query.values as {
        metadata?: { provisioningType?: string; vertical?: string; accelerator?: { product?: { presetKey?: string } } };
        settings?: { accelerator?: { product?: { presetKey?: string; overrides?: { widgetSetKey?: string } } } };
      };
      return values.metadata?.provisioningType === "immigration_workspace"
        && values.metadata?.vertical === "immigration"
        && values.metadata?.accelerator?.product?.presetKey === "immigration_workspace_accelerator_v1"
        && values.settings?.accelerator?.product?.presetKey === "immigration_workspace_accelerator_v1"
        && values.settings?.accelerator?.product?.overrides?.widgetSetKey === "immigration_workspace_matter_v2";
    })).toBeTruthy();
    expect(findQuery(supabase.queries, "fleets", "insert")).toBeTruthy();
    expect(findQuery(supabase.queries, "portal_templates", "insert")).toBeTruthy();
    expect(findQuery(supabase.queries, "portal_template_versions", "insert")).toBeTruthy();
  });
});
