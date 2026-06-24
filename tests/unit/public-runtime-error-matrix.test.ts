import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  PUBLIC_PORTAL_ERROR_MATRIX,
  buildWrongFamilyPublicPortalFailure,
  resolvePublicPortalPageFamilyRedirectPath,
} from "@/lib/public-runtime/shared/error-matrix";
import { renderPublicRuntimeErrorMatrixMarkdown } from "@/lib/public-runtime/shared/error-matrix-markdown";

const resolvePublicPortalBoundaryBySlugMock = vi.fn();

vi.mock("@/lib/portal/public-boundary", () => ({
  resolvePublicPortalBoundaryBySlug: resolvePublicPortalBoundaryBySlugMock,
}));

describe("public runtime error matrix", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("keeps the human-facing error matrix doc synced to the source of truth", () => {
    const docPath = path.join(process.cwd(), "docs/architecture/PUBLIC_RUNTIME_ERROR_MATRIX.md");
    const actual = fs.readFileSync(docPath, "utf8");

    expect(actual).toBe(renderPublicRuntimeErrorMatrixMarkdown());
  });

  it("pins the canonical runtime error classes", () => {
    expect(PUBLIC_PORTAL_ERROR_MATRIX).toEqual([
      expect.objectContaining({
        id: "wrong_family_page_request",
        surface: "page",
        behavior: "redirect",
        statusCode: 307,
      }),
      expect.objectContaining({
        id: "wrong_family_api_request",
        surface: "api",
        behavior: "reject",
        statusCode: 409,
      }),
      expect.objectContaining({
        id: "missing_or_invalid_portal",
        behavior: "not_found",
        statusCode: 404,
      }),
      expect.objectContaining({
        id: "retired_legacy_route",
        behavior: "gone",
        statusCode: 410,
      }),
    ]);
  });

  it("preserves the current page subpath when redirecting to the canonical family", () => {
    const redirectPath = resolvePublicPortalPageFamilyRedirectPath({
      boundary: {
        ok: true,
        descriptor: {
          runtimeFamily: "immigration",
          tenantProvisioningType: "immigration_workspace",
          tenantVertical: "immigration",
          productPresetKey: "immigration_workspace_accelerator_v1",
          publicRouteStyle: "default_host",
          securityProfile: "sensitive_documents",
          canonicalPageBase: "/i/portal",
          canonicalApiBase: "/api/i/portal",
        },
        engagementId: "eng-1",
        tenantId: "tenant-1",
        canonicalPagePath: "/i/portal/maple?invite=invite-1",
        canonicalApiPath: "/api/i/portal/maple?invite=invite-1",
        metrics: {
          engagementLookupMs: 0,
          descriptorResolutionMs: 0,
          totalMs: 0,
          descriptorResolutionCount: 1,
        },
      },
      expectedRuntimeFamily: "accelerator",
      pathname: "/t/portal/maple/mentors",
      slug: "maple",
      invite: "invite-1",
    });

    expect(redirectPath).toBe("/i/portal/maple/mentors?invite=invite-1");
  });

  it("builds wrong-family api failures with the canonical family namespace and current action path", () => {
    const failure = buildWrongFamilyPublicPortalFailure({
      expectedRuntimeFamily: "hospitality",
      actualRuntimeFamily: "accelerator",
      pathname: "/api/portal/atlas-health/rooms/overview",
      slug: "atlas-health",
      token: "share-token-1",
    });

    expect(failure).toEqual({
      status: 409,
      code: "wrong_runtime_family",
      error: "This endpoint only serves hospitality portals.",
      runtimeFamily: "accelerator",
      canonicalPagePath: "/t/portal/atlas-health?token=share-token-1",
      canonicalApiPath: "/api/t/portal/atlas-health/rooms/overview?token=share-token-1",
    });
  });

  it("makes the shared api runtime guard reject wrong-family requests with the canonical action path", async () => {
    resolvePublicPortalBoundaryBySlugMock.mockResolvedValue({
      ok: true,
      descriptor: {
        runtimeFamily: "immigration",
        tenantProvisioningType: "immigration_workspace",
        tenantVertical: "immigration",
        productPresetKey: "immigration_workspace",
        publicRouteStyle: "default_host",
        securityProfile: "sensitive_documents",
        canonicalPageBase: "/i/portal",
        canonicalApiBase: "/api/i/portal",
      },
      engagementId: "eng-1",
      tenantId: "tenant-1",
      canonicalPagePath: "/i/portal/maple",
      canonicalApiPath: "/api/i/portal/maple",
    });

    const { guardPortalRouteRuntimeFamily } = await import("@/lib/portal/public-route-guard");
    const response = await guardPortalRouteRuntimeFamily({
      db: { from: vi.fn() } as never,
      request: new NextRequest("http://localhost/api/portal/maple/claim?token=share-token-1"),
      slug: "maple",
      token: "share-token-1",
      expectedRuntimeFamily: "hospitality",
      errorMessage: "This claim endpoint only serves hospitality portals.",
    });

    expect(response).not.toBeNull();
    await expect(response?.json()).resolves.toEqual({
      error: "This claim endpoint only serves hospitality portals.",
      runtimeFamily: "immigration",
      canonicalPagePath: "/i/portal/maple?token=share-token-1",
      canonicalApiPath: "/api/i/portal/maple/claim?token=share-token-1",
    });
    expect(response?.status).toBe(409);
  });
});
