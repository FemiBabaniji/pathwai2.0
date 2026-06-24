import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loggerInfoMock = vi.fn();
const getLoggerMock = vi.fn(() => ({
  info: loggerInfoMock,
}));
const updateObservabilityContextMock = vi.fn();

vi.mock("@/lib/observability/logger", () => ({
  getLogger: getLoggerMock,
  updateObservabilityContext: updateObservabilityContextMock,
}));

describe("public runtime observability", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NODE_ENV", "development");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("updates structured context and logs the standard public runtime fields", async () => {
    const {
      PUBLIC_PORTAL_OBSERVABILITY_DIMENSIONS,
      recordPublicPortalObservabilityEvent,
    } = await import("@/lib/public-runtime/shared/observability");

    recordPublicPortalObservabilityEvent({
      event: "public_portal_family_redirect",
      message: "Redirected to canonical family path",
      pathname: "/portal/maple/mentors",
      routeFamily: "hospitality",
      runtimeFamily: "immigration",
      tenantId: "tenant-1",
      portalId: "portal-1",
      actorId: "user-1",
      resourceId: "resource-1",
      portalSlug: "maple",
      canonicalPath: "/i/portal/maple/mentors",
      canonicalApiPath: "/api/i/portal/maple/mentors",
      statusCode: 307,
      detail: "legacy link",
    });

    expect(PUBLIC_PORTAL_OBSERVABILITY_DIMENSIONS).toEqual([
      "runtimeFamily",
      "tenantId",
      "portalId",
      "actorId",
      "resourceId",
      "routeFamily",
      "canonicalPath",
    ]);
    expect(updateObservabilityContextMock).toHaveBeenCalledWith({
      tenantId: "tenant-1",
      runtimeFamily: "immigration",
      routeFamily: "hospitality",
      portalId: "portal-1",
      actorId: "user-1",
      resourceId: "resource-1",
      canonicalPath: "/i/portal/maple/mentors",
    });
    expect(getLoggerMock).toHaveBeenCalledWith({
      component: "public-runtime.boundary",
      routeFamily: "hospitality",
      runtimeFamily: "immigration",
      tenantId: "tenant-1",
      portalId: "portal-1",
      actorId: "user-1",
      resourceId: "resource-1",
      canonicalPath: "/i/portal/maple/mentors",
    });
    expect(loggerInfoMock).toHaveBeenCalledWith({
      event: "public_portal_family_redirect",
      pathname: "/portal/maple/mentors",
      routeFamily: "hospitality",
      runtimeFamily: "immigration",
      tenantId: "tenant-1",
      portalId: "portal-1",
      actorId: "user-1",
      resourceId: "resource-1",
      portalSlug: "maple",
      canonicalPath: "/i/portal/maple/mentors",
      canonicalApiPath: "/api/i/portal/maple/mentors",
      statusCode: 307,
      accessMode: null,
      detail: "legacy link",
      reason: null,
      boundaryResolutionMs: null,
      descriptorResolutionMs: null,
      descriptorResolutionCount: null,
      telemetryKey: null,
      legacySeamId: null,
    }, "Redirected to canonical family path");
  });

  it("infers route family from pathname when the caller omits it", async () => {
    const { recordPublicPortalObservabilityEvent } = await import("@/lib/public-runtime/shared/observability");

    recordPublicPortalObservabilityEvent({
      event: "public_portal_access_resolved",
      message: "Resolved access request",
      pathname: "/api/i/portal/maple/access",
      runtimeFamily: "immigration",
      tenantId: "tenant-2",
      portalId: "portal-2",
      actorId: "user-2",
      resourceId: "resource-2",
      portalSlug: "maple",
      canonicalPath: "/i/portal/maple?invite=test-invite",
      canonicalApiPath: "/api/i/portal/maple/access?invite=test-invite",
      statusCode: 200,
      accessMode: "participant",
    });

    expect(updateObservabilityContextMock).toHaveBeenLastCalledWith({
      tenantId: "tenant-2",
      runtimeFamily: "immigration",
      routeFamily: "immigration",
      portalId: "portal-2",
      actorId: "user-2",
      resourceId: "resource-2",
      canonicalPath: "/i/portal/maple?invite=test-invite",
    });
    expect(getLoggerMock).toHaveBeenLastCalledWith({
      component: "public-runtime.boundary",
      routeFamily: "immigration",
      runtimeFamily: "immigration",
      tenantId: "tenant-2",
      portalId: "portal-2",
      actorId: "user-2",
      resourceId: "resource-2",
      canonicalPath: "/i/portal/maple?invite=test-invite",
    });
  });
});
