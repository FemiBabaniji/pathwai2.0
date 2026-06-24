import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireWorkspaceRoleMock = vi.fn();
const getWorkspaceAdminClientMock = vi.fn();
const createHospitalityPortalMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireWorkspaceRole: requireWorkspaceRoleMock,
}));

vi.mock("@/lib/workspace-membership", () => ({
  getWorkspaceAdminClient: getWorkspaceAdminClientMock,
}));

vi.mock("@/lib/hospitality/create-portal", () => ({
  createHospitalityPortal: createHospitalityPortalMock,
}));

describe("hospitality portals route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    const adminDb = {
      from(table: string) {
        if (table === "tenants") {
          return {
            select() {
              return {
                eq() {
                  return {
                    maybeSingle: async () => ({ data: { id: "tenant-1" }, error: null }),
                  };
                },
              };
            },
          };
        }

        throw new Error(`Unexpected table ${table}`);
      },
    };

    requireWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1", email: "david@example.com" },
        supabase: { tag: "scoped-db" },
        workspaceOwnerId: "owner-1",
      },
    });

    getWorkspaceAdminClientMock.mockResolvedValue(adminDb);

    createHospitalityPortalMock.mockResolvedValue({
      kind: "ok",
      portal: {
        id: "eng-1",
        slug: "meridian-labs",
        name: "Meridian Labs workspace",
        portalUrl: "http://localhost/portal/meridian-labs",
        template: {
          ref: "hospitality-corporate-v1",
          slug: "corporate",
          name: "Corporate Housing Template",
          version: 5,
        },
      },
    });
  });

  it("creates a hospitality portal from templateRef and seedData", async () => {
    const { POST } = await import("@/app/api/hospitality/portals/route");

    const response = await POST(new NextRequest("http://localhost/api/hospitality/portals", {
      method: "POST",
      body: JSON.stringify({
        templateRef: "hospitality-corporate-v1",
        name: "Meridian Labs workspace",
        seedData: {
          company: "Meridian Labs",
          contact_name: "Maya Patel",
          markets: ["Toronto", "Miami"],
        },
        client: {
          name: "Meridian Labs",
          type: "corporate",
          website: "https://meridianlabs.example",
        },
      }),
    }));

    expect(response.status).toBe(201);
    expect(createHospitalityPortalMock).toHaveBeenCalledWith(expect.objectContaining({
      db: expect.any(Object),
      tenantId: "tenant-1",
      actorId: "user-1",
      templateRef: "hospitality-corporate-v1",
      name: "Meridian Labs workspace",
      source: "hospitality_hospitality-corporate-v1_seed",
      client: expect.objectContaining({
        name: "Meridian Labs",
        type: "corporate",
        website: "https://meridianlabs.example",
      }),
      seedData: {
        company: "Meridian Labs",
        contact_name: "Maya Patel",
        markets: ["Toronto", "Miami"],
      },
    }));

    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      portal: {
        id: "eng-1",
        slug: "meridian-labs",
        name: "Meridian Labs workspace",
        template: {
          ref: "hospitality-corporate-v1",
          slug: "corporate",
          name: "Corporate Housing Template",
          version: 5,
        },
      },
    });
  });

  it("rejects missing templateRef", async () => {
    const { POST } = await import("@/app/api/hospitality/portals/route");

    const response = await POST(new NextRequest("http://localhost/api/hospitality/portals", {
      method: "POST",
      body: JSON.stringify({
        name: "Meridian Labs workspace",
      }),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: "templateRef is required",
    });
    expect(createHospitalityPortalMock).not.toHaveBeenCalled();
  });
});
