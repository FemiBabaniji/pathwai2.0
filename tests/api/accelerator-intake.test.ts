import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAcceleratorPortalState } from "@/lib/accelerator/projector/build-portal-state";
import { STARTUP_PORTFOLIO_TEMPLATE } from "@/lib/accelerator/templates";
import { createSupabaseMock, findQuery, findRpcCall } from "../helpers/supabase";

const {
  requireTenantRequestRoleMock,
  requireAcceleratorWriteRequestRoleMock,
  getTenantCrudDbMock,
  createTenantPortalMock,
  buildPortalUrlMock,
} = vi.hoisted(() => ({
  requireTenantRequestRoleMock: vi.fn(),
  requireAcceleratorWriteRequestRoleMock: vi.fn(),
  getTenantCrudDbMock: vi.fn(),
  createTenantPortalMock: vi.fn(),
  buildPortalUrlMock: vi.fn(),
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/accelerator/access", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/accelerator/access")>();
  return {
    ...actual,
    requireAcceleratorWriteRequestRole: requireAcceleratorWriteRequestRoleMock,
  };
});

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
  createTenantPortal: createTenantPortalMock,
  buildPortalUrl: buildPortalUrlMock,
}));

const loadedTemplate = {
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

function createAcceleratorSnapshot() {
  return buildAcceleratorPortalState({
    template: loadedTemplate,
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
        oneLiner: "Warehouse workflow tooling for robotics operators.",
      },
    },
    tenantBranding: {
      tenantName: "BFN Incubator",
    },
  });
}

function createAcceleratorInputDb() {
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
          draft: STARTUP_PORTFOLIO_TEMPLATE,
          published: STARTUP_PORTFOLIO_TEMPLATE,
          version: 1,
          active_published_version_id: "template-version-1",
        },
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
          portal_template_version_id: null,
          portal_state: createAcceleratorSnapshot(),
        },
      };
    }

    if (state.table === "engagements" && state.action === "update") {
      return {
        data: state.values,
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

describe("accelerator intake and update routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("creates an accelerator portal from intake data and reprojects packet state", async () => {
    const supabase = createAcceleratorInputDb();
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", name: "BFN Incubator", hostname: "bfn-incubator.coarray.com" },
        user: { id: "user-1" },
      },
    });
    getTenantCrudDbMock.mockReturnValue(supabase);
    createTenantPortalMock.mockResolvedValue({
      id: "portal-1",
      name: "Northline Robotics",
      slug: "northline-robotics",
      share_token: "share-123",
    });
    buildPortalUrlMock.mockReturnValue("http://localhost/northline-robotics?token=share-123");

    const { POST } = await import("@/app/api/intake/accelerator/route");
    const response = await POST(new NextRequest("http://localhost/api/intake/accelerator", {
      method: "POST",
      body: JSON.stringify({
        startupName: "Northline Robotics",
        oneLiner: "Automation systems for warehouse teams",
        problem: "Warehouse operators cannot deploy robotics fast enough.",
        solution: "Modular automation stations for mid-market logistics teams.",
        traction: "Three paid pilots across Ontario.",
        founderName: "Ada Nwosu",
        founderEmail: "ada@example.com",
        deckUrl: "https://example.com/deck.pdf",
      }),
    }));

    expect(response.status).toBe(201);
    const updateQuery = findQuery(supabase.queries, "engagements", "update");
    expect((updateQuery?.values as Record<string, unknown>).portal_state).toMatchObject({
      vertical: "accelerator",
      acceleratorDataPack: {
        startup: expect.objectContaining({
          name: "Northline Robotics",
          oneLiner: "Automation systems for warehouse teams",
          problem: "Warehouse operators cannot deploy robotics fast enough.",
        }),
        documents: expect.objectContaining({
          deck: expect.objectContaining({
            href: "https://example.com/deck.pdf",
          }),
        }),
      },
    });
    expect(findRpcCall(supabase.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "accelerator_intake_received"
    ))).toBeTruthy();
    expect(findRpcCall(supabase.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_bootstrapped"
    ))).toBeTruthy();
    expect(findRpcCall(supabase.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_ready_notification_requested"
    ))).toBeTruthy();
    await expect(response.json()).resolves.toMatchObject({
      portalSlug: "northline-robotics",
      portalToken: "share-123",
      portalUrl: "http://localhost/northline-robotics?token=share-123",
      portalReady: {
        status: "notification_requested",
        source: "accelerator_intake",
      },
    });
  });

  it("applies accelerator portal updates through packet reprojection", async () => {
    const supabase = createAcceleratorInputDb();
    requireAcceleratorWriteRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", name: "BFN Incubator" },
        user: { id: "user-1" },
      },
    });
    getTenantCrudDbMock.mockReturnValue(supabase);

    const { POST } = await import("@/app/api/accelerator/portals/[id]/update/route");
    const response = await POST(
      new NextRequest("http://localhost/api/accelerator/portals/portal-1/update", {
        method: "POST",
        body: JSON.stringify({
          patch: {
            startup: {
              oneLiner: "AI tooling for warehouse workflow orchestration",
            },
            traction: {
              summary: "Expanded from 3 to 5 active pilots.",
            },
          },
        }),
      }),
      { params: Promise.resolve({ id: "portal-1" }) },
    );

    expect(response.status).toBe(200);
    const updateQuery = findQuery(supabase.queries, "engagements", "update");
    expect((updateQuery?.values as Record<string, unknown>).portal_state).toMatchObject({
      vertical: "accelerator",
      acceleratorDataPack: {
        startup: expect.objectContaining({
          oneLiner: "AI tooling for warehouse workflow orchestration",
        }),
        traction: expect.objectContaining({
          summary: "Expanded from 3 to 5 active pilots.",
        }),
        conflictMarkers: expect.arrayContaining([
          expect.objectContaining({
            kind: "operator_override",
            canonicalPath: "venture.oneLiner",
            fieldLabel: "One Liner",
          }),
        ]),
      },
      portfolioState: expect.objectContaining({
        provenance: expect.objectContaining({
          "venture.oneLiner": expect.objectContaining({
            source: "operator_update",
            conflictFlag: "operator_override",
          }),
        }),
      }),
    });
    expect(findRpcCall(supabase.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "accelerator_portal_updated"
    ))).toBeTruthy();
    expect(requireAcceleratorWriteRequestRoleMock).toHaveBeenCalledTimes(1);
  });
});
