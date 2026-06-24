import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery, findRpcCall } from "../helpers/supabase";

const getDemoAdminClientMock = vi.fn();
const resolveTenantBySlugMock = vi.fn();
const resolveTenantPrimaryUserIdMock = vi.fn();
const createTenantPortalMock = vi.fn();
const buildPortalUrlMock = vi.fn();
const loadPublishedAcceleratorTemplateRowForTenantMock = vi.fn();
const loadTenantVerticalMock = vi.fn();
const loadAcceleratorPortalContextMock = vi.fn();
const buildUpdatedAcceleratorPortalStateMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantBySlug: resolveTenantBySlugMock,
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

function buildAirtableBody(overrides: Record<string, unknown> = {}) {
  return {
    tenantSlug: "bfn-uoft",
    baseId: "appVSZFq6bIzKLJEy",
    tableId: "tblFounders",
    eventId: "evt-1",
    record: {
      id: "recFounder1",
      createdTime: "2026-04-29T12:00:00.000Z",
      fields: {
        "First Name": "Naomi",
        "Last Name": "Clarke",
        "Email": "naomi@example.com",
        "Contact Phone Number": "+1 416 555 0188",
        "Mailing Address": "123 College St, Toronto, ON",
        "What cohort were you accepted into?": "BFN Cohort Spring 2026",
        "UofT Student Number and Affiliation": "100123456 · Rotman Commerce",
        "Brief Founder Bio": "Former nurse turned founder building accessible care.",
        "What are your strengths as a founder? What areas do you feel less confident in?": "Community building and customer discovery.",
        "Startup Name": "Sora Health",
        "Current Startup Stage": "MVP",
        "Industry Affiliation (Please select 1-4)": ["FemTech", "Health & Wellness"],
        "Are you Incorporated?": "yes",
        "Startup Mailing Address": "Toronto, Ontario",
        "Company Vision & Mission": "Close health equity gaps with culturally competent care.",
        "Company Bio/Elevator Pitch": "A period care subscription platform designed for Black and Brown women.",
        "Briefly describe your business model. How do you make money?": "Subscription revenue from curated period care plans.",
        "Have you raised any external funding?": "Pre-revenue and bootstrapped",
        "Current Revenue Status": "Pre-revenue",
        "Top 3 goals": ["Launch waitlist", "First 50 subscribers", "Seed round prep"],
        "Milestones": ["Jun 2025", "Aug 2025", "Oct 2025"],
        "Current challenges": "Need stronger customer acquisition loops.",
        "Support Ranking": ["Marketing/Branding/PR", "Financial Planning/Fundraising", "Pitching/Storytelling"],
        "Biggest Hurdle": "Unsure how to acquire the first 50 paying customers.",
        "Specific Support Questions": "How should we structure early GTM?",
        "Technical Needs - Current Status": "no",
        "What type of mentor/advisor expertise would be most helpful right now?": ["Consumer subscription", "Healthcare partnerships"],
        "How do you prefer to learn": "Warm introductions and tactical operator sessions.",
        "Resource Gaps": "Need investor-ready financial model templates.",
        "Do you have legal counsel": "no",
        "What type of legal support": "Incorporation and commercial terms review.",
        "What expertise areas can you offer peers?": ["Brand storytelling", "Customer interviews"],
        "What peer advice topics are you open to?": ["Community-led growth", "Landing page design"],
        "How do you like to help others?": "Happy to jump on a short peer working session.",
        "Open To": ["Co-founder", "Investors", "Brand Partners", "Mentorship"],
        "What qualities do you value in other founders?": ["Values-aligned investors", "Experienced operators"],
        "Please specify qualities": "Best with people who know regulated consumer healthcare.",
        "Working style": "Direct, collaborative, and fast-moving.",
        "Personal development goals": ["Sharper executive communication", "More confidence in fundraising"],
        "Well-being support": "Protected deep-work time and realistic pacing.",
        "Feedback approach": "Direct feedback with clear next steps.",
        "What would a successful program experience look like for you?": "A confident founder profile and sharper fundraising story.",
        "Program expectations": "Mentor access, warm intros, and practical GTM support.",
        "Prior accelerator programs": "no",
        "Hours per week": "8-10",
        "Absences": "None expected.",
        "Preferred virtual days": ["Tuesdays", "Thursdays"],
        "Preferred virtual times": "Afternoons",
        "Virtual accessibility needs": "No virtual accessibility needs at the moment.",
        "Preferred in-person days": ["Wednesdays"],
        "Preferred in-person times": "Late afternoons",
        "In-person accessibility needs": "No in-person accessibility needs at the moment.",
        "Current Tools": ["HubSpot", "Notion", "Figma"],
        "Shirt Size": "M",
        "Crewneck Size": "L",
        "Dietary Restrictions": "Vegetarian",
      },
    },
    ...overrides,
  };
}

function buildGenericSourceProfileBody() {
  const base = buildAirtableBody();
  const fields = {
    ...base.record.fields,
    "Founder First Name": "Avery",
    "Founder Last Name": "Jordan",
    "Founder Email": "avery@example.com",
    "Venture Name": "Northline Bio",
    "Program Cohort": "Spring 2026 Cohort",
    "Founder Summary": "Operator and founder building procurement software for biotech teams.",
    "Startup Summary": "Workflow software for regulated biotech procurement.",
    "Business Model Summary": "Annual SaaS contracts with biotech labs.",
  } as Record<string, unknown>;

  delete fields["First Name"];
  delete fields["Last Name"];
  delete fields.Email;
  delete fields["Startup Name"];
  delete fields["What cohort were you accepted into?"];
  delete fields["Brief Founder Bio"];
  delete fields["Company Bio/Elevator Pitch"];
  delete fields["Briefly describe your business model. How do you make money?"];

  return {
    ...base,
    record: {
      ...base.record,
      fields,
    },
  };
}

function buildIntakeReviewRow(values: unknown) {
  const row = values as Record<string, unknown>;
  return {
    id: `intake-review-${String(row.portal_id ?? "portal")}`,
    tenant_id: String(row.tenant_id ?? "tenant-1"),
    portal_id: String(row.portal_id ?? "portal-1"),
    status: String(row.status ?? "pending"),
    source_kind: String(row.source_kind ?? "airtable_founder_ingestion"),
    source_record_id: typeof row.source_record_id === "string" ? row.source_record_id : null,
    review_note: typeof row.review_note === "string" ? row.review_note : null,
    metadata_json: row.metadata_json ?? {},
    reviewed_by: typeof row.reviewed_by === "string" ? row.reviewed_by : null,
    reviewed_at: typeof row.reviewed_at === "string" ? row.reviewed_at : null,
    last_synced_at: typeof row.last_synced_at === "string" ? row.last_synced_at : null,
    created_at: "2026-05-04T12:00:00.000Z",
    updated_at: "2026-05-04T12:00:00.000Z",
  };
}

describe("founder Airtable ingestion route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.AIRTABLE_INGESTION_SECRET = "test-secret";

    const db = Object.assign(createSupabaseMock((state) => {
      if (state.table === "fleets" && state.action === "select") {
        return { data: { id: "fleet-portfolio" }, error: null };
      }

      if (state.table === "engagement_observation_sources" && state.action === "select") {
        const connectionRef = state.filters.find((filter) => filter.column === "connection_ref")?.value;
        if (connectionRef === "airtable:appVSZFq6bIzKLJEy:tblFounders:recFounder1") {
          return { data: null, error: null };
        }
        return { data: null, error: null };
      }

      if (state.table === "engagement_observation_sources" && state.action === "insert") {
        return {
          data: {
            id: "source-airtable-1",
            engagement_id: "portal-1",
            connection_ref: "airtable:appVSZFq6bIzKLJEy:tblFounders:recFounder1",
            config_json: { recordId: "recFounder1" },
          },
          error: null,
        };
      }

      if (state.table === "consent_grants" && state.action === "select") {
        return { data: null, error: null };
      }

      if (state.table === "consent_grants" && state.action === "insert") {
        return { data: { id: "consent-airtable-1" }, error: null };
      }

      if (state.table === "engagements" && state.action === "select") {
        return { data: null, error: null };
      }

      if (state.table === "engagements" && state.action === "update") {
        return { data: state.values, error: null };
      }

      if (state.table === "raw_observations" && state.action === "insert") {
        return { data: { id: "observation-airtable-1" }, error: null };
      }

      if (state.table === "accelerator_portal_intake_reviews" && state.action === "upsert") {
        return { data: buildIntakeReviewRow(state.values), error: null };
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
    resolveTenantPrimaryUserIdMock.mockResolvedValue("reviewer-1");
    loadTenantVerticalMock.mockResolvedValue("accelerator");
    loadPublishedAcceleratorTemplateRowForTenantMock.mockResolvedValue({
      id: "template-1",
      active_published_version_id: "template-version-1",
    });
    createTenantPortalMock.mockResolvedValue({
      id: "portal-1",
      slug: "sora-health",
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
        },
        startup: {
          name: "Sora Health",
        },
      },
    });
    buildPortalUrlMock.mockReturnValue("https://bfn-uoft.coarray.com/sora-health?token=share-123");
  });

  it("creates a founder portfolio from an Airtable record push", async () => {
    const { POST } = await import("@/app/api/intake/founder/airtable/route");

    const response = await POST(new NextRequest("http://localhost/api/intake/founder/airtable", {
      method: "POST",
      headers: {
        authorization: "Bearer test-secret",
      },
      body: JSON.stringify(buildAirtableBody()),
    }));

    expect(response.status).toBe(201);
    expect(createTenantPortalMock).toHaveBeenCalledWith(expect.objectContaining({
      source: "airtable_founder_ingestion",
      ownerName: "Naomi Clarke",
      ownerEmail: "naomi@example.com",
    }));
    expect(buildUpdatedAcceleratorPortalStateMock).toHaveBeenCalledWith(expect.objectContaining({
      updateSource: "airtable_ingestion",
    }));

    const db = getDemoAdminClientMock.mock.results[0]?.value as ReturnType<typeof createSupabaseMock>;
    expect(findQuery(db.queries, "engagement_observation_sources", "insert")).toBeTruthy();
    expect(findQuery(db.queries, "raw_observations", "insert", (query) => (
      (query.values as Record<string, unknown>).observation_type === "intake_form_submission"
    ))).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "accelerator_founder_intake_review_requested"
    ))).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "accelerator_founder_airtable_ingested"
    ))).toBeTruthy();

    await expect(response.json()).resolves.toMatchObject({
      mode: "created",
      engagementId: "portal-1",
      portalSlug: "sora-health",
      portalToken: "share-123",
      recordId: "recFounder1",
      intakeReview: {
        status: "pending",
        sourceKind: "airtable_ingestion",
      },
    });
  });

  it("rejects low-signal placeholder answers from Airtable before creating a portfolio", async () => {
    const { POST } = await import("@/app/api/intake/founder/airtable/route");

    const response = await POST(new NextRequest("http://localhost/api/intake/founder/airtable", {
      method: "POST",
      headers: {
        authorization: "Bearer test-secret",
      },
      body: JSON.stringify(buildAirtableBody({
        record: {
          id: "recFounder1",
          createdTime: "2026-04-29T12:00:00.000Z",
          fields: {
            ...buildAirtableBody().record.fields,
            "Brief Founder Bio": "bullshit",
          },
        },
      })),
    }));

    expect(response.status).toBe(422);
    await expect(response.json()).resolves.toMatchObject({
      code: "low_signal_fields",
      lowSignal: expect.arrayContaining(["founderBio"]),
    });
    expect(createTenantPortalMock).not.toHaveBeenCalled();
  });

  it("updates the same founder portal when the same Airtable record is re-ingested", async () => {
    const db = Object.assign(createSupabaseMock((state) => {
      if (state.table === "fleets" && state.action === "select") {
        return { data: { id: "fleet-portfolio" }, error: null };
      }

      if (state.table === "engagement_observation_sources" && state.action === "select") {
        const connectionRef = state.filters.find((filter) => filter.column === "connection_ref")?.value;
        if (connectionRef === "airtable:appVSZFq6bIzKLJEy:tblFounders:recFounder1") {
          return {
            data: {
              id: "source-airtable-1",
              engagement_id: "portal-1",
              connection_ref: String(connectionRef),
              config_json: { recordId: "recFounder1" },
            },
            error: null,
          };
        }

        const engagementId = state.filters.find((filter) => filter.column === "engagement_id")?.value;
        if (engagementId === "portal-1") {
          return {
            data: {
              id: "source-airtable-1",
              engagement_id: "portal-1",
              connection_ref: "airtable:appVSZFq6bIzKLJEy:tblFounders:recFounder1",
              config_json: { recordId: "recFounder1" },
            },
            error: null,
          };
        }

        return { data: null, error: null };
      }

      if (state.table === "engagement_observation_sources" && state.action === "update") {
        return {
          data: {
            id: "source-airtable-1",
            engagement_id: "portal-1",
            connection_ref: "airtable:appVSZFq6bIzKLJEy:tblFounders:recFounder1",
            config_json: { recordId: "recFounder1" },
          },
          error: null,
        };
      }

      if (state.table === "consent_grants" && state.action === "select") {
        return { data: { id: "consent-airtable-1" }, error: null };
      }

      if (state.table === "engagements" && state.action === "select") {
        const portalId = state.filters.find((filter) => filter.column === "id")?.value;
        if (portalId === "portal-1") {
          return {
            data: {
              id: "portal-1",
              slug: "sora-health",
              name: "Sora Health",
              share_token: "share-123",
            },
            error: null,
          };
        }
        return { data: null, error: null };
      }

      if (state.table === "engagements" && state.action === "update") {
        return { data: state.values, error: null };
      }

      if (state.table === "raw_observations" && state.action === "insert") {
        return { data: { id: "observation-airtable-2" }, error: null };
      }

      if (state.table === "accelerator_portal_intake_reviews" && state.action === "upsert") {
        return { data: buildIntakeReviewRow(state.values), error: null };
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

    getDemoAdminClientMock.mockReturnValueOnce(db);

    const { POST } = await import("@/app/api/intake/founder/airtable/route");
    const response = await POST(new NextRequest("http://localhost/api/intake/founder/airtable", {
      method: "POST",
      headers: {
        authorization: "Bearer test-secret",
      },
      body: JSON.stringify(buildAirtableBody({
        eventId: "evt-2",
      })),
    }));

    expect(response.status).toBe(200);
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(findQuery(db.queries, "engagement_observation_sources", "update")).toBeTruthy();
    expect(buildUpdatedAcceleratorPortalStateMock).toHaveBeenCalledWith(expect.objectContaining({
      updateSource: "airtable_ingestion",
    }));
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_bootstrapped"
    ))).toBeFalsy();

    await expect(response.json()).resolves.toMatchObject({
      mode: "updated",
      engagementId: "portal-1",
      portalSlug: "sora-health",
      portalToken: "share-123",
      observationId: "observation-airtable-2",
    });
  });

  it("supports a tenant source mapping override for alternate Airtable column names", async () => {
    const db = Object.assign(createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            id: "tenant-1",
            slug: "bfn-uoft",
            name: "Black Founders Network",
            metadata: {
              vertical: "accelerator",
              accelerator: {
                product: {
                  overrides: {
                    intakeMappingProfileKey: "generic_founder_networking_v1",
                    sourceMappingProfileKey: "generic_airtable_founder_intake_v1",
                  },
                },
              },
            },
            settings: null,
          },
          error: null,
        };
      }

      if (state.table === "fleets" && state.action === "select") {
        return { data: { id: "fleet-portfolio" }, error: null };
      }

      if (state.table === "engagement_observation_sources" && state.action === "select") {
        return { data: null, error: null };
      }

      if (state.table === "engagement_observation_sources" && state.action === "insert") {
        return {
          data: {
            id: "source-airtable-override",
            engagement_id: "portal-override",
            connection_ref: "airtable:appVSZFq6bIzKLJEy:tblFounders:recFounder1",
            config_json: { recordId: "recFounder1" },
          },
          error: null,
        };
      }

      if (state.table === "consent_grants" && state.action === "select") {
        return { data: null, error: null };
      }

      if (state.table === "consent_grants" && state.action === "insert") {
        return { data: { id: "consent-airtable-override" }, error: null };
      }

      if (state.table === "engagements" && state.action === "select") {
        return { data: null, error: null };
      }

      if (state.table === "engagements" && state.action === "update") {
        return { data: state.values, error: null };
      }

      if (state.table === "raw_observations" && state.action === "insert") {
        return { data: { id: "observation-airtable-override" }, error: null };
      }

      if (state.table === "accelerator_portal_intake_reviews" && state.action === "upsert") {
        return { data: buildIntakeReviewRow(state.values), error: null };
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

    getDemoAdminClientMock.mockReturnValueOnce(db);
    createTenantPortalMock.mockResolvedValueOnce({
      id: "portal-override",
      slug: "northline-bio",
      share_token: "share-override",
    });
    loadAcceleratorPortalContextMock.mockResolvedValueOnce({
      portal: { id: "portal-override", name: "Northline Bio" },
      snapshot: { acceleratorDataPack: { founder: {}, startup: {}, documents: { resources: [] } } },
      template: { draft: { sections: [] } },
      client: null,
      fleet: null,
    });
    buildUpdatedAcceleratorPortalStateMock.mockReturnValueOnce({
      vertical: "accelerator",
      acceleratorDataPack: {
        founder: {
          name: "Avery Jordan",
          email: "avery@example.com",
        },
        startup: {
          name: "Northline Bio",
        },
      },
    });
    buildPortalUrlMock.mockReturnValueOnce("https://bfn-uoft.coarray.com/northline-bio?token=share-override");

    const { POST } = await import("@/app/api/intake/founder/airtable/route");
    const response = await POST(new NextRequest("http://localhost/api/intake/founder/airtable", {
      method: "POST",
      headers: {
        authorization: "Bearer test-secret",
      },
      body: JSON.stringify(buildGenericSourceProfileBody()),
    }));

    expect(response.status).toBe(201);
    expect(createTenantPortalMock).toHaveBeenCalledWith(expect.objectContaining({
      name: "Northline Bio",
      ownerName: "Avery Jordan",
      ownerEmail: "avery@example.com",
    }));
    await expect(response.json()).resolves.toMatchObject({
      mode: "created",
      portalSlug: "northline-bio",
      portalToken: "share-override",
      recordId: "recFounder1",
    });
  });
});
