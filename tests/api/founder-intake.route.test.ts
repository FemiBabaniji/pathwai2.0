import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery, findRpcCall } from "../helpers/supabase";

const getDemoAdminClientMock = vi.fn();
const resolveTenantBySlugMock = vi.fn();
const resolveTenantByHostnameMock = vi.fn();
const resolveTenantPrimaryUserIdMock = vi.fn();
const getHostnameFromRequestMock = vi.fn();
const createTenantPortalMock = vi.fn();
const buildPortalUrlMock = vi.fn();
const loadPublishedAcceleratorTemplateRowForTenantMock = vi.fn();
const loadTenantVerticalMock = vi.fn();
const loadAcceleratorPortalContextMock = vi.fn();
const buildUpdatedAcceleratorPortalStateMock = vi.fn();
const loadAcceleratorAdminSettingsForTenantMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  getHostnameFromRequest: getHostnameFromRequestMock,
  resolveTenantBySlug: resolveTenantBySlugMock,
  resolveTenantByHostname: resolveTenantByHostnameMock,
  resolveTenantPrimaryUserId: resolveTenantPrimaryUserIdMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  createTenantPortal: createTenantPortalMock,
  buildPortalUrl: buildPortalUrlMock,
}));

vi.mock("@/lib/accelerator/template-assistant/service", () => ({
  loadPublishedAcceleratorTemplateRowForTenant: loadPublishedAcceleratorTemplateRowForTenantMock,
  loadTenantVertical: loadTenantVerticalMock,
}));

vi.mock("@/lib/tenant/load-tenant-vertical", () => ({
  loadTenantVertical: loadTenantVerticalMock,
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  loadAcceleratorPortalContext: loadAcceleratorPortalContextMock,
  buildUpdatedAcceleratorPortalState: buildUpdatedAcceleratorPortalStateMock,
}));

vi.mock("@/lib/accelerator/admin-settings", () => ({
  loadAcceleratorAdminSettingsForTenant: loadAcceleratorAdminSettingsForTenantMock,
}));

function buildPayload(overrides: Record<string, unknown> = {}) {
  return {
    tenantSlug: "bfn-uoft",
    firstName: "Naomi",
    lastName: "Clarke",
    email: "naomi@example.com",
    contactPhoneNumber: "+1 416 555 0188",
    mailingAddress: "123 College St, Toronto, ON",
    cohortAcceptedInto: "BFN Cohort Spring 2026",
    uoftStudentNumberAndAffiliation: "100123456 · Rotman Commerce",
    founderBio: "Former nurse turned founder building accessible care.",
    founderStrengths: "Community building\nCustomer discovery",
    founderGrowthAreas: "Financial modelling\nCold outreach",
    startupName: "Sora Health",
    startupStage: "MVP",
    industryAffiliation: "FemTech\nHealth & Wellness",
    incorporated: "yes",
    startupMailingAddress: "Toronto, Ontario",
    companyVisionMission: "Close health equity gaps with culturally competent care.",
    companyBioElevatorPitch: "A period care subscription platform designed for Black and Brown women.",
    businessModel: "Subscription revenue from curated period care plans.",
    externalFunding: "Pre-revenue and bootstrapped",
    revenueStatus: "Pre-revenue",
    topGoals: "Launch waitlist\nFirst 50 subscribers\nSeed round prep",
    milestones: "Jun 2025\nAug 2025\nOct 2025",
    challenges: "Need stronger customer acquisition loops.",
    supportRanking: ["Marketing/Branding/PR", "Financial Planning/Fundraising", "Pitching/Storytelling"],
    biggestHurdle: "Unsure how to acquire the first 50 paying customers.",
    supportQuestions: "How should we structure early GTM?\nWhich channels are best for initial traction?",
    technicalSupportNeeded: "no",
    mentorExpertiseNeeded: "Consumer subscription\nHealthcare partnerships",
    learningPreference: "Warm introductions and tactical operator sessions.",
    resourceGaps: "Need investor-ready financial model templates.",
    legalCounselStatus: "no",
    legalSupportType: "Incorporation and commercial terms review.",
    expertiseAreas: "Brand storytelling\nCustomer interviews",
    peerAdviceTopics: "Community-led growth\nLanding page design",
    giveHelpStyle: "Happy to jump on a short peer working session.",
    openToSelections: ["Co-founder", "Investors", "Brand Partners", "Mentorship"],
    founderQualitiesSought: "Values-aligned investors\nExperienced operators",
    founderQualitiesDetails: "Best with people who know regulated consumer healthcare.",
    workingStyle: "Direct, collaborative, and fast-moving.",
    personalDevelopmentGoals: "Sharper executive communication\nMore confidence in fundraising",
    wellbeingSupport: "Protected deep-work time and realistic pacing.",
    feedbackApproach: "Direct feedback with clear next steps.",
    successfulProgramExperience: "A confident founder profile, pilot demand, and a sharper fundraising story.",
    programExpectations: "Mentor access, warm intros, and practical GTM support.",
    priorAcceleratorPrograms: "no",
    hoursPerWeek: "8-10",
    absences: "None expected.",
    virtualDays: "Tuesdays and Thursdays",
    virtualTimes: "Afternoons",
    virtualAccessibility: "No virtual accessibility needs at the moment.",
    inPersonDays: "Wednesdays",
    inPersonTimes: "Late afternoons",
    inPersonAccessibility: "No in-person accessibility needs at the moment.",
    currentTools: "HubSpot\nNotion\nFigma",
    shirtSize: "M",
    crewneckSize: "L",
    dietaryRestrictions: "Vegetarian",
    ...overrides,
  };
}

describe("founder intake route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    const db = Object.assign(createSupabaseMock((state) => {
      if (state.table === "fleets" && state.action === "select") {
        return { data: { id: "fleet-portfolio" }, error: null };
      }

      if (state.table === "engagements" && state.action === "update") {
        return { data: state.values, error: null };
      }

      if (state.table === "engagement_observation_sources" && state.action === "insert") {
        return { data: { id: "source-1" }, error: null };
      }

      if (state.table === "consent_grants" && state.action === "insert") {
        return { data: { id: "consent-1" }, error: null };
      }

      if (state.table === "raw_observations" && state.action === "insert") {
        return { data: { id: "observation-1" }, error: null };
      }

      if (state.table === "accelerator_portal_intake_reviews" && state.action === "upsert") {
        const values = state.values as Record<string, unknown>;
        return {
          data: {
            id: "review-1",
            tenant_id: values.tenant_id,
            portal_id: values.portal_id,
            status: values.status,
            source_kind: values.source_kind,
            source_record_id: values.source_record_id,
            review_note: values.review_note ?? null,
            metadata_json: values.metadata_json ?? {},
            reviewed_by: values.reviewed_by ?? null,
            reviewed_at: values.reviewed_at ?? null,
            last_synced_at: values.last_synced_at ?? null,
            created_at: "2026-05-05T12:00:00.000Z",
            updated_at: "2026-05-05T12:00:00.000Z",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    }, (state) => {
      if (state.fn === "insert_engagement_event") {
        return { data: { ok: true }, error: null };
      }
      return { data: null, error: null };
    }), {
      auth: {
        admin: {
          getUserById: vi.fn().mockResolvedValue({
            data: {
              user: {
                email: "reviewer@example.com",
              },
            },
            error: null,
          }),
        },
      },
    });

    getDemoAdminClientMock.mockReturnValue(db);
    resolveTenantBySlugMock.mockResolvedValue({
      id: "tenant-1",
      slug: "bfn-uoft",
      name: "Black Founders Network",
      ownerUserId: "user-1",
      status: "active",
      hostname: "bfn-uoft.coarray.com",
      domainKind: "subdomain",
      isPrimary: true,
    });
    resolveTenantByHostnameMock.mockResolvedValue(null);
    resolveTenantPrimaryUserIdMock.mockResolvedValue("reviewer-1");
    getHostnameFromRequestMock.mockReturnValue("localhost");
    loadTenantVerticalMock.mockResolvedValue("accelerator");
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      reviewBeforePublish: true,
    });
    loadPublishedAcceleratorTemplateRowForTenantMock.mockResolvedValue({
      id: "template-1",
      active_published_version_id: "template-version-1",
    });
    createTenantPortalMock.mockResolvedValue({
      id: "portal-1",
      slug: "naomi-clarke",
      share_token: "share-123",
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: { id: "portal-1", name: "Sora Health" },
      snapshot: { acceleratorDataPack: { founder: {}, startup: {}, documents: { resources: [] } } },
      template: { draft: { sections: [] } },
      client: null,
      fleet: null,
    });
    buildUpdatedAcceleratorPortalStateMock.mockReturnValue({
      vertical: "accelerator",
      acceleratorDataPack: {
        founder: {
          name: "Naomi Clarke",
          email: "naomi@example.com",
          phone: "+1 416 555 0188",
        },
        startup: {
          name: "Sora Health",
        },
      },
    });
    buildPortalUrlMock.mockReturnValue("http://localhost/naomi-clarke?token=share-123");
  });

  it("creates a founder portfolio and stores the full intake observation", async () => {
    const { POST } = await import("@/app/api/intake/founder/route");

    const response = await POST(new NextRequest("http://localhost/api/intake/founder", {
      method: "POST",
      headers: {
        host: "localhost:3000",
      },
      body: JSON.stringify(buildPayload()),
    }));

    expect(response.status).toBe(201);
    expect(resolveTenantBySlugMock).toHaveBeenCalledWith("bfn-uoft");
    expect(loadTenantVerticalMock).toHaveBeenCalled();
    expect(createTenantPortalMock).toHaveBeenCalledWith(expect.objectContaining({
      fleetId: "fleet-portfolio",
      source: "accelerator_founder_intake",
      ownerName: null,
      ownerEmail: "reviewer@example.com",
      participants: [
        {
          name: "Naomi Clarke",
          email: "naomi@example.com",
          role: "client_contact",
        },
      ],
    }));
    expect(buildUpdatedAcceleratorPortalStateMock).toHaveBeenCalledWith(expect.objectContaining({
      updateSource: "founder_intake",
    }));
    expect(buildPortalUrlMock).toHaveBeenCalledWith(
      "bfn-uoft.coarray.com",
      "naomi-clarke",
      "share-123",
      "localhost:3000",
    );

    const db = getDemoAdminClientMock.mock.results[0]?.value as ReturnType<typeof createSupabaseMock>;
    expect(findQuery(db.queries, "raw_observations", "insert")).toBeTruthy();
    expect(findQuery(db.queries, "engagements", "update")).toBeTruthy();
    expect(findQuery(db.queries, "engagement_observation_sources", "insert", (query) => {
      const values = query.values as Record<string, unknown>;
      const config = values.config_json as Record<string, unknown>;
      const intakeMetadata = config.intakeMetadata as Record<string, unknown>;
      const sourceMetadata = intakeMetadata?.source as Record<string, unknown>;
      return sourceMetadata?.questionnaireTemplateSlug === "cohort-8-intake";
    })).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_portal_intake_reviews", "upsert", (query) => (
      (query.values as Record<string, unknown>).status === "pending"
    ))).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_portal_intake_reviews", "upsert", (query) => {
      const values = query.values as Record<string, unknown>;
      const metadata = values.metadata_json as Record<string, unknown>;
      const intakeMetadata = metadata.intakeMetadata as Record<string, unknown>;
      const sourceMetadata = intakeMetadata?.source as Record<string, unknown>;
      return sourceMetadata?.questionnaireTemplateSlug === "cohort-8-intake";
    })).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_bootstrapped"
    ))).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_ready_notification_requested"
    ))).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_ready_notification_sent"
    ))).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "accelerator_founder_intake_received"
    ))).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "accelerator_founder_intake_review_requested"
    ))).toBeTruthy();

    await expect(response.json()).resolves.toMatchObject({
      engagementId: "portal-1",
      portalSlug: "naomi-clarke",
      portalToken: "share-123",
      portalUrl: "http://localhost/naomi-clarke?token=share-123",
      observationId: "observation-1",
      portalReady: {
        status: "delivered_in_app",
        source: "public_founder_intake",
        ctaLabel: "Open networking portal",
        ctaUrl: "http://localhost/naomi-clarke?token=share-123",
      },
    });
  });

  it("returns missing required fields truthfully", async () => {
    const { POST } = await import("@/app/api/intake/founder/route");

    const response = await POST(new NextRequest("http://localhost/api/intake/founder", {
      method: "POST",
      body: JSON.stringify(buildPayload({ founderBio: "" })),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      code: "missing_required_fields",
      missing: expect.arrayContaining(["founderBio"]),
    });
    expect(createTenantPortalMock).not.toHaveBeenCalled();
  });

  it("rejects low-signal placeholder answers before creating a portfolio", async () => {
    const { POST } = await import("@/app/api/intake/founder/route");

    const response = await POST(new NextRequest("http://localhost/api/intake/founder", {
      method: "POST",
      body: JSON.stringify(buildPayload({ founderBio: "bullshit" })),
    }));

    expect(response.status).toBe(422);
    await expect(response.json()).resolves.toMatchObject({
      code: "low_signal_fields",
      lowSignal: expect.arrayContaining(["founderBio"]),
    });
    expect(createTenantPortalMock).not.toHaveBeenCalled();
  });

  it("rejects placeholder founder or startup identities before creating a portfolio", async () => {
    const { POST } = await import("@/app/api/intake/founder/route");

    const response = await POST(new NextRequest("http://localhost/api/intake/founder", {
      method: "POST",
      body: JSON.stringify(buildPayload({
        startupName: "Startup",
      })),
    }));

    expect(response.status).toBe(422);
    await expect(response.json()).resolves.toMatchObject({
      code: "low_signal_fields",
      lowSignal: expect.arrayContaining(["startupName"]),
    });
    expect(createTenantPortalMock).not.toHaveBeenCalled();
  });

  it("resolves the intake tenant from hostname when no tenant slug is provided", async () => {
    const { POST } = await import("@/app/api/intake/founder/route");
    resolveTenantByHostnameMock.mockResolvedValue({
      id: "tenant-1",
      slug: "bfn-uoft",
      name: "Black Founders Network",
      ownerUserId: "user-1",
      status: "active",
      hostname: "bfn-uoft.coarray.com",
      domainKind: "subdomain",
      isPrimary: true,
    });

    const response = await POST(new NextRequest("http://localhost/api/intake/founder", {
      method: "POST",
      headers: {
        host: "bfn-uoft.lvh.me:3000",
      },
      body: JSON.stringify(buildPayload({ tenantSlug: undefined })),
    }));

    expect(response.status).toBe(201);
    expect(resolveTenantBySlugMock).not.toHaveBeenCalledWith("bfn-uoft");
    expect(resolveTenantByHostnameMock).toHaveBeenCalled();
    expect(createTenantPortalMock).toHaveBeenCalledWith(expect.objectContaining({
      source: "accelerator_founder_intake",
    }));
  });

  it("fails closed when no tenant slug or hostname match is provided", async () => {
    const { POST } = await import("@/app/api/intake/founder/route");
    resolveTenantByHostnameMock.mockResolvedValue(null);

    const response = await POST(new NextRequest("http://localhost/api/intake/founder", {
      method: "POST",
      body: JSON.stringify(buildPayload({ tenantSlug: undefined })),
    }));

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      code: "tenant_not_found",
    });
    expect(createTenantPortalMock).not.toHaveBeenCalled();
  });
});
