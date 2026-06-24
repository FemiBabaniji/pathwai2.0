import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const getDemoAdminClientMock = vi.fn();
const createHospitalityPortalMock = vi.fn();
const resolveTenantBySlugMock = vi.fn();
const resolveTenantByHostnameMock = vi.fn();
const resolveTenantPrimaryUserIdMock = vi.fn();
const getHostnameFromRequestMock = vi.fn();
const recordSlotValueMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/hospitality/create-portal", () => ({
  createHospitalityPortal: createHospitalityPortalMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  getHostnameFromRequest: getHostnameFromRequestMock,
  resolveTenantBySlug: resolveTenantBySlugMock,
  resolveTenantByHostname: resolveTenantByHostnameMock,
  resolveTenantPrimaryUserId: resolveTenantPrimaryUserIdMock,
}));

vi.mock("@/lib/ledger/server", () => ({
  recordSlotValue: recordSlotValueMock,
}));

function buildPayload(overrides: Record<string, unknown> = {}) {
  return {
    tenantSlug: "thehospitalitybrand",
    "owner.name": "Jane Doe",
    "owner.email": "jane@example.com",
    "owner.entity_type": "individual",
    "owner.decision_role": "sole",
    "property.count": 1,
    "property.type": "condo",
    "property.markets": ["Toronto, ON"],
    "property.tier": "premium",
    "property.value_band": "500k-2m",
    "ops.model": "self_managed",
    "ops.pain_points": ["pricing"],
    "goals.primary_outcome": "maximize_revenue",
    "goals.personal_use_weeks": 2,
    "goals.involvement_level": "monthly_reports",
    "goals.timeline": "30d",
    "qual.exclusivity_ok": true,
    "qual.previous_operator_experience": "none",
    "context.source": "direct",
    "context.research_depth": "ready_to_decide",
    ...overrides,
  };
}

describe("owner intake route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_observation_sources" && state.action === "insert") {
        return { data: { id: "source-1" }, error: null };
      }

      if (state.table === "consent_grants" && state.action === "insert") {
        return { data: { id: "consent-1" }, error: null };
      }

      if (state.table === "raw_observations" && state.action === "insert") {
        return { data: { id: "observation-1" }, error: null };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    resolveTenantBySlugMock.mockResolvedValue({
      id: "tenant-1",
      slug: "thehospitalitybrand",
      name: "The Hospitality Brand",
      ownerUserId: "user-1",
      status: "active",
      hostname: "thehospitalitybrand.coarray.com",
      domainKind: "subdomain",
      isPrimary: true,
    });
    resolveTenantByHostnameMock.mockResolvedValue(null);
    resolveTenantPrimaryUserIdMock.mockResolvedValue("user-1");
    getHostnameFromRequestMock.mockReturnValue("localhost");
    createHospitalityPortalMock.mockResolvedValue({
      kind: "ok",
      portal: {
        id: "eng-1",
        slug: "jane-doe-owner-workspace",
        name: "Jane Doe owner workspace",
        portalUrl: "https://app.coarray.test/portal/jane-doe-owner-workspace?token=share-123",
        shareToken: "share-123",
        template: {
          ref: "owner",
          slug: "owner",
          name: "Owner Template",
          version: 1,
        },
      },
    });
    recordSlotValueMock.mockResolvedValue(undefined);
  });

  it("creates a real engagement and returns the canonical live portal URL", async () => {
    const { POST } = await import("@/app/api/intake/owner/route");

    const response = await POST(new NextRequest("http://localhost/api/intake/owner", {
      method: "POST",
      body: JSON.stringify(buildPayload()),
    }));

    expect(response.status).toBe(201);
    expect(resolveTenantBySlugMock).toHaveBeenCalledWith("thehospitalitybrand");
    expect(createHospitalityPortalMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      actorId: "user-1",
      templateRef: "owner",
      source: "coarray_owner_intake",
    }));
    expect(recordSlotValueMock).toHaveBeenCalled();

    await expect(response.json()).resolves.toMatchObject({
      engagementId: "eng-1",
      portalSlug: "jane-doe-owner-workspace",
      portalToken: "share-123",
      portalUrl: "/portal/jane-doe-owner-workspace?token=share-123",
      observationId: "observation-1",
    });

    const db = getDemoAdminClientMock.mock.results[0]?.value as ReturnType<typeof createSupabaseMock>;
    expect(findQuery(db.queries, "raw_observations", "insert")).toBeTruthy();
  });

  it("fails truthfully when the intake path is not provisioned for a tenant", async () => {
    resolveTenantBySlugMock.mockResolvedValue(null);

    const { POST } = await import("@/app/api/intake/owner/route");
    const response = await POST(new NextRequest("http://localhost/api/intake/owner", {
      method: "POST",
      body: JSON.stringify(buildPayload()),
    }));

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      code: "tenant_not_found",
    });
    expect(createHospitalityPortalMock).not.toHaveBeenCalled();
  });

  it("uses hostname resolution when no tenant slug is provided", async () => {
    getHostnameFromRequestMock.mockReturnValue("owners.thehospitalitybrand.com");
    resolveTenantByHostnameMock.mockResolvedValue({
      id: "tenant-1",
      slug: "thehospitalitybrand",
      name: "The Hospitality Brand",
      ownerUserId: "user-1",
      status: "active",
      hostname: "owners.thehospitalitybrand.com",
      domainKind: "custom",
      isPrimary: true,
    });

    const { tenantSlug: _tenantSlug, ...payload } = buildPayload();

    const { POST } = await import("@/app/api/intake/owner/route");
    const response = await POST(new NextRequest("https://owners.thehospitalitybrand.com/api/intake/owner", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        host: "owners.thehospitalitybrand.com",
      },
    }));

    expect(response.status).toBe(201);
    expect(resolveTenantBySlugMock).not.toHaveBeenCalled();
    expect(resolveTenantByHostnameMock).toHaveBeenCalled();
  });

  it("fails truthfully when the tenant reviewer is not configured", async () => {
    resolveTenantPrimaryUserIdMock.mockResolvedValue(null);

    const { POST } = await import("@/app/api/intake/owner/route");
    const response = await POST(new NextRequest("http://localhost/api/intake/owner", {
      method: "POST",
      body: JSON.stringify(buildPayload()),
    }));

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      code: "tenant_reviewer_unconfigured",
    });
    expect(createHospitalityPortalMock).not.toHaveBeenCalled();
  });
});
