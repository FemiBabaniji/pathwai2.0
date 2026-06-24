/**
 * E-signature provider abstraction. PR 28.
 * Default implementation is Dropbox Sign (formerly HelloSign); the same
 * interface fits DocuSign / Yousign / SignWell with a provider swap.
 */

export type EnvelopeStatus =
  | "created"
  | "sent"
  | "in_progress"
  | "signed"
  | "declined"
  | "voided"
  | "expired"
  | "failed";

export type SignerStatus = "pending" | "sent" | "opened" | "signed" | "declined";

export type SignerInput = {
  role: string;
  email: string;
  fullName?: string;
  ordering?: number;
};

export type CreateEnvelopeArgs = {
  tenantId: string;
  documentId?: string;
  subject: { kind: string; id: string };
  documentBytes: Uint8Array;
  documentTitle: string;
  signers: SignerInput[];
  embedded?: boolean;
  metadata?: Record<string, unknown>;
};

export type EnvelopeRecord = {
  id: string;
  tenantId: string;
  documentId: string | null;
  subjectKind: string;
  subjectId: string;
  provider: string;
  providerEnvelopeId: string | null;
  status: EnvelopeStatus;
  initiatedAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  embedUrl: string | null;
  downloadUrl: string | null;
  auditUrl: string | null;
  metadata: Record<string, unknown>;
};

export type SignerRecord = {
  id: string;
  envelopeId: string;
  role: string;
  email: string;
  fullName: string | null;
  status: SignerStatus;
  signedAt: string | null;
  declinedAt: string | null;
  declineReason: string | null;
  ordering: number;
};

export type WebhookSignerUpdate = {
  email: string;
  status: SignerStatus;
};

export type WebhookEvent = {
  providerEventId: string | null;
  eventType: string;
  envelopeProviderId: string | null;
  signerEmail: string | null;
  signerStatus: SignerStatus | null;
  signerUpdates: WebhookSignerUpdate[];
  envelopeStatus: EnvelopeStatus | null;
  occurredAt: string;
  raw: Record<string, unknown>;
};

export type EsignProvider = {
  name: string;
  createEnvelope: (args: CreateEnvelopeArgs) => Promise<{
    providerEnvelopeId: string;
    embedUrl: string | null;
    initialStatus: EnvelopeStatus;
    signers: Array<SignerInput & { signerProviderId?: string }>;
  }>;
  voidEnvelope: (providerEnvelopeId: string, reason?: string) => Promise<void>;
  fetchAuditTrail: (providerEnvelopeId: string) => Promise<{ downloadUrl: string; auditUrl: string }>;
  verifyWebhook: (signature: string, body: string) => boolean;
  parseWebhookEvent: (body: string) => WebhookEvent;
};
