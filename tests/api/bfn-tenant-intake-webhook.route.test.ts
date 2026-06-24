import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery, findRpcCall } from "../helpers/supabase";

const getDemoAdminClientMock = vi.fn();
const resolveTenantBySlugMock = vi.fn();
const resolveTenantPrimaryUserIdMock = vi.fn();
const loadTenantVerticalMock = vi.fn();
const createTenantPortalMock = vi.fn();
const buildPortalUrlMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantBySlug: resolveTenantBySlugMock,
  resolveTenantPrimaryUserId: resolveTenantPrimaryUserIdMock,
}));

vi.mock("@/lib/tenant/load-tenant-vertical", () => ({
  loadTenantVertical: loadTenantVerticalMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  createTenantPortal: createTenantPortalMock,
  buildPortalUrl: buildPortalUrlMock,
}));

type SupabaseMock = ReturnType<typeof createSupabaseMock> & {
  auth: {
    admin: {
      getUserById: ReturnType<typeof vi.fn>;
    };
  };
};

const validAirtableFields = {
  "Tenant Name": "Ada Lovelace",
  "Email": "ada@example.com",
  "Phone": "+1 416 555 0100",
  "Property/Unit": "BFN House / 4B",
};

function setEnv() {
  vi.stubEnv("AIRTABLE_API_KEY", "airtable-key");
  vi.stubEnv("AIRTABLE_BASE_ID", "appTenantBase");
  vi.stubEnv("AIRTABLE_TENANT_INTAKE_TABLE_ID", "tblTenantIntake");
  vi.stubEnv("AIRTABLE_TENANT_INTAKE_WEBHOOK_SECRET", "webhook-secret");
  vi.stubEnv("BFN_TENANT_INTAKE_TENANT_SLUG", "bfn");
  vi.stubEnv("BFN_TENANT_INTAKE_FLEET_ID", "fleet-tenants");
  vi.stubEnv("BFN_TENANT_INTAKE_PORTAL_TEMPLATE_ID", "template-tenant");
  vi.stubEnv("BFN_TENANT_INTAKE_PORTAL_TEMPLATE_VERSION_ID", "template-version-tenant");
}

function mockAirtableRecord(fields: Record<string, unknown>) {
  const patches: Record<string, unknown>[] = [];
  const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
    if (init?.method === "PATCH") {
      const body = JSON.parse(String(init.body)) as { fields: Record<string, unknown> };
      patches.push(body.fields);
      return Response.json({
        id: "recTenant1",
        fields: {
          ...fields,
          ...body.fields,
        },
      });
    }

    return Response.json({
      id: "recTenant1",
      createdTime: "2026-05-15T12:00:00.000Z",
      fields,
    });
  });

  vi.stubGlobal("fetch", fetchMock);
  return { fetchMock, patches };
}

function buildDb(options: {
  duplicateWebhook?: boolean;
  duplicateResult?: Record<string, unknown>;
  existingSourcePortal?: boolean;
  airtablePortalId?: string | null;
} = {}) {
  const db = Object.assign(createSupabaseMock((state) => {
    if (state.table === "webhook_events" && state.action === "insert") {
      if (options.duplicateWebhook) {
        return { data: null, error: { code: "23505", message: "duplicate key value violates unique constraint" } };
      }
      return { data: { id: "webhook-1", processed: false, processing_result: null }, error: null };
    }

    if (state.table === "webhook_events" && state.action === "select") {
      return {
        data: {
          id: "webhook-1",
          processed: true,
          processing_result: options.duplicateResult ?? {
            status: "provisioned",
            recordId: "recTenant1",
            portalId: "portal-existing",
            portalUrl: "https://portal.example/existing",
          },
          received_at: "2026-05-15T12:00:00.000Z",
        },
        error: null,
      };
    }

    if (state.table === "webhook_events" && state.action === "update") {
      return { data: state.values, error: null };
    }

    if (state.table === "engagement_observation_sources" && state.action === "select") {
      const byConnectionRef = state.filters.some((filter) => filter.column === "connection_ref");
      if (byConnectionRef && options.existingSourcePortal) {
        return {
          data: {
            id: "source-existing",
            engagement_id: "portal-existing",
            connection_ref: "airtable:appTenantBase:tblTenantIntake:recTenant1",
          },
          error: null,
        };
      }
      return { data: null, error: null };
    }

    if (state.table === "engagement_observation_sources" && state.action === "insert") {
      return {
        data: {
          id: "source-1",
          engagement_id: "portal-1",
          connection_ref: "airtable:appTenantBase:tblTenantIntake:recTenant1",
        },
        error: null,
      };
    }

    if (state.table === "engagement_observation_sources" && state.action === "update") {
      return {
        data: {
          id: "source-1",
          engagement_id: "portal-1",
          connection_ref: "airtable:appTenantBase:tblTenantIntake:recTenant1",
        },
        error: null,
      };
    }

    if (state.table === "consent_grants" && state.action === "select") {
      return { data: null, error: null };
    }

    if (state.table === "consent_grants" && state.action === "insert") {
      return { data: { id: "consent-1" }, error: null };
    }

    if (state.table === "raw_observations" && state.action === "insert") {
      return { data: { id: "observation-1" }, error: null };
    }

    if (state.table === "engagements" && state.action === "select") {
      const id = state.filters.find((filter) => filter.column === "id")?.value;
      if (id === "portal-existing" || id === options.airtablePortalId) {
        return {
          data: {
            id,
            slug: "ada-lovelace",
            name: "Ada Lovelace",
            share_token: "share-existing",
          },
          error: null,
        };
      }
      return { data: null, error: null };
    }

    return { data: null, error: null };
  }, (state) => {
    if (state.fn === "insert_engagement_event") {
      return { data: "event-1", error: null };
    }
    return { data: null, error: null };
  }), {
    auth: {
      admin: {
        getUserById: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "operator-1",
              email: "ops@example.com",
            },
          },
          error: null,
        }),
      },
    },
  }) as SupabaseMock;

  getDemoAdminClientMock.mockReturnValue(db);
  return db;
}

async function postWebhook(body: Record<string, unknown> = { recordId: "recTenant1" }) {
  const { POST } = await import("@/app/api/webhooks/airtable/tenant-intake/route");
  return await POST(new NextRequest("http://localhost/api/webhooks/airtable/tenant-intake", {
    method: "POST",
    headers: {
      authorization: "Bearer webhook-secret",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  }));
}

describe("BFN Airtable tenant intake webhook route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    setEnv();

    resolveTenantBySlugMock.mockResolvedValue({
      id: "tenant-1",
      slug: "bfn",
      name: "BFN",
      ownerUserId: "owner-1",
      hostname: "bfn.example.com",
      status: "active",
      domainKind: "subdomain",
      isPrimary: true,
    });
    resolveTenantPrimaryUserIdMock.mockResolvedValue("operator-1");
    loadTenantVerticalMock.mockResolvedValue("accelerator");
    createTenantPortalMock.mockResolvedValue({
      id: "portal-1",
      slug: "ada-lovelace",
      share_token: "share-1",
      name: "Ada Lovelace",
    });
    buildPortalUrlMock.mockReturnValue("https://portal.example/ada-lovelace?token=share-1");
  });

  it("fetches the Airtable record, provisions a portal, audits, and writes Provisioned back", async () => {
    const db = buildDb();
    const { fetchMock, patches } = mockAirtableRecord(validAirtableFields);

    const response = await postWebhook();
    const payload = await response.json();

    expect(response.status).toBe(201);
    expect(payload).toMatchObject({
      status: "provisioned",
      recordId: "recTenant1",
      portalId: "portal-1",
      portalUrl: "https://portal.example/ada-lovelace?token=share-1",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.airtable.com/v0/appTenantBase/tblTenantIntake/recTenant1",
      expect.objectContaining({
        headers: expect.objectContaining({
          authorization: "Bearer airtable-key",
        }),
      }),
    );
    expect(createTenantPortalMock).toHaveBeenCalledWith(expect.objectContaining({
      name: "Ada Lovelace",
      clientName: "Ada Lovelace",
      clientType: "person",
      fleetId: "fleet-tenants",
      portalTemplateId: "template-tenant",
      portalTemplateVersionId: "template-version-tenant",
      ownerName: "Ada Lovelace",
      ownerEmail: "ada@example.com",
    }));
    expect(patches.map((patch) => patch["Portal Status"])).toEqual([
      "Provisioning",
      "Provisioning",
      "Provisioned",
    ]);
    expect(patches.at(-1)).toMatchObject({
      "Portal Status": "Provisioned",
      "Tenant Portal ID": "portal-1",
      "Portal URL": "https://portal.example/ada-lovelace?token=share-1",
      "Portal Error": "",
    });
    expect(findQuery(db.queries, "raw_observations", "insert")).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "bfn_tenant_intake_provisioning_attempt"
    ))).toBeTruthy();
  });

  it("marks the Airtable row Needs Review when required fields are missing", async () => {
    const db = buildDb();
    const { patches } = mockAirtableRecord({
      "Tenant Name": "Ada Lovelace",
      "Email": "ada@example.com",
      "Property/Unit": "BFN House / 4B",
    });

    const response = await postWebhook();
    const payload = await response.json();

    expect(response.status).toBe(422);
    expect(payload).toMatchObject({
      status: "needs_review",
      recordId: "recTenant1",
      missingFields: ["Phone"],
    });
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(patches.at(-1)).toMatchObject({
      "Portal Status": "Needs Review",
      "Portal Error": "Missing required intake fields: Phone",
      "Tenant Portal ID": null,
      "Portal URL": null,
      "Provisioned At": null,
    });
    expect(findQuery(db.queries, "webhook_events", "update", (query) => (
      (query.values as Record<string, unknown>).processed === true
      && ((query.values as Record<string, unknown>).processing_result as Record<string, unknown>).status === "needs_review"
    ))).toBeTruthy();
  });

  it("returns an already processed duplicate without fetching Airtable or creating another portal", async () => {
    buildDb({ duplicateWebhook: true });
    const { fetchMock } = mockAirtableRecord(validAirtableFields);

    const response = await postWebhook();
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({
      status: "existing",
      duplicate: true,
      recordId: "recTenant1",
      portalId: "portal-existing",
      portalUrl: "https://portal.example/existing",
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(createTenantPortalMock).not.toHaveBeenCalled();
  });

  it("reuses an existing portal recorded on Airtable instead of creating a duplicate", async () => {
    const db = buildDb({ airtablePortalId: "portal-existing" });
    const { patches } = mockAirtableRecord({
      ...validAirtableFields,
      "Tenant Portal ID": "portal-existing",
    });
    buildPortalUrlMock.mockReturnValue("https://portal.example/existing");

    const response = await postWebhook({ recordId: "recTenant1", eventId: "evt-2" });
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({
      status: "existing",
      portalId: "portal-existing",
      portalUrl: "https://portal.example/existing",
    });
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(patches.at(-1)).toMatchObject({
      "Portal Status": "Provisioned",
      "Tenant Portal ID": "portal-existing",
      "Portal URL": "https://portal.example/existing",
      "Portal Error": "",
    });
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event")).toBeTruthy();
  });

  it("rejects requests with the wrong webhook secret", async () => {
    buildDb();
    mockAirtableRecord(validAirtableFields);

    const { POST } = await import("@/app/api/webhooks/airtable/tenant-intake/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/airtable/tenant-intake", {
      method: "POST",
      headers: {
        authorization: "Bearer wrong-secret",
        "content-type": "application/json",
      },
      body: JSON.stringify({ recordId: "recTenant1" }),
    }));

    expect(response.status).toBe(401);
    expect(createTenantPortalMock).not.toHaveBeenCalled();
  });

  it("fails closed when the configured BFN tenant is not an accelerator workspace", async () => {
    buildDb();
    const { patches } = mockAirtableRecord(validAirtableFields);
    loadTenantVerticalMock.mockResolvedValue("hospitality");

    const response = await postWebhook();
    const payload = await response.json();

    expect(response.status).toBe(500);
    expect(payload).toMatchObject({
      code: "tenant_not_accelerator",
    });
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(patches.at(-1)).toMatchObject({
      "Portal Status": "Failed",
      "Portal Error": "Configured BFN intake tenant bfn is not an accelerator workspace",
    });
  });
});
