import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  createClientMock,
  getPortalServiceRoleDbMock,
  loadFounderPortalEditingSessionMock,
  listFounderVisibleAcceleratorGatedFieldsMock,
} = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  getPortalServiceRoleDbMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  listFounderVisibleAcceleratorGatedFieldsMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/portal/service-role-boundary", () => ({
  getPortalServiceRoleDb: getPortalServiceRoleDbMock,
}));

vi.mock("@/lib/accelerator/founder-portal-session", () => ({
  loadFounderPortalEditingSession: loadFounderPortalEditingSessionMock,
}));

vi.mock("@/lib/accelerator/gated-fields", () => ({
  listFounderVisibleAcceleratorGatedFields: listFounderVisibleAcceleratorGatedFieldsMock,
}));

describe("portal my gated fields route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    getPortalServiceRoleDbMock.mockReturnValue({});
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "founder@example.com",
            },
          },
          error: null,
        }),
      },
    });
  });

  it("returns the founder's own gated values and reasons", async () => {
    listFounderVisibleAcceleratorGatedFieldsMock.mockReturnValue([
      {
        provenanceId: "portal-1:networkIntent.openTo",
        portalId: "portal-1",
        canonicalPath: "networkIntent.openTo",
        requiredScopes: ["operator:internal_notes"],
        reason: "Operator marked this as legal-disclosure.",
        gatedAt: "2026-05-11T11:00:00.000Z",
        lastValueHash: "hash-1",
        value: "Clinic operators",
      },
    ]);
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        canEdit: true,
        savedToAccount: true,
        emailMatchesFounder: true,
        reason: null,
        context: {
          portal: {
            id: "portal-1",
          },
          snapshot: {
            portfolioState: {},
          },
        },
      },
    });

    const { GET } = await import("@/app/api/t/portal/[slug]/my-gated-fields/route");
    const response = await GET(
      new NextRequest("http://localhost/api/t/portal/sora-health/my-gated-fields?token=share-1"),
      { params: Promise.resolve({ slug: "sora-health" }) },
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.fields).toEqual([
      expect.objectContaining({
        provenanceId: "portal-1:networkIntent.openTo",
        canonicalPath: "networkIntent.openTo",
        value: "Clinic operators",
        reason: "Operator marked this as legal-disclosure.",
      }),
    ]);
  });

  it("rejects operator access that is not the founder's own claimed portal account", async () => {
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        canEdit: true,
        savedToAccount: false,
        emailMatchesFounder: false,
        reason: "Only the portal owner account can edit this profile.",
        context: {
          portal: {
            id: "portal-1",
          },
          snapshot: {
            portfolioState: null,
          },
        },
      },
    });

    const { GET } = await import("@/app/api/t/portal/[slug]/my-gated-fields/route");
    const response = await GET(
      new NextRequest("http://localhost/api/t/portal/sora-health/my-gated-fields?token=share-1"),
      { params: Promise.resolve({ slug: "sora-health" }) },
    );

    expect(response.status).toBe(403);
  });
});
