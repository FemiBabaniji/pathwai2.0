import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { STARTUP_PORTFOLIO_TEMPLATE } from "@/lib/accelerator/templates";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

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

function createTemplateDetailDb() {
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
      return {
        data: {
          id: "template-1",
          tenant_id: "tenant-1",
          slug: "startup_portfolio",
          name: "Startup Portfolio",
          section: "Portfolio",
          summary: "Startup portfolio page for incubator and accelerator tenants.",
          version: 2,
          draft: STARTUP_PORTFOLIO_TEMPLATE,
          published: STARTUP_PORTFOLIO_TEMPLATE,
          active_published_version_id: "template-version-2",
        },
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
          version: typeof values.version === "number" ? values.version : 2,
          draft: values.draft ?? STARTUP_PORTFOLIO_TEMPLATE,
          published: values.published ?? STARTUP_PORTFOLIO_TEMPLATE,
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

describe("tenant accelerator template detail route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("patches accelerator template drafts", async () => {
    const supabase = createTemplateDetailDb();
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1" },
        user: { id: "user-1" },
      },
    });
    getTenantCrudDbMock.mockReturnValue(supabase);

    const { PATCH } = await import("@/app/api/tenant/templates/[slug]/route");
    const response = await PATCH(
      new NextRequest("http://localhost/api/tenant/templates/startup_portfolio", {
        method: "PATCH",
        body: JSON.stringify({
          summary: "BFN-backed startup portfolio template",
          draft: {
            labels: {
              founders: "Startup team",
            },
          },
        }),
      }),
      { params: Promise.resolve({ slug: "startup_portfolio" }) },
    );

    expect(response.status).toBe(200);
    const updateQuery = findQuery(supabase.queries, "portal_templates", "update");
    expect(updateQuery?.values).toMatchObject({
      summary: "BFN-backed startup portfolio template",
    });
  });

  it("publishes accelerator templates with a version row", async () => {
    const supabase = createTemplateDetailDb();
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1" },
        user: { id: "user-1" },
      },
    });
    getTenantCrudDbMock.mockReturnValue(supabase);

    const { POST } = await import("@/app/api/tenant/templates/[slug]/route");
    const response = await POST(
      new NextRequest("http://localhost/api/tenant/templates/startup_portfolio", {
        method: "POST",
        body: JSON.stringify({
          action: "publish",
        }),
      }),
      { params: Promise.resolve({ slug: "startup_portfolio" }) },
    );

    expect(response.status).toBe(200);
    const versionInsert = findQuery(supabase.queries, "portal_template_versions", "insert");
    expect(versionInsert?.values).toMatchObject({
      portal_template_id: "template-1",
      tenant_id: "tenant-1",
      status: "published",
      created_by: "user-1",
      published_by: "user-1",
      version: 3,
    });
    const templateUpdate = findQuery(supabase.queries, "portal_templates", "update");
    expect(templateUpdate?.values).toMatchObject({
      version: 3,
    });
  });
});
