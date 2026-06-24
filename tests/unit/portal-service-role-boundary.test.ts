import { readFile } from "node:fs/promises";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getDemoAdminClientMock = vi.fn();
const resolvePublicPortalBoundaryBySlugMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  asAdminDb: (value: unknown) => value,
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/portal/public-boundary", () => ({
  resolvePublicPortalBoundaryBySlug: resolvePublicPortalBoundaryBySlugMock,
}));

const portalBoundaryEntryFiles = [
  "src/lib/portal/access.ts",
  "src/lib/portal/accelerator-access.ts",
  "src/lib/accelerator/public-api.ts",
  "src/lib/immigration/public-api.ts",
  "src/app/portal/[slug]/page.tsx",
  "src/app/t/portal/[slug]/page.tsx",
  "src/app/i/portal/[slug]/page.tsx",
  "src/app/portal/[slug]/mentors/page.tsx",
  "src/app/t/portal/[slug]/mentors/page.tsx",
  "src/app/i/portal/[slug]/mentors/page.tsx",
  "src/app/api/portal/[slug]/route.ts",
  "src/app/api/portal/[slug]/access/route.ts",
  "src/app/api/portal/[slug]/assistant/route.ts",
  "src/app/api/portal/[slug]/booking/route.ts",
  "src/app/api/portal/[slug]/context/route.ts",
  "src/app/api/portal/[slug]/payment-link/route.ts",
  "src/app/api/portal/[slug]/payment-confirm/route.ts",
  "src/app/api/portal/[slug]/signature/route.ts",
  "src/app/api/portal/[slug]/signature-link/route.ts",
  "src/app/api/portal/[slug]/upload/route.ts",
  "src/app/api/portal/[slug]/rooms/[roomKey]/route.ts",
  "src/lib/public-runtime/accelerator/documents/access-route.ts",
  "src/lib/public-runtime/accelerator/documents/delete-route.ts",
  "src/lib/public-runtime/accelerator/documents/process-route.ts",
  "src/lib/public-runtime/accelerator/documents/upload-route.ts",
  "src/lib/public-runtime/accelerator/claim-route.ts",
  "src/lib/public-runtime/accelerator/founder-profile-route.ts",
  "src/lib/public-runtime/accelerator/questionnaire-route.ts",
  "src/app/api/t/portal/[slug]/discord/link/route.ts",
  "src/app/api/t/portal/[slug]/discord/unlink/route.ts",
  "src/app/api/t/portal/[slug]/founder-network/feedback/route.ts",
  "src/app/api/t/portal/[slug]/founder-network/route.ts",
  "src/app/api/t/portal/[slug]/founder-profile/ai-note/route.ts",
  "src/app/api/t/portal/[slug]/founder-profile/proposals/route.ts",
  "src/app/api/t/portal/[slug]/founder-profile/route.ts",
  "src/app/api/t/portal/[slug]/mentors/route.ts",
  "src/lib/public-runtime/immigration/documents/access-route.ts",
  "src/lib/public-runtime/immigration/documents/delete-route.ts",
  "src/lib/public-runtime/immigration/documents/process-route.ts",
  "src/lib/public-runtime/immigration/documents/upload-route.ts",
  "src/lib/public-runtime/immigration/claim-route.ts",
  "src/lib/public-runtime/immigration/founder-profile-route.ts",
  "src/lib/public-runtime/immigration/questionnaire-route.ts",
  "src/app/api/i/portal/[slug]/discord/link/route.ts",
  "src/app/api/i/portal/[slug]/discord/unlink/route.ts",
  "src/app/api/i/portal/[slug]/founder-network/feedback/route.ts",
  "src/app/api/i/portal/[slug]/founder-network/route.ts",
  "src/app/api/i/portal/[slug]/founder-profile/ai-note/route.ts",
  "src/app/api/i/portal/[slug]/founder-profile/proposals/route.ts",
  "src/app/api/i/portal/[slug]/founder-profile/route.ts",
  "src/app/api/i/portal/[slug]/mentors/route.ts",
  "src/app/api/portal/owner/[slug]/route.ts",
  "src/app/api/portal/owner/upload/route.ts",
  "src/lib/portal/accelerator-discord-callback.ts",
];

const ordinaryPublicHandlerFiles = [
  "src/lib/public-runtime/accelerator/read-route.ts",
  "src/lib/public-runtime/accelerator/access-route.ts",
  "src/lib/public-runtime/accelerator/assistant-route.ts",
  "src/lib/public-runtime/accelerator/claim-route.ts",
  "src/lib/public-runtime/accelerator/founder-profile-route.ts",
  "src/lib/public-runtime/accelerator/questionnaire-route.ts",
  "src/lib/public-runtime/accelerator/documents/access-route.ts",
  "src/lib/public-runtime/accelerator/documents/delete-route.ts",
  "src/lib/public-runtime/accelerator/documents/process-route.ts",
  "src/lib/public-runtime/accelerator/documents/upload-route.ts",
  "src/lib/public-runtime/immigration/read-route.ts",
  "src/lib/public-runtime/immigration/access-route.ts",
  "src/lib/public-runtime/immigration/assistant-route.ts",
  "src/lib/public-runtime/immigration/claim-route.ts",
  "src/lib/public-runtime/immigration/founder-profile-route.ts",
  "src/lib/public-runtime/immigration/questionnaire-route.ts",
  "src/lib/public-runtime/immigration/documents/access-route.ts",
  "src/lib/public-runtime/immigration/documents/delete-route.ts",
  "src/lib/public-runtime/immigration/documents/process-route.ts",
  "src/lib/public-runtime/immigration/documents/upload-route.ts",
  "src/lib/public-runtime/hospitality/read-route.ts",
  "src/lib/public-runtime/hospitality/access-route.ts",
  "src/lib/public-runtime/hospitality/assistant-route.ts",
  "src/lib/public-runtime/hospitality/claim-route.ts",
  "src/app/api/portal/[slug]/booking/route.ts",
  "src/app/api/portal/[slug]/context/route.ts",
  "src/app/api/portal/[slug]/upload/route.ts",
] as const;

describe("portal service-role boundary", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("returns a config error when the portal service-role bridge is unavailable", async () => {
    getDemoAdminClientMock.mockReturnValue(null);
    const { resolvePublicPortalBoundaryBySlugWithServiceRole } = await import("@/lib/portal/service-role-boundary");

    await expect(resolvePublicPortalBoundaryBySlugWithServiceRole({
      slug: "atlas-health",
      token: "share-token-1",
    })).resolves.toEqual({
      ok: false,
      status: 500,
      error: "Database not configured",
    });
  });

  it("delegates runtime boundary lookup through the centralized portal bridge", async () => {
    const db = { from: vi.fn() };
    getDemoAdminClientMock.mockReturnValue(db);
    resolvePublicPortalBoundaryBySlugMock.mockResolvedValue({
      ok: true,
      descriptor: { runtimeFamily: "accelerator" },
      engagementId: "eng-1",
      tenantId: "tenant-1",
      canonicalPagePath: "/t/portal/atlas-health",
      canonicalApiPath: "/api/t/portal/atlas-health",
    });
    const { resolvePublicPortalBoundaryBySlugWithServiceRole } = await import("@/lib/portal/service-role-boundary");

    const result = await resolvePublicPortalBoundaryBySlugWithServiceRole({
      slug: "atlas-health",
      inviteToken: "invite-1",
      hostname: "atlas.example.com",
    });

    expect(result).toEqual({
      ok: true,
      descriptor: { runtimeFamily: "accelerator" },
      engagementId: "eng-1",
      tenantId: "tenant-1",
      canonicalPagePath: "/t/portal/atlas-health",
      canonicalApiPath: "/api/t/portal/atlas-health",
    });
    expect(resolvePublicPortalBoundaryBySlugMock).toHaveBeenCalledWith({
      db,
      slug: "atlas-health",
      token: undefined,
      inviteToken: "invite-1",
      hostname: "atlas.example.com",
    });
  });

  it.each(portalBoundaryEntryFiles)(
    "keeps %s off direct supabase admin imports",
    async (relativePath) => {
      const source = await readFile(path.join(process.cwd(), relativePath), "utf8");
      expect(source).not.toContain('from "@/lib/supabase/admin"');
    },
  );

  it.each(ordinaryPublicHandlerFiles)(
    "keeps %s off direct portal service-role access at the handler edge",
    async (relativePath) => {
      const source = await readFile(path.join(process.cwd(), relativePath), "utf8");
      expect(source).not.toContain("getPortalServiceRoleDb(");
    },
  );
});
