import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const {
  requireAuthMock,
  getDemoAdminClientMock,
  resolveTenantBySlugMock,
  resolveTenantMembershipMock,
  ungateAcceleratorGatedFieldMock,
  revokeAcceleratorFieldAccessGateMock,
} = vi.hoisted(() => ({
  requireAuthMock: vi.fn(),
  getDemoAdminClientMock: vi.fn(),
  resolveTenantBySlugMock: vi.fn(),
  resolveTenantMembershipMock: vi.fn(),
  ungateAcceleratorGatedFieldMock: vi.fn(),
  revokeAcceleratorFieldAccessGateMock: vi.fn(),
}));

vi.mock("@/lib/auth/requireAuth", () => ({
  requireAuth: requireAuthMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantBySlug: resolveTenantBySlugMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  resolveTenantMembership: resolveTenantMembershipMock,
}));

vi.mock("@/lib/accelerator/records/service", () => ({
  revokeAcceleratorFieldAccessGate: revokeAcceleratorFieldAccessGateMock,
}));

vi.mock("@/lib/accelerator/gated-fields", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/gated-fields")>("@/lib/accelerator/gated-fields");
  return {
    ...actual,
    ungateAcceleratorGatedField: ungateAcceleratorGatedFieldMock,
  };
});

describe("admin accelerator gated fields ungate route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    requireAuthMock.mockResolvedValue({
      success: true,
      context: {
        user: {
          id: "user-1",
          email: "admin@example.com",
        },
      },
    });
    resolveTenantBySlugMock.mockResolvedValue({
      id: "tenant-1",
      slug: "bfn-uoft",
      name: "BFN UofT",
    });
    resolveTenantMembershipMock.mockResolvedValue({
      tenantRole: "admin",
      isPlatformAdmin: false,
    });
    ungateAcceleratorGatedFieldMock.mockResolvedValue({
      ungatedAt: "2026-05-13T14:00:00.000Z",
      eventId: "evt-1",
      row: {
        provenanceId: "portal-1:networkIntent.openTo",
        portalId: "portal-1",
        canonicalPath: "networkIntent.openTo",
        requiredScopes: ["operator:internal_notes"],
        gatedAt: "2026-05-11T11:00:00.000Z",
        lastValueHash: "hash-1",
      },
    });
    revokeAcceleratorFieldAccessGateMock.mockResolvedValue({
      tenantId: "tenant-1",
      fieldPath: "networkIntent.openTo",
      processedCount: 1,
      revokedCount: 1,
      skippedCount: 0,
      operations: [{
        portalId: "portal-1",
        founderId: "founder-1",
        ventureId: "venture-1",
        accessGateId: "gate-1",
        restored: true,
      }],
    });
  });

  it("ungates the provenance row, records a scope audit row, and revokes the canonical field gate", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            tenant_id: "tenant-1",
          },
          error: null,
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            slug: "bfn-uoft",
          },
          error: null,
        };
      }

      if (state.table === "accelerator_user_field_scope_grant_audit_events" && state.action === "insert") {
        return {
          data: null,
          error: null,
        };
      }

      if (state.table === "admin_audit_events" && state.action === "insert") {
        return {
          data: null,
          error: null,
        };
      }

      return { data: null, error: null };
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/gated-fields/[provenanceId]/ungate/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/gated-fields/portal-1:networkIntent.openTo/ungate", {
      method: "POST",
      body: JSON.stringify({
        reason: "Policy changed for this cohort.",
        ttlMs: 3600000,
      }),
    }), {
      params: Promise.resolve({
        provenanceId: "portal-1:networkIntent.openTo",
      }),
    });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(ungateAcceleratorGatedFieldMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      portalId: "portal-1",
      canonicalPath: "networkIntent.openTo",
      reason: "Policy changed for this cohort.",
    }));
    expect(revokeAcceleratorFieldAccessGateMock).toHaveBeenCalledWith({
      db,
      tenantId: "tenant-1",
      fieldPath: "networkIntent.openTo",
      portalId: "portal-1",
      actorId: "user-1",
      actorType: "operator",
      reason: "Policy changed for this cohort.",
    });
    expect(json).toMatchObject({
      ok: true,
      provenanceId: "portal-1:networkIntent.openTo",
      portalId: "portal-1",
      canonicalPath: "networkIntent.openTo",
      ungatedAt: "2026-05-13T14:00:00.000Z",
    });

    const scopeAuditInsert = findQuery(db.queries, "accelerator_user_field_scope_grant_audit_events", "insert");
    expect(scopeAuditInsert?.values).toEqual([
      expect.objectContaining({
        tenant_id: "tenant-1",
        actor_user_id: "user-1",
        subject_user_id: "user-1",
        scope: "operator:internal_notes",
        event_kind: "granted",
      }),
    ]);

    const auditInsert = findQuery(db.queries, "admin_audit_events", "insert");
    expect(auditInsert?.values).toEqual(expect.objectContaining({
      action: "accelerator_gated_field_ungated",
      target_tenant_id: "tenant-1",
      target_engagement_id: "portal-1",
      reason: "Policy changed for this cohort.",
    }));
  }, 10000);
});
