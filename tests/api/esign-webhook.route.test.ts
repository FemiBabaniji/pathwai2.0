import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getDemoAdminClientMock = vi.fn();
const applyWebhookMock = vi.fn();
const appendCustomerLifecycleActionMock = vi.fn();
const verifyWebhookMock = vi.fn();
const parseWebhookEventMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/esign/envelopes", () => ({
  applyWebhook: applyWebhookMock,
}));

vi.mock("@/lib/hospitality/services/append-customer-lifecycle-action", () => ({
  appendCustomerLifecycleAction: appendCustomerLifecycleActionMock,
}));

vi.mock("@/lib/esign/providers/dropbox-sign", () => ({
  createDropboxSignProvider: () => ({
    name: "dropbox_sign",
    verifyWebhook: verifyWebhookMock,
    parseWebhookEvent: parseWebhookEventMock,
  }),
}));

describe("esign webhook route", () => {
  const db = {
    from(table: string) {
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        maybeSingle: async () => ({ data: null, error: null }),
        upsert: async () => ({ error: null }),
        update() {
          return this;
        },
      };
    },
  };

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.DROPBOX_SIGN_API_KEY = "test-key";
    process.env.DROPBOX_SIGN_WEBHOOK_SECRET = "test-secret";
    process.env.DROPBOX_SIGN_CLIENT_ID = "test-client";
    getDemoAdminClientMock.mockReturnValue(db);
    verifyWebhookMock.mockReturnValue(true);
    parseWebhookEventMock.mockReturnValue({
      providerEventId: "evt-1",
      eventType: "signature_request_all_signed",
      envelopeProviderId: "provider-env-1",
      signerEmail: "owner@example.com",
      signerStatus: "signed",
      signerUpdates: [],
      envelopeStatus: "signed",
      occurredAt: "2026-04-27T23:00:00.000Z",
      raw: { ok: true },
    });
    applyWebhookMock.mockResolvedValue({
      envelope: {
        id: "env-1",
        tenantId: "tenant-1",
        subjectKind: "engagement",
        subjectId: "eng-1",
        provider: "dropbox_sign",
        status: "signed",
      },
      updatedSigner: {
        status: "signed",
        fullName: "Smoke Test Owner",
      },
    });
    appendCustomerLifecycleActionMock.mockResolvedValue({
      engagementEventId: "eng-event-1",
    });
  });

  it("projects signed envelopes back into the live hospitality lifecycle", async () => {
    const { POST } = await import("@/app/api/esign/webhook/route");
    const response = await POST(new NextRequest("http://localhost/api/esign/webhook", {
      method: "POST",
      headers: {
        "x-dropbox-sign-signature": "valid",
      },
      body: JSON.stringify({ event: { event_type: "signature_request_all_signed" } }),
    }));

    expect(response.status).toBe(200);
    expect(appendCustomerLifecycleActionMock).toHaveBeenCalledWith(expect.objectContaining({
      db,
      engagementId: "eng-1",
      tenantId: "tenant-1",
      engagementEventType: "agreement_signed",
      lifecycleEventCode: "agreement_signed",
      actorType: "system",
      eventScope: "system",
      lifecycleEventPayload: expect.objectContaining({
        inputKind: "signature",
        status: "signed",
        agreementId: "env-1",
        provider: "dropbox_sign",
        signerName: "Smoke Test Owner",
      }),
    }));
  });
});
