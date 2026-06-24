import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const requireEngagementWorkspaceRoleMock = vi.fn();
const loadLiveDealRoomEngagementMock = vi.fn();
const getLiveDealRoomDbMock = vi.fn();
const recordLiveDealRoomEventMock = vi.fn();
const getDemoAdminClientMock = vi.fn();
const createLiveDealRoomObservationMock = vi.fn();

let currentSupabase: ReturnType<typeof createSupabaseMock>;

function signTwilioWebhook(args: {
  url: string;
  body: string;
  authToken: string;
}) {
  const params = Array.from(new URLSearchParams(args.body).entries())
    .sort(([left], [right]) => left.localeCompare(right));

  let payload = args.url;
  for (const [key, value] of params) {
    payload += `${key}${value}`;
  }

  return crypto.createHmac("sha1", args.authToken).update(payload).digest("base64");
}

vi.mock("@/lib/auth/requireAuth", () => ({
  requireEngagementWorkspaceRole: requireEngagementWorkspaceRoleMock,
}));

vi.mock("@/lib/live-deal-room/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/live-deal-room/api")>("@/lib/live-deal-room/api");
  return {
    ...actual,
    getLiveDealRoomDb: getLiveDealRoomDbMock,
    loadLiveDealRoomEngagement: loadLiveDealRoomEngagementMock,
    recordLiveDealRoomEvent: recordLiveDealRoomEventMock,
  };
});

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/live-deal-room/commands/create-observation", () => ({
  createLiveDealRoomObservation: createLiveDealRoomObservationMock,
}));

describe("whatsapp listener config route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.ALLOW_LEGACY_WHATSAPP_WEBHOOKS = "true";

    let savedSource: Record<string, unknown> | null = null;
    const workspaceSources = {
      whatsappChannel: {
        enabled: true,
        provider: "twilio_whatsapp",
        primaryNumber: "+14165550192",
        businessName: "Observe First Concierge",
        accountLabel: "Twilio prod",
      },
    };

    currentSupabase = createSupabaseMock((state) => {
      if (state.table === "engagement_observation_sources" && state.action === "select") {
        return { data: savedSource };
      }

      if (state.table === "engagement_observation_sources" && state.action === "upsert") {
        const values = Array.isArray(state.values) ? state.values[0] : state.values;
        savedSource = {
          id: "source-1",
          status: (values as Record<string, unknown>).status,
          provider: (values as Record<string, unknown>).provider,
          connection_ref: (values as Record<string, unknown>).connection_ref,
          last_seen_at: null,
          updated_at: "2026-04-25T14:00:00.000Z",
          config_json: (values as Record<string, unknown>).config_json,
        };
        return { data: savedSource };
      }

      if (state.table === "raw_observations" && state.action === "select") {
        return { data: [] };
      }

      if (state.table === "workspace_settings" && state.action === "select") {
        return { data: { sources: workspaceSources } };
      }

      return { data: null };
    });

    requireEngagementWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        supabase: currentSupabase,
        workspaceOwnerId: "workspace-owner-1",
      },
    });
    getLiveDealRoomDbMock.mockImplementation(async (supabase) => supabase);
    loadLiveDealRoomEngagementMock.mockResolvedValue({
      id: "eng-1",
      tenant_id: "tenant-1",
    });
    recordLiveDealRoomEventMock.mockResolvedValue("event-1");
  });

  it("upserts a portal-bound whatsapp listener without auto-provisioning consent", async () => {
    const { PATCH } = await import("@/app/api/engagements/[id]/whatsapp-listener/route");
    const response = await PATCH(new NextRequest("http://localhost/api/engagements/eng-1/whatsapp-listener", {
      method: "PATCH",
      body: JSON.stringify({
        enabled: true,
        portalPhoneNumber: "+1 (416) 555-0192",
      }),
    }), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.listener).toMatchObject({
      enabled: true,
      portalPhoneNumber: "+14165550192",
    });
    expect(String(payload.listener.webhookUrl)).toContain("/api/webhooks/whatsapp?engagementId=eng-1&secret=");

    const sourceUpsert = findQuery(currentSupabase.queries, "engagement_observation_sources", "upsert");
    expect(sourceUpsert?.values).toMatchObject({
      engagement_id: "eng-1",
      source_kind: "whatsapp_inbox",
      status: "active",
      connection_ref: "+14165550192",
    });

    expect(findQuery(currentSupabase.queries, "consent_grants", "insert")).toBeUndefined();
    expect(recordLiveDealRoomEventMock).toHaveBeenCalledWith(expect.objectContaining({
      engagementId: "eng-1",
      eventType: "observation_source_updated",
    }));
  });

  it("wires the workspace whatsapp number into the portal listener", async () => {
    const { PATCH } = await import("@/app/api/engagements/[id]/whatsapp-listener/route");
    const response = await PATCH(new NextRequest("http://localhost/api/engagements/eng-1/whatsapp-listener", {
      method: "PATCH",
      body: JSON.stringify({
        enabled: true,
        useWorkspaceNumber: true,
      }),
    }), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.listener).toMatchObject({
      enabled: true,
      portalPhoneNumber: "+14165550192",
    });
    expect(payload.workspaceChannel).toMatchObject({
      enabled: true,
      primaryNumber: "+14165550192",
      businessName: "Observe First Concierge",
    });

    const sourceUpsert = findQuery(currentSupabase.queries, "engagement_observation_sources", "upsert");
    expect(sourceUpsert?.values).toMatchObject({
      connection_ref: "+14165550192",
      status: "active",
    });
  });

  it("returns the current listener plus recent whatsapp messages", async () => {
    currentSupabase = createSupabaseMock((state) => {
      if (state.table === "engagement_observation_sources" && state.action === "select") {
        return {
          data: {
            id: "source-1",
            status: "active",
            provider: "twilio_whatsapp",
            connection_ref: "+14165550192",
            last_seen_at: "2026-04-25T14:05:00.000Z",
            updated_at: "2026-04-25T14:00:00.000Z",
            config_json: {
              portalPhoneNumber: "+14165550192",
              webhookSecret: "secret-123",
            },
          },
        };
      }

      if (state.table === "consent_grants" && state.action === "select") {
        return { data: { id: "consent-1" } };
      }

      if (state.table === "raw_observations" && state.action === "select") {
        return {
          data: [{
            id: "obs-1",
            occurred_at: "2026-04-25T14:05:00.000Z",
            provider: "twilio_whatsapp",
            raw_content_json: {
              sender: "whatsapp:+14165550001",
              senderName: "Jordan Lee",
              recipient: "whatsapp:+14165550192",
              body: "Need an updated proposal before tonight.",
              preview: "Need an updated proposal before tonight.",
              media: [],
            },
          }],
        };
      }

      if (state.table === "workspace_settings" && state.action === "select") {
        return {
          data: {
            sources: {
              whatsappChannel: {
                enabled: true,
                provider: "twilio_whatsapp",
                primaryNumber: "+14165550192",
                businessName: "Observe First Concierge",
              },
            },
          },
        };
      }

      return { data: null };
    });

    requireEngagementWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        supabase: currentSupabase,
        workspaceOwnerId: "workspace-owner-1",
      },
    });
    getLiveDealRoomDbMock.mockImplementation(async (supabase) => supabase);

    const { GET } = await import("@/app/api/engagements/[id]/whatsapp-listener/route");
    const response = await GET(new NextRequest("http://localhost/api/engagements/eng-1/whatsapp-listener"), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      listener: {
        enabled: true,
        portalPhoneNumber: "+14165550192",
      },
      workspaceChannel: {
        enabled: true,
        primaryNumber: "+14165550192",
      },
      recentMessages: [{
        id: "obs-1",
        senderName: "Jordan Lee",
        preview: "Need an updated proposal before tonight.",
      }],
    });
  });
});

describe("whatsapp webhook route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.ALLOW_LEGACY_WHATSAPP_WEBHOOKS = "true";
    process.env.TWILIO_AUTH_TOKEN = "twilio-auth-token";

    currentSupabase = createSupabaseMock((state) => {
      if (state.table === "engagement_observation_sources" && state.action === "select") {
        return {
          data: {
            id: "source-1",
            tenant_id: "tenant-1",
            status: "active",
            provider: "twilio_whatsapp",
            config_json: {
              portalPhoneNumber: "+14165550192",
              webhookSecret: "listener-secret",
            },
          },
        };
      }

      if (state.table === "consent_grants" && state.action === "select") {
        return { data: null };
      }

      if (state.table === "consent_grants" && state.action === "insert") {
        return { data: { id: "consent-1" } };
      }

      if (state.table === "consent_grants" && state.action === "update") {
        return { data: {} };
      }

      if (state.table === "background_jobs" && state.action === "insert") {
        return { data: {} };
      }

      return { data: null };
    });

    getDemoAdminClientMock.mockReturnValue(currentSupabase);
    createLiveDealRoomObservationMock.mockResolvedValue({
      ok: true,
      observation: { id: "obs-1" },
      warning: null,
    });
  });

  it("records inbound whatsapp messages as canonical observations", async () => {
    const body = new URLSearchParams({
      MessageSid: "SM123",
      From: "whatsapp:+14165550001",
      To: "whatsapp:+14165550192",
      Body: "Need an updated proposal before tonight.",
      ProfileName: "Jordan Lee",
      WaId: "14165550001",
      NumMedia: "0",
    }).toString();
    const url = "http://localhost/api/webhooks/whatsapp?engagementId=eng-1&secret=listener-secret";
    const signature = signTwilioWebhook({
      url,
      body,
      authToken: "twilio-auth-token",
    });

    const { POST } = await import("@/app/api/webhooks/whatsapp/route");
    const response = await POST(new NextRequest(url, {
      method: "POST",
      body,
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        "x-twilio-signature": signature,
      },
    }));

    expect(response.status).toBe(200);
    expect(createLiveDealRoomObservationMock).toHaveBeenCalledWith(expect.objectContaining({
      engagementId: "eng-1",
      sourceKind: "whatsapp_inbox",
      observationType: "whatsapp_message",
      externalId: "SM123",
      contactIdentity: "waid:14165550001",
      deferFollowupProcessing: true,
      content: expect.objectContaining({
        channel: "whatsapp",
        body: "Need an updated proposal before tonight.",
        sender: "whatsapp:+14165550001",
        recipient: "whatsapp:+14165550192",
        senderName: "Jordan Lee",
      }),
    }));
  });

  it("rejects webhook calls with the wrong listener secret", async () => {
    const url = "http://localhost/api/webhooks/whatsapp?engagementId=eng-1&secret=wrong-secret";
    const body = new URLSearchParams({
      To: "whatsapp:+14165550192",
    }).toString();
    const signature = signTwilioWebhook({
      url,
      body,
      authToken: "twilio-auth-token",
    });

    const { POST } = await import("@/app/api/webhooks/whatsapp/route");
    const response = await POST(new NextRequest(url, {
      method: "POST",
      body,
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        "x-twilio-signature": signature,
      },
    }));

    expect(response.status).toBe(401);
    expect(createLiveDealRoomObservationMock).not.toHaveBeenCalled();
  });

  it("rejects webhook calls without a valid Twilio signature", async () => {
    const { POST } = await import("@/app/api/webhooks/whatsapp/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/whatsapp?engagementId=eng-1&secret=listener-secret", {
      method: "POST",
      body: new URLSearchParams({
        MessageSid: "SM123",
        To: "whatsapp:+14165550192",
      }).toString(),
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        "x-twilio-signature": "invalid-signature",
      },
    }));

    expect(response.status).toBe(401);
    expect(createLiveDealRoomObservationMock).not.toHaveBeenCalled();
  });
});
