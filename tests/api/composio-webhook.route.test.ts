import { NextRequest } from "next/server";
import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const fetchZoomTranscriptMock = vi.fn();
const createLiveDealRoomObservationMock = vi.fn();

let currentSupabase: ReturnType<typeof createSupabaseMock>;

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => currentSupabase),
}));

vi.mock("@/lib/composio/client", () => ({
  fetchZoomTranscript: fetchZoomTranscriptMock,
}));

vi.mock("@/lib/live-deal-room/commands/create-observation", () => ({
  createLiveDealRoomObservation: createLiveDealRoomObservationMock,
}));

function buildMeetingPayload() {
  return {
    id: "msg-1",
    type: "composio.trigger.message",
    metadata: {
      log_id: "log-1",
      trigger_slug: "ZOOM_RECORDING_COMPLETED",
      trigger_id: "trigger-1",
      connected_account_id: "comp-1",
      auth_config_id: "auth-1",
      user_id: "user-1",
    },
    timestamp: "2026-04-18T15:00:00.000Z",
    data: {
      object: {
        id: "meeting-987",
        uuid: "recording-uuid-1",
        topic: "Meridian Labs scoping call",
        start_time: "2026-04-18T14:00:00.000Z",
        duration: 45,
        host_email: "host@example.com",
      },
    },
  } as Record<string, unknown>;
}

function buildWhatsappPayload() {
  return {
    id: "msg-wa-1",
    type: "composio.trigger.message",
    metadata: {
      log_id: "log-wa-1",
      trigger_slug: "WHATSAPP_MESSAGE_RECEIVED",
      trigger_id: "trigger-wa-1",
      connected_account_id: "comp-wa-1",
      auth_config_id: "auth-wa-1",
      user_id: "user-1",
    },
    timestamp: "2026-04-18T15:05:00.000Z",
    data: {
      entry: [{
        changes: [{
          value: {
            metadata: {
              display_phone_number: "+1 416 555 0192",
            },
            contacts: [{
              wa_id: "+14165550001",
              profile: {
                name: "Jordan Lee",
              },
            }],
            messages: [{
              id: "wamid.123",
              from: "+14165550001",
              timestamp: "2026-04-18T15:05:00.000Z",
              text: {
                body: "Need an updated proposal before tonight.",
              },
            }],
          },
        }],
      }],
    },
  } as Record<string, unknown>;
}

function signCurrentWebhook(args: { body: string; webhookId: string; webhookTimestamp: string; secret: string }) {
  return crypto
    .createHmac("sha256", args.secret)
    .update(`${args.webhookId}.${args.webhookTimestamp}.${args.body}`)
    .digest("base64");
}

describe("composio webhook route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";
    process.env.COMPOSIO_WEBHOOK_SECRET = "test-composio-secret";
    delete process.env.COMPOSIO_ALLOW_UNSIGNED_WEBHOOKS;
    delete process.env.COMPOSIO_ALLOW_LEGACY_WEBHOOK_SIGNATURES;
    process.env.COMPOSIO_WEBHOOK_TOLERANCE_SECONDS = "300";

    currentSupabase = createSupabaseMock((state) => {
      if (state.table === "webhook_events" && state.action === "insert") {
        return { data: { id: "event-1" } };
      }

      if (state.table === "webhook_events" && state.action === "update") {
        return { data: {} };
      }

      if (state.table === "integration_triggers" && state.action === "select") {
        return {
          data: {
            id: "trigger-row-1",
            integration_id: "integration-1",
            provider: "composio",
            engagement_integrations: {
              id: "integration-1",
              engagement_id: "eng-1",
              auto_ingest: true,
            },
          },
        };
      }

      if (state.table === "integration_triggers" && state.action === "update") {
        return { data: {} };
      }

      if (state.table === "background_jobs" && state.action === "insert") {
        return { data: {} };
      }

      if (state.table === "engagement_observation_sources" && state.action === "select") {
        return {
          data: {
            engagement_id: "eng-portal-1",
            tenant_id: "tenant-1",
            connection_ref: "+14165550192",
            status: "active",
            config_json: {
              phoneNumberId: "phone-1",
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

      if (state.table === "engagement_integrations" && state.action === "update") {
        return { data: {} };
      }

      return { data: null };
    });
    currentSupabase.rpc = vi.fn().mockResolvedValue({ data: "queue-1", error: null });

    fetchZoomTranscriptMock.mockResolvedValue({
      success: true,
      transcript: "David Chen: We can support Toronto starts in six weeks.",
    });
  });

  it("ingests meeting webhooks through the canonical observation path when the room is provisioned", async () => {
    createLiveDealRoomObservationMock.mockResolvedValue({
      ok: true,
      observation: { id: "obs-1" },
      warning: null,
    });

    const payload = buildMeetingPayload();
    const body = JSON.stringify(payload);
    const webhookId = "wh_1";
    const webhookTimestamp = String(Math.floor(Date.now() / 1000));
    const signature = signCurrentWebhook({
      body,
      webhookId,
      webhookTimestamp,
      secret: "test-composio-secret",
    });

    const { POST } = await import("@/app/api/webhooks/composio/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/composio", {
      method: "POST",
      body,
      headers: {
        "webhook-id": webhookId,
        "webhook-timestamp": webhookTimestamp,
        "webhook-signature": signature,
      },
    }));

    expect(response.status).toBe(200);
    expect(fetchZoomTranscriptMock).toHaveBeenCalledWith({
      connectedAccountId: "comp-1",
      meetingId: "meeting-987",
    });
    expect(createLiveDealRoomObservationMock).toHaveBeenCalledWith(expect.objectContaining({
      engagementId: "eng-1",
      sourceKind: "meeting_transcript",
      observationType: "meeting_transcript",
      provider: "zoom",
      externalId: "recording-uuid-1",
      content: expect.objectContaining({
        title: "Meridian Labs scoping call",
        transcript: "David Chen: We can support Toronto starts in six weeks.",
        metadata: expect.objectContaining({
          topic: "Meridian Labs scoping call",
          connectedAccountId: "comp-1",
        }),
      }),
    }));
    expect(currentSupabase.rpc).not.toHaveBeenCalled();

    await expect(response.json()).resolves.toMatchObject({
      status: "success",
      path: "canonical_observation",
      observationId: "obs-1",
      warning: null,
    });
  });

  it("falls back to the legacy ingestion queue when canonical meeting ingestion is unavailable", async () => {
    createLiveDealRoomObservationMock.mockResolvedValue({
      ok: false,
      code: "SOURCE_NOT_ACTIVE",
      message: "No active observation source configured for this room",
    });

    const payload = buildMeetingPayload();
    const body = JSON.stringify(payload);
    const webhookId = "wh_2";
    const webhookTimestamp = String(Math.floor(Date.now() / 1000));
    const signature = signCurrentWebhook({
      body,
      webhookId,
      webhookTimestamp,
      secret: "test-composio-secret",
    });

    const { POST } = await import("@/app/api/webhooks/composio/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/composio", {
      method: "POST",
      body,
      headers: {
        "webhook-id": webhookId,
        "webhook-timestamp": webhookTimestamp,
        "webhook-signature": signature,
      },
    }));

    expect(response.status).toBe(200);
    expect(createLiveDealRoomObservationMock).toHaveBeenCalledTimes(1);
    expect(currentSupabase.rpc).toHaveBeenCalledWith("enqueue_ingestion_item", expect.objectContaining({
      p_engagement_id: "eng-1",
      p_integration_id: "integration-1",
      p_source_type: "meeting",
      p_source_id: "recording-uuid-1",
    }));

    await expect(response.json()).resolves.toMatchObject({
      status: "success",
      queueItemId: "queue-1",
      autoIngest: true,
    });
  });

  it("writes a canonical meeting_summary when transcript text is unavailable", async () => {
    fetchZoomTranscriptMock.mockResolvedValue({
      success: false,
      error: "No transcript available",
    });
    createLiveDealRoomObservationMock.mockResolvedValue({
      ok: true,
      observation: { id: "obs-summary-1" },
      warning: null,
    });

    const payload = buildMeetingPayload();
    const bodyData = payload.data as Record<string, unknown>;
    bodyData.summary = "Buyer needs Toronto placements for first movers within six weeks.";
    const body = JSON.stringify(payload);
    const webhookId = "wh_3";
    const webhookTimestamp = String(Math.floor(Date.now() / 1000));
    const signature = signCurrentWebhook({
      body,
      webhookId,
      webhookTimestamp,
      secret: "test-composio-secret",
    });

    const { POST } = await import("@/app/api/webhooks/composio/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/composio", {
      method: "POST",
      body,
      headers: {
        "webhook-id": webhookId,
        "webhook-timestamp": webhookTimestamp,
        "webhook-signature": signature,
      },
    }));

    expect(response.status).toBe(200);
    expect(createLiveDealRoomObservationMock).toHaveBeenCalledWith(expect.objectContaining({
      observationType: "meeting_summary",
      content: expect.objectContaining({
        summary: "Buyer needs Toronto placements for first movers within six weeks.",
      }),
    }));

    await expect(response.json()).resolves.toMatchObject({
      status: "success",
      path: "canonical_observation",
      observationId: "obs-summary-1",
    });
  });

  it("routes inbound WhatsApp trigger events to the bound portal listener", async () => {
    createLiveDealRoomObservationMock.mockResolvedValue({
      ok: true,
      observation: { id: "obs-wa-1" },
      warning: null,
    });

    const payload = buildWhatsappPayload();
    const body = JSON.stringify(payload);
    const webhookId = "wh_wa_1";
    const webhookTimestamp = String(Math.floor(Date.now() / 1000));
    const signature = signCurrentWebhook({
      body,
      webhookId,
      webhookTimestamp,
      secret: "test-composio-secret",
    });

    const { POST } = await import("@/app/api/webhooks/composio/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/composio", {
      method: "POST",
      body,
      headers: {
        "webhook-id": webhookId,
        "webhook-timestamp": webhookTimestamp,
        "webhook-signature": signature,
      },
    }));

    expect(response.status).toBe(200);
    expect(createLiveDealRoomObservationMock).toHaveBeenCalledWith(expect.objectContaining({
      engagementId: "eng-portal-1",
      sourceKind: "whatsapp_inbox",
      observationType: "whatsapp_message",
      provider: "composio_whatsapp",
      externalId: "wamid.123",
      contactIdentity: "waid:14165550001",
      deferFollowupProcessing: true,
      content: expect.objectContaining({
        channel: "whatsapp",
        body: "Need an updated proposal before tonight.",
        sender: "whatsapp:+14165550001",
        recipient: "whatsapp:+14165550192",
        senderName: "Jordan Lee",
        metadata: expect.objectContaining({
          connectedAccountId: "comp-wa-1",
          recipient: "+14165550192",
        }),
      }),
    }));
    expect(currentSupabase.rpc).not.toHaveBeenCalled();

    await expect(response.json()).resolves.toMatchObject({
      status: "success",
      path: "canonical_observation",
      observationId: "obs-wa-1",
      warning: null,
    });
  });

  it("rejects invalid webhook signatures when a secret is configured", async () => {
    const { POST } = await import("@/app/api/webhooks/composio/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/composio", {
      method: "POST",
      body: JSON.stringify(buildMeetingPayload()),
      headers: {
        "webhook-id": "wh_bad",
        "webhook-timestamp": String(Math.floor(Date.now() / 1000)),
        "webhook-signature": "invalid-signature",
      },
    }));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      error: "Invalid signature",
    });
    expect(createLiveDealRoomObservationMock).not.toHaveBeenCalled();
  });

  it("fails closed when the webhook secret is missing", async () => {
    delete process.env.COMPOSIO_WEBHOOK_SECRET;

    const { POST } = await import("@/app/api/webhooks/composio/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/composio", {
      method: "POST",
      body: JSON.stringify(buildMeetingPayload()),
    }));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      error: "Webhook signing secret is not configured",
    });
  });

  it("rejects replayed webhooks outside the allowed timestamp tolerance", async () => {
    const payload = buildMeetingPayload();
    const body = JSON.stringify(payload);
    const webhookId = "wh_replay";
    const oldTimestamp = String(Math.floor(Date.now() / 1000) - 3600);
    const signature = signCurrentWebhook({
      body,
      webhookId,
      webhookTimestamp: oldTimestamp,
      secret: "test-composio-secret",
    });

    const { POST } = await import("@/app/api/webhooks/composio/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/composio", {
      method: "POST",
      body,
      headers: {
        "webhook-id": webhookId,
        "webhook-timestamp": oldTimestamp,
        "webhook-signature": signature,
      },
    }));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      error: "Webhook signature timestamp is outside the allowed replay window",
    });
  });

  it("returns duplicate when the webhook idempotency key already exists", async () => {
    currentSupabase = createSupabaseMock((state) => {
      if (state.table === "webhook_events" && state.action === "insert") {
        return { error: { code: "23505", message: "duplicate key" } };
      }
      return { data: null };
    });

    const payload = buildMeetingPayload();
    const body = JSON.stringify(payload);
    const webhookId = "wh_dup";
    const webhookTimestamp = String(Math.floor(Date.now() / 1000));
    const signature = signCurrentWebhook({
      body,
      webhookId,
      webhookTimestamp,
      secret: "test-composio-secret",
    });

    const { POST } = await import("@/app/api/webhooks/composio/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/composio", {
      method: "POST",
      body,
      headers: {
        "webhook-id": webhookId,
        "webhook-timestamp": webhookTimestamp,
        "webhook-signature": signature,
      },
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      status: "duplicate",
    });
    expect(createLiveDealRoomObservationMock).not.toHaveBeenCalled();
  });
});
