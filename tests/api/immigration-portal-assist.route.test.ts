import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireTenantRequestRoleMock,
  getTenantCrudDbMock,
  loadTenantPortalMock,
  resolveImmigrationPortalAssistSuggestionsMock,
  recordImmigrationPortalAssistAcceptanceMock,
} = vi.hoisted(() => ({
  requireTenantRequestRoleMock: vi.fn(),
  getTenantCrudDbMock: vi.fn(),
  loadTenantPortalMock: vi.fn(),
  resolveImmigrationPortalAssistSuggestionsMock: vi.fn(),
  recordImmigrationPortalAssistAcceptanceMock: vi.fn(),
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
  loadTenantPortal: loadTenantPortalMock,
}));

vi.mock("@/lib/immigration/portal-assist/service", () => ({
  resolveImmigrationPortalAssistSuggestions: resolveImmigrationPortalAssistSuggestionsMock,
  recordImmigrationPortalAssistAcceptance: recordImmigrationPortalAssistAcceptanceMock,
}));

describe("immigration portal assist routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", slug: "maple", name: "Maple Pathway" },
        user: { id: "user-1", email: "sarah@example.com" },
      },
    });
    getTenantCrudDbMock.mockReturnValue({ ok: true });
    loadTenantPortalMock.mockResolvedValue({
      id: "portal-1",
      tenant_id: "tenant-1",
    });
  });

  it("resolves portal assist suggestions for a portal page", async () => {
    resolveImmigrationPortalAssistSuggestionsMock.mockResolvedValue({
      sessionId: "session-1",
      portal: {
        id: "portal-1",
        matterId: "matter-1",
        displayName: "Priya Sharma PR File",
        clientName: "Priya Sharma",
        fileNumber: "MP-2026-0418",
      },
      suggestions: [],
      unmatchedFields: [],
    });

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/portal-assist/resolve/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/portal-assist/resolve", {
      method: "POST",
      body: JSON.stringify({
        portalKey: "ircc-pr-rep",
        pageSignature: "personal-details-v3",
        fields: [
          {
            fieldKey: "input-fname",
            label: "Family name",
            type: "text",
          },
        ],
      }),
    }), {
      params: Promise.resolve({ portalId: "portal-1" }),
    });

    expect(response.status).toBe(200);
    expect(resolveImmigrationPortalAssistSuggestionsMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      portalKey: "ircc-pr-rep",
      pageSignature: "personal-details-v3",
    }));
  });

  it("records an accepted suggestion for audit and learning", async () => {
    recordImmigrationPortalAssistAcceptanceMock.mockResolvedValue({
      eventId: "event-1",
      mappingUpdated: true,
    });

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/portal-assist/acceptance/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/portal-assist/acceptance", {
      method: "POST",
      body: JSON.stringify({
        sessionId: "session-1",
        fieldKey: "input-fname",
        modification: "accepted",
      }),
    }), {
      params: Promise.resolve({ portalId: "portal-1" }),
    });

    expect(response.status).toBe(200);
    expect(recordImmigrationPortalAssistAcceptanceMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      sessionId: "session-1",
      fieldKey: "input-fname",
      modification: "accepted",
    }));
  });
});
