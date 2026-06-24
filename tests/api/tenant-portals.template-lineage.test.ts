import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const {
  requireTenantRequestRoleMock,
  getDemoAdminClientMock,
} = vi.hoisted(() => ({
  requireTenantRequestRoleMock: vi.fn(),
  getDemoAdminClientMock: vi.fn(),
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

function createTemplateLineageDb(args?: {
  templateTenantId?: string;
  templateVersionStatus?: string;
  templateFleetId?: string | null;
}) {
  return createSupabaseMock((state) => {
    if (state.table === "tenants" && state.action === "select") {
      return {
        data: {
          metadata: {
            vertical: "accelerator",
          },
        },
      };
    }

    if (state.table === "fleets" && state.action === "select") {
      return {
        data: {
          id: "fleet-portfolio",
          tenant_id: "tenant-1",
        },
      };
    }

    if (state.table === "portal_template_versions" && state.action === "select") {
      return {
        data: {
          id: "template-version-1",
          portal_template_id: "template-1",
          tenant_id: args?.templateTenantId ?? "tenant-1",
          status: args?.templateVersionStatus ?? "published",
        },
      };
    }

    if (state.table === "portal_templates" && state.action === "select") {
      return {
        data: {
          id: "template-1",
          tenant_id: args?.templateTenantId ?? "tenant-1",
          fleet_id: args?.templateFleetId ?? "fleet-portfolio",
          active_published_version_id: "template-version-1",
        },
      };
    }

    if (state.table === "engagements" && state.action === "insert") {
      const values = state.values as Record<string, unknown>;
      return {
        data: {
          id: String(values.id ?? "eng-1"),
          ...values,
        },
      };
    }

    return { data: null };
  }, (state) => {
    if (state.fn === "insert_engagement_event") {
      return { data: { ok: true }, error: null };
    }

    return { data: null, error: null };
  });
}

describe("tenant portal template lineage route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("creates an accelerator portal from a published template version and persists lineage", async () => {
    const supabase = createTemplateLineageDb();

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1", email: "owner@example.com" },
        tenant: { id: "tenant-1", ownerUserId: "owner-1" },
        supabase,
      },
    });
    getDemoAdminClientMock.mockReturnValue(supabase);

    const { POST } = await import("@/app/api/tenant/portals/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/portals", {
      method: "POST",
      body: JSON.stringify({
        name: "ACME Robotics",
        fleetId: "fleet-portfolio",
        source: "workspace_onboarding",
        portalTemplateId: "template-1",
        portalTemplateVersionId: "template-version-1",
      }),
    }));

    expect(response.status).toBe(201);

    const insertQuery = findQuery(supabase.queries, "engagements", "insert");
    expect(insertQuery?.values).toMatchObject({
      tenant_id: "tenant-1",
      fleet_id: "fleet-portfolio",
      portal_template_id: "template-1",
      portal_template_version_id: "template-version-1",
    });
  });

  it("rejects template versions owned by another tenant", async () => {
    const supabase = createTemplateLineageDb({ templateTenantId: "tenant-2" });

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1", email: "owner@example.com" },
        tenant: { id: "tenant-1", ownerUserId: "owner-1" },
        supabase,
      },
    });
    getDemoAdminClientMock.mockReturnValue(supabase);

    const { POST } = await import("@/app/api/tenant/portals/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/portals", {
      method: "POST",
      body: JSON.stringify({
        name: "Mismatch Startup",
        fleetId: "fleet-portfolio",
        source: "workspace_onboarding",
        portalTemplateVersionId: "template-version-1",
      }),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Portal template version does not belong to this tenant",
    });
  });

  it("rejects unpublished template versions for accelerator portals", async () => {
    const supabase = createTemplateLineageDb({ templateVersionStatus: "draft" });

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1", email: "owner@example.com" },
        tenant: { id: "tenant-1", ownerUserId: "owner-1" },
        supabase,
      },
    });
    getDemoAdminClientMock.mockReturnValue(supabase);

    const { POST } = await import("@/app/api/tenant/portals/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/portals", {
      method: "POST",
      body: JSON.stringify({
        name: "Draft Startup",
        fleetId: "fleet-portfolio",
        source: "workspace_onboarding",
        portalTemplateVersionId: "template-version-1",
      }),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Portals can only be created from a published template version",
    });
  });
});
