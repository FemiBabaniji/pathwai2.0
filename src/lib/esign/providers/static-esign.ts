/**
 * Test/static e-signature provider. Records calls in-memory; deterministic
 * envelope IDs; verifyWebhook compares against a fixed secret.
 */
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type {
  CreateEnvelopeArgs,
  EnvelopeStatus,
  EsignProvider,
  WebhookEvent,
} from "../types";

export type StaticEsignProviderState = {
  created: Array<CreateEnvelopeArgs & { providerEnvelopeId: string }>;
  voided: string[];
  webhookSecret: string;
};

export function createStaticEsignProvider(secret = "test-secret"): {
  provider: EsignProvider;
  state: StaticEsignProviderState;
} {
  const state: StaticEsignProviderState = {
    created: [],
    voided: [],
    webhookSecret: secret,
  };

  let counter = 0;
  const runId = randomUUID();

  const provider: EsignProvider = {
    name: "static",
    async createEnvelope(args) {
      counter += 1;
      const providerEnvelopeId = `static-env-${runId}-${counter}`;
      state.created.push({ ...args, providerEnvelopeId });
      return {
        providerEnvelopeId,
        embedUrl: args.embedded ? `https://example.invalid/embed/${providerEnvelopeId}` : null,
        initialStatus: "sent" as EnvelopeStatus,
        signers: args.signers,
      };
    },
    async voidEnvelope(providerEnvelopeId, reason) {
      void reason;
      state.voided.push(providerEnvelopeId);
    },
    async fetchAuditTrail(providerEnvelopeId) {
      return {
        downloadUrl: `https://example.invalid/files/${providerEnvelopeId}.pdf`,
        auditUrl: `https://example.invalid/audit/${providerEnvelopeId}`,
      };
    },
    verifyWebhook(signature, body) {
      const computed = createHmac("sha256", state.webhookSecret).update(body).digest("hex");
      const a = Buffer.from(signature, "hex");
      const b = Buffer.from(computed, "hex");
      if (a.length !== b.length) return false;
      return timingSafeEqual(a, b);
    },
    parseWebhookEvent(body): WebhookEvent {
      const parsed = JSON.parse(body) as {
        event_type?: string;
        envelope_id?: string;
        envelope_status?: EnvelopeStatus;
        signer_email?: string;
        occurred_at?: string;
      };
      return {
        providerEventId: null,
        eventType: parsed.event_type ?? "unknown",
        envelopeProviderId: parsed.envelope_id ?? null,
        signerEmail: parsed.signer_email ?? null,
        signerStatus: null,
        envelopeStatus: parsed.envelope_status ?? null,
        occurredAt: parsed.occurred_at ?? new Date().toISOString(),
        signerUpdates: [],
        raw: parsed as Record<string, unknown>,
      };
    },
  };

  return { provider, state };
}
