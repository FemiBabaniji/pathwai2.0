import { createElement } from "react";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StartupPortfolioCanvas } from "@/components/accelerator/StartupPortfolioCanvas";
import {
  buildLoadedAcceleratorTemplateFromPublishedSnapshot,
  parseAcceleratorPublishedSnapshot,
} from "@/lib/accelerator/published-snapshot";
import { buildAcceleratorPortalState } from "@/lib/accelerator/projector/build-portal-state";
import { STARTUP_PORTFOLIO_TEMPLATE } from "@/lib/accelerator/templates";
import { loadPublishedPortalRuntimeByEngagementId } from "@/lib/portal/load-published-portal-runtime";

const {
  requireTenantRequestRoleMock,
  getTenantCrudDbMock,
  createTenantPortalMock,
  buildPortalUrlMock,
} = vi.hoisted(() => ({
  requireTenantRequestRoleMock: vi.fn(),
  getTenantCrudDbMock: vi.fn(),
  createTenantPortalMock: vi.fn(),
  buildPortalUrlMock: vi.fn(),
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
  createTenantPortal: createTenantPortalMock,
  buildPortalUrl: buildPortalUrlMock,
}));

const template = {
  templateId: "template-1",
  versionId: "template-version-1",
  slug: "startup_portfolio" as const,
  ref: "startup_portfolio",
  name: "Startup Portfolio",
  summary: "Startup portfolio page for incubator and accelerator tenants.",
  fleetId: null,
  version: 1,
  draft: STARTUP_PORTFOLIO_TEMPLATE,
};

describe("BFN UofT accelerator smoke", () => {
  it("previews the template, creates a startup portfolio, and resolves published runtime for public render", async () => {
    let storedPortalState = buildAcceleratorPortalState({
      template,
      engagement: {
        name: "Northline Robotics",
        phase: "intake",
      },
      existingDataPack: {
        founder: {
          name: "Ada Nwosu",
          email: "ada@example.com",
          role: "Founder",
        },
        startup: {
          name: "Northline Robotics",
        },
      },
      tenantBranding: {
        tenantName: "BFN Incubator",
      },
    });

    const db = {
      from(table: string) {
        const state = {
          table,
          action: "select",
          values: undefined as unknown,
        };

        const respond = async () => {
          if (state.table === "tenants") {
            return { data: { metadata: { vertical: "accelerator" } }, error: null };
          }

          if (state.table === "portal_templates") {
            return {
              data: {
                id: "template-1",
                tenant_id: "tenant-1",
                slug: "startup_portfolio",
                name: "Startup Portfolio",
                section: "Portfolio",
                summary: "Startup portfolio page for incubator and accelerator tenants.",
                is_planned: false,
                fleet_id: "fleet-1",
                version: 1,
                draft: STARTUP_PORTFOLIO_TEMPLATE,
                published: STARTUP_PORTFOLIO_TEMPLATE,
                active_draft_version_id: "template-version-1",
                active_published_version_id: "template-version-1",
              },
              error: null,
            };
          }

          if (state.table === "engagements" && state.action === "select") {
            return {
              data: {
                id: "portal-1",
                tenant_id: "tenant-1",
                client_id: null,
                fleet_id: null,
                name: "Northline Robotics",
                phase: "intake",
                slug: "northline-robotics",
                portal_template_version_id: null,
                portal_state: storedPortalState,
              },
              error: null,
            };
          }

          if (state.table === "engagements" && state.action === "update") {
            const values = state.values as Record<string, unknown>;
            storedPortalState = values.portal_state as typeof storedPortalState;
            return { data: values, error: null };
          }

          if (state.table === "background_jobs" && state.action === "insert") {
            const values = state.values as Record<string, unknown>;
            return {
              data: {
                id: "job-1",
                scheduled_for: values.scheduled_for ?? new Date().toISOString(),
              },
              error: null,
            };
          }

          if (state.table === "portal_instances") {
            return { data: null, error: null };
          }

          return { data: null, error: null };
        };

        const builder = {
          select() {
            state.action = "select";
            return builder;
          },
          update(values: unknown) {
            state.action = "update";
            state.values = values;
            return builder;
          },
          insert(values: unknown) {
            state.action = "insert";
            state.values = values;
            return builder;
          },
          eq() {
            return builder;
          },
          maybeSingle() {
            return respond();
          },
          single() {
            return respond();
          },
          then(onFulfilled: (value: { data: unknown; error: unknown }) => unknown, onRejected?: (reason: unknown) => unknown) {
            return respond().then(onFulfilled, onRejected);
          },
        };

        return builder;
      },
      rpc: vi.fn().mockResolvedValue({ data: { ok: true }, error: null }),
      storage: {
        from() {
          return {
            getPublicUrl: () => ({ data: { publicUrl: "https://example.com/deck.pdf" } }),
            upload: async () => ({ error: null }),
          };
        },
      },
    };

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", name: "BFN Incubator" },
        user: { id: "user-1" },
      },
    });
    getTenantCrudDbMock.mockReturnValue(db);
    createTenantPortalMock.mockResolvedValue({
      id: "portal-1",
      name: "Northline Robotics",
    });
    buildPortalUrlMock.mockReturnValue("/portal/northline-robotics?token=share-123");

    const previewRoute = await import("@/app/api/accelerator/templates/[slug]/preview/route");
    const previewResponse = await previewRoute.GET(
      new NextRequest("http://localhost/api/accelerator/templates/startup_portfolio/preview"),
      { params: Promise.resolve({ slug: "startup_portfolio" }) },
    );

    expect(previewResponse.status).toBe(200);

    const intakeRoute = await import("@/app/api/intake/accelerator/route");
    const intakeResponse = await intakeRoute.POST(new NextRequest("http://localhost/api/intake/accelerator", {
      method: "POST",
      body: JSON.stringify({
        startupName: "Northline Robotics",
        founderName: "Ada Nwosu",
        founderEmail: "ada@example.com",
        oneLiner: "Automation systems for warehouse teams",
        problem: "Warehouse operators still run critical work by spreadsheet.",
        solution: "Modular robotics orchestration for mid-market logistics operators.",
        traction: "Three paid pilots and one enterprise design partner.",
        deckUrl: "https://example.com/deck.pdf",
      }),
    }));

    expect(intakeResponse.status).toBe(201);

    const runtime = await loadPublishedPortalRuntimeByEngagementId({
      db: db as never,
      engagementId: "portal-1",
    });

    expect(runtime.error).toBeNull();
    const snapshot = parseAcceleratorPublishedSnapshot(runtime.data?.publishedSnapshot ?? null);
    expect(snapshot).not.toBeNull();

    const acceleratorSnapshot = snapshot!;
    const html = renderToStaticMarkup(
      createElement(StartupPortfolioCanvas, {
        template: buildLoadedAcceleratorTemplateFromPublishedSnapshot(acceleratorSnapshot),
        dataPack: acceleratorSnapshot.acceleratorDataPack,
        presentation: acceleratorSnapshot.acceleratorPresentation,
      }),
    );

    expect(html).toContain("Northline Robotics");
    expect(html).toContain("Automation systems for warehouse teams");
  });
});
