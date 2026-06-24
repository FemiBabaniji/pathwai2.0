import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { STARTUP_PORTFOLIO_TEMPLATE } from "@/lib/accelerator/templates";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const {
  requireAcceleratorReadRequestRoleMock,
  requireAcceleratorWriteRequestRoleMock,
  getTenantCrudDbMock,
} = vi.hoisted(() => ({
  requireAcceleratorReadRequestRoleMock: vi.fn(),
  requireAcceleratorWriteRequestRoleMock: vi.fn(),
  getTenantCrudDbMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/access", () => ({
  requireAcceleratorReadRequestRole: requireAcceleratorReadRequestRoleMock,
  requireAcceleratorWriteRequestRole: requireAcceleratorWriteRequestRoleMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
}));

function createAcceleratorTemplatesDb() {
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

    if (state.table === "portal_templates" && state.action === "select") {
      const slugFilter = state.filters.find((filter) => filter.column === "slug");
      const row = {
        id: "template-1",
        tenant_id: "tenant-1",
        slug: "startup_portfolio",
        name: "Startup Portfolio",
        section: "Portfolio",
        summary: "Startup portfolio page for incubator and accelerator tenants.",
        is_planned: false,
        fleet_id: "fleet-1",
        version: 2,
        published_at: "2026-04-29T10:00:00.000Z",
        updated_at: "2026-04-29T10:00:00.000Z",
        draft: STARTUP_PORTFOLIO_TEMPLATE,
        published: STARTUP_PORTFOLIO_TEMPLATE,
        active_draft_version_id: "template-draft-2",
        active_published_version_id: "template-version-2",
      };

      return {
        data: slugFilter ? row : [row],
      };
    }

    if (state.table === "portal_templates" && state.action === "update") {
      const values = state.values as Record<string, unknown>;
      return {
        data: {
          id: "template-1",
          tenant_id: "tenant-1",
          slug: "startup_portfolio",
          name: typeof values.name === "string" ? values.name : "Startup Portfolio",
          section: "Portfolio",
          summary: typeof values.summary === "string"
            ? values.summary
            : "Startup portfolio page for incubator and accelerator tenants.",
          is_planned: false,
          fleet_id: "fleet-1",
          version: typeof values.version === "number" ? values.version : 2,
          published_at: "2026-04-29T10:00:00.000Z",
          updated_at: "2026-04-29T10:00:00.000Z",
          draft: values.draft ?? STARTUP_PORTFOLIO_TEMPLATE,
          published: values.published ?? STARTUP_PORTFOLIO_TEMPLATE,
          active_draft_version_id: "template-draft-2",
          active_published_version_id: typeof values.active_published_version_id === "string"
            ? values.active_published_version_id
            : "template-version-2",
        },
      };
    }

    if (state.table === "portal_template_versions" && state.action === "select") {
      return {
        data: {
          version: 2,
        },
      };
    }

    if (state.table === "portal_template_versions" && state.action === "insert") {
      return {
        data: state.values,
      };
    }

    return { data: null };
  });
}

describe("accelerator templates API", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("lists accelerator templates without touching hospitality routes", async () => {
    const supabase = createAcceleratorTemplatesDb();
    requireAcceleratorReadRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", name: "BFN Incubator" },
        user: { id: "user-1" },
      },
    });
    getTenantCrudDbMock.mockReturnValue(supabase);

    const { GET } = await import("@/app/api/accelerator/templates/route");
    const response = await GET(new NextRequest("http://localhost/api/accelerator/templates"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      templates: [
        expect.objectContaining({
          slug: "startup_portfolio",
          vertical: "accelerator",
        }),
      ],
    });
  });

  it("updates and publishes accelerator templates through the accelerator namespace", async () => {
    const supabase = createAcceleratorTemplatesDb();
    requireAcceleratorWriteRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", name: "BFN Incubator" },
        user: { id: "user-1" },
      },
    });
    getTenantCrudDbMock.mockReturnValue(supabase);

    const routeModule = await import("@/app/api/accelerator/templates/[slug]/route");
    const patchResponse = await routeModule.PATCH(
      new NextRequest("http://localhost/api/accelerator/templates/startup_portfolio", {
        method: "PATCH",
        body: JSON.stringify({
          summary: "Updated accelerator summary",
          draft: {
            labels: {
              founders: "Venture team",
            },
          },
        }),
      }),
      { params: Promise.resolve({ slug: "startup_portfolio" }) },
    );

    expect(patchResponse.status).toBe(200);
    expect(findQuery(supabase.queries, "portal_templates", "update", (query) => (
      (query.values as Record<string, unknown>).summary === "Updated accelerator summary"
    ))).toBeTruthy();

    const publishResponse = await routeModule.POST(
      new NextRequest("http://localhost/api/accelerator/templates/startup_portfolio", {
        method: "POST",
        body: JSON.stringify({ action: "publish" }),
      }),
      { params: Promise.resolve({ slug: "startup_portfolio" }) },
    );

    expect(publishResponse.status).toBe(200);
    expect(findQuery(supabase.queries, "portal_template_versions", "insert")).toBeTruthy();
    expect(findQuery(supabase.queries, "portal_templates", "update", (query) => (
      (query.values as Record<string, unknown>).active_published_version_id !== undefined
    ))).toBeTruthy();
    expect(requireAcceleratorWriteRequestRoleMock).toHaveBeenCalledTimes(2);
  });

  it("builds accelerator template previews from the draft contract", async () => {
    const supabase = createAcceleratorTemplatesDb();
    requireAcceleratorReadRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", name: "BFN Incubator" },
        user: { id: "user-1" },
      },
    });
    getTenantCrudDbMock.mockReturnValue(supabase);

    const { POST } = await import("@/app/api/accelerator/templates/[slug]/preview/route");
    const response = await POST(
      new NextRequest("http://localhost/api/accelerator/templates/startup_portfolio/preview", {
        method: "POST",
        body: JSON.stringify({
          dataPack: {
            startup: {
              oneLiner: "Applied AI tooling for cohort operations",
            },
          },
        }),
      }),
      { params: Promise.resolve({ slug: "startup_portfolio" }) },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      template: expect.objectContaining({
        slug: "startup_portfolio",
      }),
      tenantRecords: null,
      portalState: expect.objectContaining({
        vertical: "accelerator",
        portalDataPack: expect.objectContaining({
          startup: expect.objectContaining({
            oneLiner: "Applied AI tooling for cohort operations",
          }),
        }),
        portalLedger: null,
      }),
      portalDataPack: expect.objectContaining({
        startup: expect.objectContaining({
          oneLiner: "Applied AI tooling for cohort operations",
        }),
      }),
      portalLedger: null,
      acceleratorPresentation: expect.objectContaining({
        sections: expect.any(Array),
      }),
      acceleratorDataPack: expect.objectContaining({
        startup: expect.objectContaining({
          oneLiner: "Applied AI tooling for cohort operations",
        }),
      }),
    });
  });
});
