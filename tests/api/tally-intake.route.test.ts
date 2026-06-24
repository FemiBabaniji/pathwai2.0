import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getDemoAdminClientMock = vi.fn();
const createHospitalityPortalMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/hospitality/create-portal", () => ({
  createHospitalityPortal: createHospitalityPortalMock,
}));

function buildTallyPayload() {
  return {
    eventId: "evt-1",
    eventType: "FORM_RESPONSE",
    createdAt: "2026-04-19T18:00:00.000Z",
    data: {
      responseId: "sub-1",
      submissionId: "sub-1",
      formId: "form-1",
      formName: "Hospitality Intake",
      createdAt: "2026-04-19T18:00:00.000Z",
      fields: [
        { label: "tenant_slug", value: "thehospitalitybrand" },
        { label: "template_override", value: "corporate" },
        { label: "lead_source", value: "website" },
        { label: "campaign", value: "corporate_q2_2026" },
        { label: "company", value: "Meridian Labs" },
        { label: "contact_name", value: "Maya Patel" },
        { label: "contact_email", value: "maya@meridianlabs.example" },
        {
          label: "markets",
          value: ["tor-1", "mia-1"],
          options: [
            { id: "tor-1", text: "Toronto" },
            { id: "mia-1", text: "Miami" },
          ],
        },
        { label: "volume", value: "15" },
        { label: "budget_band", value: "$3-6k per stay" },
      ],
    },
  };
}

function sign(body: string) {
  return crypto.createHmac("sha256", "tally-secret").update(body).digest("base64");
}

describe("tally intake route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.stubEnv("TALLY_WEBHOOK_SECRET", "tally-secret");

    const db = {
      from(table: string) {
        if (table === "tenants") {
          return {
            select() {
              return {
                eq() {
                  return {
                    maybeSingle: async () => ({
                      data: { id: "tenant-1", owner_user_id: "user-1" },
                      error: null,
                    }),
                  };
                },
              };
            },
          };
        }

        if (table === "engagements") {
          return {
            select() {
              return {
                eq() {
                  return {
                    eq() {
                      return {
                        maybeSingle: async () => ({ data: null, error: null }),
                      };
                    },
                  };
                },
              };
            },
          };
        }

        throw new Error(`Unexpected table ${table}`);
      },
    };

    getDemoAdminClientMock.mockReturnValue(db);
    createHospitalityPortalMock.mockResolvedValue({
      kind: "ok",
      portal: {
        id: "eng-1",
        slug: "meridian-labs-workspace",
        name: "Meridian Labs workspace",
        portalUrl: "http://localhost:3000/portal/meridian-labs-workspace",
        template: {
          ref: "corporate",
          slug: "corporate",
          name: "Corporate Housing Template",
          version: 6,
        },
      },
    });
  });

  it("verifies the signature, routes to the correct template, and creates the portal", async () => {
    const payload = buildTallyPayload();
    const body = JSON.stringify(payload);

    const { POST } = await import("@/app/api/intake/tally/route");
    const response = await POST(new NextRequest("http://localhost/api/intake/tally", {
      method: "POST",
      body,
      headers: {
        "tally-signature": sign(body),
      },
    }));

    expect(response.status).toBe(201);
    expect(createHospitalityPortalMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      actorId: "user-1",
      templateRef: "corporate",
      ownerName: "David Chen",
      ownerEmail: "david@example.com",
      source: "tally:form-1:sub-1",
      name: "Meridian Labs workspace",
      client: expect.objectContaining({
        name: "Meridian Labs",
        externalRef: "sub-1",
      }),
      seedData: expect.objectContaining({
        company: "Meridian Labs",
        contact_name: "Maya Patel",
        contact_email: "maya@meridianlabs.example",
        markets: ["Toronto", "Miami"],
        volume: 15,
        lead_source: "website",
        campaign: "corporate_q2_2026",
      }),
    }));

    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      status: "created",
      portal: {
        id: "eng-1",
        slug: "meridian-labs-workspace",
      },
      routing: {
        tenantSlug: "thehospitalitybrand",
        templateRef: "corporate",
      },
    });
  });

  it("returns duplicate when the submission was already processed", async () => {
    const db = {
      from(table: string) {
        if (table === "tenants") {
          return {
            select() {
              return {
                eq() {
                  return {
                    maybeSingle: async () => ({
                      data: { id: "tenant-1", owner_user_id: "user-1" },
                      error: null,
                    }),
                  };
                },
              };
            },
          };
        }

        if (table === "engagements") {
          return {
            select() {
              return {
                eq() {
                  return {
                    eq() {
                      return {
                        maybeSingle: async () => ({
                          data: {
                            id: "eng-existing",
                            slug: "meridian-labs-workspace",
                            name: "Meridian Labs workspace",
                            phase: "intake",
                          },
                          error: null,
                        }),
                      };
                    },
                  };
                },
              };
            },
          };
        }

        throw new Error(`Unexpected table ${table}`);
      },
    };

    getDemoAdminClientMock.mockReturnValue(db);

    const payload = buildTallyPayload();
    const body = JSON.stringify(payload);

    const { POST } = await import("@/app/api/intake/tally/route");
    const response = await POST(new NextRequest("http://localhost/api/intake/tally", {
      method: "POST",
      body,
      headers: {
        "tally-signature": sign(body),
      },
    }));

    expect(response.status).toBe(200);
    expect(createHospitalityPortalMock).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      status: "duplicate",
      portal: {
        id: "eng-existing",
        slug: "meridian-labs-workspace",
      },
    });
  });

  it("rejects invalid signatures", async () => {
    const { POST } = await import("@/app/api/intake/tally/route");
    const body = JSON.stringify(buildTallyPayload());
    const response = await POST(new NextRequest("http://localhost/api/intake/tally", {
      method: "POST",
      body,
      headers: {
        "tally-signature": "invalid",
      },
    }));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      error: "Invalid signature",
    });
    expect(createHospitalityPortalMock).not.toHaveBeenCalled();
  });
});
