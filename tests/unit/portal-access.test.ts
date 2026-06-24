import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const getDemoAdminClientMock = vi.fn();
const loadPublishedPortalRuntimeByEngagementIdMock = vi.fn();
const optionalAuthMock = vi.fn();
const resolveTenantByHostnameMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/portal/load-published-portal-runtime", () => ({
  loadPublishedPortalRuntimeByEngagementId: loadPublishedPortalRuntimeByEngagementIdMock,
  loadPublishedHospitalityPortalRuntimeByEngagementId: loadPublishedPortalRuntimeByEngagementIdMock,
}));

vi.mock("@/lib/auth/requireAuth", () => ({
  optionalAuth: optionalAuthMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantByHostname: resolveTenantByHostnameMock,
}));

describe("portal access", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    resolveTenantByHostnameMock.mockResolvedValue(null);
    optionalAuthMock.mockResolvedValue(null);
  });

  it("preserves token access for hospitality portals", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [{
            id: "eng-2",
            slug: "advisory-room",
            name: "Advisory Room",
            tenant_id: "tenant-2",
            share_token: "share-token-2",
            share_token_expires_at: null,
            share_token_revoked_at: null,
          }],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: { runtimeFamily: "hospitality" },
      },
      error: null,
    });

    const { resolvePortalAccessBySlug } = await import("@/lib/portal/access");
    const result = await resolvePortalAccessBySlug("advisory-room", "share-token-2");

    expect(result).toMatchObject({
      ok: true,
      accessMode: "token",
      engagement: {
        id: "eng-2",
        slug: "advisory-room",
      },
    });
    expect(optionalAuthMock).not.toHaveBeenCalled();
  });
});
