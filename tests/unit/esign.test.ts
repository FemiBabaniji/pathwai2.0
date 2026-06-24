import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseMock } from "../helpers/supabase";
import { createEnvelope, applyWebhook } from "@/lib/esign/envelopes";
import { createStaticEsignProvider } from "@/lib/esign/providers/static-esign";
import { createHmac } from "node:crypto";

const TENANT_ID = "00000000-0000-0000-0000-000000000123";

describe("esign: createEnvelope", () => {
  it("inserts envelope row, calls provider, attaches provider_envelope_id, inserts signers", async () => {
    const client = createSupabaseMock(
      () => ({ data: null, error: null }),
      (state) => {
        if (state.fn === "esign_create_envelope_draft") {
          return {
            data: {
              id: "env-1",
              tenant_id: TENANT_ID,
              document_id: null,
              subject_kind: "engagement",
              subject_id: "eng-1",
              provider: "static",
              provider_envelope_id: null,
              status: "created",
              initiated_at: "2026-04-27T20:00:00Z",
              completed_at: null,
              cancelled_at: null,
              embed_url: null,
              download_url: null,
              audit_url: null,
              metadata: {},
            },
            error: null,
          };
        }

        if (state.fn === "esign_finalize_envelope_creation") {
          const args = state.args as Record<string, unknown>;
          return {
            data: {
              envelope: {
                id: "env-1",
                tenant_id: TENANT_ID,
                document_id: null,
                subject_kind: "engagement",
                subject_id: "eng-1",
                provider: "static",
                provider_envelope_id: args.p_provider_envelope_id,
                status: "sent",
                initiated_at: "2026-04-27T20:00:00Z",
                completed_at: null,
                cancelled_at: null,
                embed_url: "https://example.invalid/embed",
                download_url: null,
                audit_url: null,
                metadata: {},
              },
              signers: [
                {
                  id: "signer-1",
                  envelope_id: "env-1",
                  role: "operator",
                  email: "ops@example.invalid",
                  full_name: "Santiago",
                  status: "sent",
                  signed_at: null,
                  declined_at: null,
                  decline_reason: null,
                  ordering: 1,
                },
                {
                  id: "signer-2",
                  envelope_id: "env-1",
                  role: "owner",
                  email: "owner@example.invalid",
                  full_name: "Fife Holdings",
                  status: "sent",
                  signed_at: null,
                  declined_at: null,
                  decline_reason: null,
                  ordering: 2,
                },
              ],
            },
            error: null,
          };
        }

        return { data: null, error: null };
      },
    );

    const { provider, state } = createStaticEsignProvider();
    const result = await createEnvelope(
      { db: client as unknown as SupabaseClient, provider },
      {
        tenantId: TENANT_ID,
        subject: { kind: "engagement", id: "eng-1" },
        documentBytes: new TextEncoder().encode("doc"),
        documentTitle: "Management Agreement",
        signers: [
          { role: "operator", email: "ops@example.invalid", fullName: "Santiago" },
          { role: "owner", email: "owner@example.invalid", fullName: "Fife Holdings", ordering: 2 },
        ],
        embedded: true,
      },
    );

    expect(result.envelope.providerEnvelopeId).toMatch(/^static-env-[0-9a-f-]+-\d+$/);
    expect(result.envelope.embedUrl).toContain("embed");
    expect(result.signers).toHaveLength(2);
    expect(state.created).toHaveLength(1);
    const finalizeCall = client.rpcCalls.find((call) => call.fn === "esign_finalize_envelope_creation");
    expect((finalizeCall?.args as { p_provider_envelope_id?: string }).p_provider_envelope_id).toBe(result.envelope.providerEnvelopeId);
  });

  it("rejects when no signers provided", async () => {
    const client = createSupabaseMock(() => ({ data: null, error: null }));
    const { provider } = createStaticEsignProvider();
    await expect(
      createEnvelope(
        { db: client as unknown as SupabaseClient, provider },
        {
          tenantId: TENANT_ID,
          subject: { kind: "engagement", id: "eng-1" },
          documentBytes: new Uint8Array(),
          documentTitle: "x",
          signers: [],
        },
      ),
    ).rejects.toThrow(/at least one signer/);
  });

  it("marks envelope failed if provider throws", async () => {
    const client = createSupabaseMock(
      () => ({ data: null, error: null }),
      (state) => {
        if (state.fn === "esign_create_envelope_draft") {
          return {
            data: {
              id: "env-2",
              tenant_id: TENANT_ID,
              document_id: null,
              subject_kind: "engagement",
              subject_id: "eng-1",
              provider: "static",
              provider_envelope_id: null,
              status: "created",
              initiated_at: "2026-04-27T20:00:00Z",
              completed_at: null,
              cancelled_at: null,
              embed_url: null,
              download_url: null,
              audit_url: null,
              metadata: {},
            },
            error: null,
          };
        }

        if (state.fn === "esign_mark_envelope_failed") {
          const args = state.args as Record<string, unknown>;
          return {
            data: {
              id: "env-2",
              tenant_id: TENANT_ID,
              document_id: null,
              subject_kind: "engagement",
              subject_id: "eng-1",
              provider: "static",
              provider_envelope_id: null,
              status: "failed",
              initiated_at: "2026-04-27T20:00:00Z",
              completed_at: null,
              cancelled_at: null,
              embed_url: null,
              download_url: null,
              audit_url: null,
              metadata: { error: args.p_error_message },
            },
            error: null,
          };
        }

        return { data: null, error: null };
      },
    );

    const { provider } = createStaticEsignProvider();
    const explodingProvider = {
      ...provider,
      createEnvelope: async () => {
        throw new Error("provider down");
      },
    };

    await expect(
      createEnvelope(
        { db: client as unknown as SupabaseClient, provider: explodingProvider },
        {
          tenantId: TENANT_ID,
          subject: { kind: "engagement", id: "eng-1" },
          documentBytes: new Uint8Array(),
          documentTitle: "x",
          signers: [{ role: "owner", email: "o@example.invalid" }],
        },
      ),
    ).rejects.toThrow(/provider down/);

    const failCall = client.rpcCalls.find((call) => call.fn === "esign_mark_envelope_failed");
    expect((failCall?.args as { p_error_message?: string }).p_error_message).toContain("provider down");
  });
});

describe("esign: webhook verification", () => {
  it("verifies a HMAC signed payload", () => {
    const { provider } = createStaticEsignProvider("secret");
    const body = JSON.stringify({ envelope_id: "env-1", envelope_status: "signed" });
    const sig = createHmac("sha256", "secret").update(body).digest("hex");
    expect(provider.verifyWebhook(sig, body)).toBe(true);
  });

  it("rejects an invalid signature", () => {
    const { provider } = createStaticEsignProvider("secret");
    expect(provider.verifyWebhook("00".repeat(32), "{}")).toBe(false);
  });
});

describe("esign: applyWebhook", () => {
  it("updates envelope and signer rows on signed event", async () => {
    const updated: Array<{ table: string; values: Record<string, unknown> }> = [];
    const client = createSupabaseMock((state) => {
      if (state.action === "select" && state.table === "signature_envelopes") {
        return {
          data: {
            id: "env-1",
            tenant_id: TENANT_ID,
            document_id: null,
            subject_kind: "engagement",
            subject_id: "eng-1",
            provider: "static",
            provider_envelope_id: "static-env-1",
            status: "in_progress",
            initiated_at: "2026-04-27T20:00:00Z",
            completed_at: null,
            cancelled_at: null,
            embed_url: null,
            download_url: null,
            audit_url: null,
            metadata: {},
          },
          error: null,
        };
      }
      if (state.action === "update") {
        updated.push({ table: state.table, values: state.values as Record<string, unknown> });
        if (state.table === "signature_signers") {
          return { data: { id: "signer-1", envelope_id: "env-1", role: "owner", email: "o@example.invalid", full_name: null, status: "signed", signed_at: "2026-04-27T20:01:00Z", declined_at: null, decline_reason: null, ordering: 1 }, error: null };
        }
      }
      return { data: null, error: null };
    });

    const { provider } = createStaticEsignProvider();
    const event = provider.parseWebhookEvent(JSON.stringify({
      event_type: "signature_request_all_signed",
      envelope_id: "static-env-1",
      envelope_status: "signed",
      signer_email: "o@example.invalid",
      occurred_at: "2026-04-27T20:01:00Z",
    }));

    // static parseWebhookEvent doesn't set signerStatus; simulate dropbox-sign mapping
    const enrichedEvent = { ...event, signerStatus: "signed" as const };
    const result = await applyWebhook({ db: client as unknown as SupabaseClient, provider }, enrichedEvent);

    expect(result.envelope?.status).toBe("signed");
    const envUpdate = updated.find((u) => u.table === "signature_envelopes");
    expect(envUpdate?.values.status).toBe("signed");
    expect(envUpdate?.values.completed_at).toBeTruthy();
  });

  it("returns null envelope for unknown providerEnvelopeId", async () => {
    const client = createSupabaseMock(() => ({ data: null, error: null }));
    const { provider } = createStaticEsignProvider();
    const event = provider.parseWebhookEvent(JSON.stringify({
      event_type: "signature_request_signed",
      envelope_id: "unknown",
    }));
    const result = await applyWebhook({ db: client as unknown as SupabaseClient, provider }, event);
    expect(result.envelope).toBeNull();
  });
});
