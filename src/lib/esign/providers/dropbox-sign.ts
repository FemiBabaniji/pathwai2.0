/**
 * Dropbox Sign (formerly HelloSign) provider for PR 28.
 *
 * Production env vars required:
 *   DROPBOX_SIGN_API_KEY        — API key from app.hellosign.com/home/myAccount
 *   DROPBOX_SIGN_CLIENT_ID      — embedded-app client id
 *   DROPBOX_SIGN_WEBHOOK_SECRET — used for HMAC verification
 *
 * The SDK is dynamically imported so test bundles stay light.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  CreateEnvelopeArgs,
  EnvelopeStatus,
  EsignProvider,
  SignerStatus,
  WebhookEvent,
} from "../types";

type ProviderConfig = {
  apiKey: string;
  clientId?: string;
  webhookSecret: string;
};

export function createDropboxSignProvider(config: ProviderConfig): EsignProvider {
  return {
    name: "dropbox_sign",

    async createEnvelope(args: CreateEnvelopeArgs) {
      const sdk = await loadSdk();
      const api = new sdk.SignatureRequestApi();
      api.username = config.apiKey;

      const fileBuffer = Buffer.from(args.documentBytes);

      const request: Record<string, unknown> = {
        title: args.documentTitle,
        subject: args.documentTitle,
        message: `Please sign ${args.documentTitle}.`,
        signers: args.signers.map((s) => ({
          email_address: s.email,
          name: s.fullName ?? s.email,
          order: s.ordering ?? undefined,
          role: s.role,
        })),
        file: [fileBuffer],
        test_mode: process.env.NODE_ENV !== "production" ? 1 : 0,
        metadata: {
          tenant_id: args.tenantId,
          subject_kind: args.subject.kind,
          subject_id: args.subject.id,
          ...(args.metadata ?? {}),
        },
      };

      let response;
      let embedUrl: string | null = null;
      let providerEnvelopeId: string;

      if (args.embedded && config.clientId) {
        const embeddedApi = new sdk.EmbeddedApi();
        embeddedApi.username = config.apiKey;
        request.client_id = config.clientId;
        response = await api.signatureRequestCreateEmbedded(request as never);
        providerEnvelopeId = String(
          (response.body as { signatureRequest?: { signatureRequestId?: string } })?.signatureRequest?.signatureRequestId ?? "",
        );
        const firstSigner = (response.body as { signatureRequest?: { signatures?: Array<{ signatureId?: string }> } })?.signatureRequest?.signatures?.[0]?.signatureId;
        if (firstSigner) {
          const embedded = await embeddedApi.embeddedSignUrl(firstSigner);
          embedUrl = String((embedded.body as { embedded?: { signUrl?: string } })?.embedded?.signUrl ?? "");
        }
      } else {
        response = await api.signatureRequestSend(request as never);
        providerEnvelopeId = String(
          (response.body as { signatureRequest?: { signatureRequestId?: string } })?.signatureRequest?.signatureRequestId ?? "",
        );
      }

      if (!providerEnvelopeId) {
        throw new Error("dropbox-sign: missing signatureRequestId in response");
      }

      return {
        providerEnvelopeId,
        embedUrl,
        initialStatus: "sent" as EnvelopeStatus,
        signers: args.signers,
      };
    },

    async voidEnvelope(providerEnvelopeId: string, reason?: string) {
      const sdk = await loadSdk();
      const api = new sdk.SignatureRequestApi();
      api.username = config.apiKey;
      await api.signatureRequestCancel(providerEnvelopeId);
      void reason;
    },

    async fetchAuditTrail(providerEnvelopeId: string) {
      const sdk = await loadSdk();
      const api = new sdk.SignatureRequestApi();
      api.username = config.apiKey;
      const file = await api.signatureRequestFiles(providerEnvelopeId, "pdf");
      const body = file.body as { fileUrl?: string };
      return {
        downloadUrl: body.fileUrl ?? "",
        auditUrl: `https://app.hellosign.com/home/manage?signatureRequestId=${providerEnvelopeId}`,
      };
    },

    verifyWebhook(signature: string, body: string): boolean {
      if (!config.webhookSecret) return false;
      const computed = createHmac("sha256", config.webhookSecret).update(body).digest("hex");
      const sigBuffer = Buffer.from(signature, "hex");
      const computedBuffer = Buffer.from(computed, "hex");
      if (sigBuffer.length !== computedBuffer.length) return false;
      return timingSafeEqual(sigBuffer, computedBuffer);
    },

    parseWebhookEvent(body: string): WebhookEvent {
      const parsed = JSON.parse(body) as {
        event?: { event_type?: string; event_time?: string; event_hash?: string };
        signature_request?: {
          signature_request_id?: string;
          signatures?: Array<{
            signer_email_address?: string;
            status_code?: string;
          }>;
          is_complete?: boolean;
          is_declined?: boolean;
          has_error?: boolean;
        };
      };

      const eventType = parsed.event?.event_type ?? "unknown";
      const occurredAt = parsed.event?.event_time
        ? new Date(Number(parsed.event.event_time) * 1000).toISOString()
        : new Date().toISOString();

      const signatures = parsed.signature_request?.signatures ?? [];
      const signerUpdates = signatures.flatMap((sig) => {
        const status = mapSignerStatus(sig.status_code);
        if (!sig.signer_email_address || !status) return [];
        return [{ email: sig.signer_email_address, status }];
      });
      const firstSig = signatures[0];
      const signerStatus = mapSignerStatus(firstSig?.status_code);
      const envelopeStatus = mapEnvelopeStatus(eventType, parsed.signature_request);

      return {
        providerEventId: parsed.event?.event_hash ?? null,
        eventType,
        envelopeProviderId: parsed.signature_request?.signature_request_id ?? null,
        signerEmail: firstSig?.signer_email_address ?? null,
        signerStatus,
        signerUpdates,
        envelopeStatus,
        occurredAt,
        raw: parsed as Record<string, unknown>,
      };
    },
  };
}

function mapSignerStatus(code: string | undefined): SignerStatus | null {
  switch (code) {
    case "signed":
      return "signed";
    case "declined":
      return "declined";
    case "awaiting_signature":
      return "sent";
    case "on_hold":
      return "pending";
    default:
      return null;
  }
}

function mapEnvelopeStatus(
  eventType: string,
  request: { is_complete?: boolean; is_declined?: boolean; has_error?: boolean } | undefined,
): EnvelopeStatus | null {
  if (request?.is_complete) return "signed";
  if (request?.is_declined) return "declined";
  if (request?.has_error) return "failed";
  switch (eventType) {
    case "signature_request_sent":
      return "sent";
    case "signature_request_viewed":
    case "signature_request_signed":
      return "in_progress";
    case "signature_request_all_signed":
      return "signed";
    case "signature_request_canceled":
      return "voided";
    case "signature_request_email_bounce":
      return "failed";
    default:
      return null;
  }
}

async function loadSdk(): Promise<{
  SignatureRequestApi: new () => {
    username: string;
    signatureRequestSend: (request: unknown) => Promise<{ body: unknown }>;
    signatureRequestCreateEmbedded: (request: unknown) => Promise<{ body: unknown }>;
    signatureRequestCancel: (id: string) => Promise<unknown>;
    signatureRequestFiles: (id: string, format: string) => Promise<{ body: unknown }>;
  };
  EmbeddedApi: new () => {
    username: string;
    embeddedSignUrl: (signatureId: string) => Promise<{ body: unknown }>;
  };
}> {
  const mod = (await import("@dropbox/sign")) as never;
  return mod;
}
