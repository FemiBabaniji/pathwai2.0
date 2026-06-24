import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { STARTUP_PORTFOLIO_TEMPLATE } from "@/lib/accelerator/templates";
import { createSupabaseMock } from "../helpers/supabase";

const {
  requireTenantRequestRoleMock,
  getTenantCrudDbMock,
} = vi.hoisted(() => ({
  requireTenantRequestRoleMock: vi.fn(),
  getTenantCrudDbMock: vi.fn(),
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
}));

function createTemplatesDb(vertical: "accelerator" | "hospitality" = "accelerator") {
  return createSupabaseMock((state) => {
    if (state.table === "tenants" && state.action === "select") {
      return {
        data: {
          metadata: {
            vertical,
          },
        },
      };
    }

    if (state.table === "portal_templates" && state.action === "select") {
      return {
        data: [{
          id: "template-1",
          tenant_id: "tenant-1",
          slug: "startup_portfolio",
          name: "Startup Portfolio",
          section: "Portfolio",
          summary: "Startup portfolio page for incubator and accelerator tenants.",
          is_planned: false,
          fleet_id: "fleet-portfolio",
          version: 2,
          published_at: "2026-04-29T12:00:00.000Z",
          updated_at: "2026-04-29T12:00:00.000Z",
          draft: STARTUP_PORTFOLIO_TEMPLATE,
          published: STARTUP_PORTFOLIO_TEMPLATE,
          active_draft_version_id: "template-version-draft",
          active_published_version_id: "template-version-2",
        }],
      };
    }

    return { data: null };
  });
}

describe("tenant accelerator templates route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("lists accelerator templates for accelerator tenants", async () => {
    const supabase = createTemplatesDb("accelerator");
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1" },
        isPlatformAdmin: false,
      },
    });
    getTenantCrudDbMock.mockReturnValue(supabase);

    const { GET } = await import("@/app/api/tenant/templates/route");
    const response = await GET(new NextRequest("http://localhost/api/tenant/templates"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      templates: [
        {
          id: "template-1",
          slug: "startup_portfolio",
          vertical: "accelerator",
          publishedVersionId: "template-version-2",
        },
      ],
    });
  });

  it("returns 404 for non-accelerator tenant verticals", async () => {
    const supabase = createTemplatesDb("hospitality");
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1" },
        isPlatformAdmin: false,
      },
    });
    getTenantCrudDbMock.mockReturnValue(supabase);

    const { GET } = await import("@/app/api/tenant/templates/route");
    const response = await GET(new NextRequest("http://localhost/api/tenant/templates"));

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "Tenant vertical does not expose accelerator templates",
    });
  });
});
