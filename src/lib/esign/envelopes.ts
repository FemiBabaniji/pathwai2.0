import type { SupabaseClient } from "@supabase/supabase-js";
import { isNonArrayRecord } from "@/lib/shared/type-guards";
import type {
  CreateEnvelopeArgs,
  EnvelopeRecord,
  EnvelopeStatus,
  EsignProvider,
  SignerRecord,
  WebhookEvent,
} from "./types";

export type EnvelopeContext = {
  db: SupabaseClient;
  provider: EsignProvider;
};

function readErrorMessage(error: unknown): string | null {
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return null;
}

function isMissingRpc(error: unknown, fnName: string) {
  const message = readErrorMessage(error);
  if (!message) return false;
  return message.includes(`Could not find the function public.${fnName}`)
    || message.includes(`function public.${fnName}`)
    || message.includes(`function ${fnName}`);
}

export async function createEnvelope(
  ctx: EnvelopeContext,
  args: CreateEnvelopeArgs,
  initiatedBy?: string | null,
): Promise<{ envelope: EnvelopeRecord; signers: SignerRecord[] }> {
  if (!args.signers.length) {
    throw new Error("createEnvelope: at least one signer required");
  }

  const envelope = await createEnvelopeDraft(ctx.db, {
    tenantId: args.tenantId,
    documentId: args.documentId ?? null,
    subjectKind: args.subject.kind,
    subjectId: args.subject.id,
    provider: ctx.provider.name,
    subjectEmailTo: args.signers[0]?.email ?? null,
    initiatedBy: initiatedBy ?? null,
    metadata: args.metadata ?? {},
  });

  let providerResult;
  try {
    providerResult = await ctx.provider.createEnvelope(args);
  } catch (err) {
    await markEnvelopeFailed(ctx.db, envelope.id, String(err));
    throw err;
  }

  return finalizeEnvelopeCreation(ctx.db, {
    envelopeId: envelope.id,
    providerEnvelopeId: providerResult.providerEnvelopeId,
    status: providerResult.initialStatus,
    embedUrl: providerResult.embedUrl,
    signers: providerResult.signers.map((signer, index) => ({
      role: signer.role,
      email: signer.email,
      full_name: signer.fullName ?? null,
      status: "sent",
      ordering: signer.ordering ?? index + 1,
    })),
  });
}

export async function applyWebhook(
  ctx: EnvelopeContext,
  event: WebhookEvent,
): Promise<{ envelope: EnvelopeRecord | null; updatedSigner: SignerRecord | null }> {
  if (!event.envelopeProviderId) {
    return { envelope: null, updatedSigner: null };
  }

  const { data: envelope, error } = await ctx.db
    .from("signature_envelopes")
    .select(
      "id, tenant_id, document_id, subject_kind, subject_id, provider, provider_envelope_id, status, initiated_at, completed_at, cancelled_at, embed_url, download_url, audit_url, metadata",
    )
    .eq("provider", ctx.provider.name)
    .eq("provider_envelope_id", event.envelopeProviderId)
    .maybeSingle();

  if (error) {
    throw new Error(`envelope lookup failed: ${error.message}`);
  }
  if (!envelope) {
    return { envelope: null, updatedSigner: null };
  }

  if (event.envelopeStatus) {
    const update: Record<string, unknown> = { status: event.envelopeStatus };
    if (event.envelopeStatus === "signed" && !envelope.completed_at) {
      update.completed_at = event.occurredAt;
    }
    if (event.envelopeStatus === "voided" && !envelope.cancelled_at) {
      update.cancelled_at = event.occurredAt;
    }
    const { error: envUpdateError } = await ctx.db
      .from("signature_envelopes")
      .update(update)
      .eq("id", envelope.id);
    if (envUpdateError) {
      throw new Error(`envelope status update failed: ${envUpdateError.message}`);
    }
  }

  const signerUpdates = event.signerUpdates.length > 0
    ? event.signerUpdates
    : event.signerEmail && event.signerStatus
      ? [{ email: event.signerEmail, status: event.signerStatus }]
      : [];

  let updatedSigner: SignerRecord | null = null;
  for (const update of signerUpdates) {
    const { data: signerRow, error: signerError } = await ctx.db
      .from("signature_signers")
      .update({
        status: update.status,
        signed_at: update.status === "signed" ? event.occurredAt : null,
        declined_at: update.status === "declined" ? event.occurredAt : null,
      })
      .eq("envelope_id", envelope.id)
      .ilike("email", update.email)
      .select(
        "id, envelope_id, role, email, full_name, status, signed_at, declined_at, decline_reason, ordering",
      )
      .maybeSingle();
    if (signerError) {
      throw new Error(`signer update failed: ${signerError.message}`);
    }
    if (signerRow) {
      updatedSigner = mapSigner(signerRow as Record<string, unknown>);
    }
  }

  return {
    envelope: mapEnvelope({ ...envelope, status: event.envelopeStatus ?? envelope.status } as Record<string, unknown>),
    updatedSigner,
  };
}

function readRpcRecord(value: unknown, fallbackMessage: string) {
  const row = Array.isArray(value) ? value[0] : value;
  if (!isNonArrayRecord(row)) {
    throw new Error(fallbackMessage);
  }
  return row;
}

async function createEnvelopeDraft(
  db: SupabaseClient,
  args: {
    tenantId: string;
    documentId: string | null;
    subjectKind: string;
    subjectId: string;
    provider: string;
    subjectEmailTo: string | null;
    initiatedBy: string | null;
    metadata: Record<string, unknown>;
  },
) {
  const { data, error } = await db.rpc("esign_create_envelope_draft", {
    p_tenant_id: args.tenantId,
    p_document_id: args.documentId,
    p_subject_kind: args.subjectKind,
    p_subject_id: args.subjectId,
    p_provider: args.provider,
    p_subject_email_to: args.subjectEmailTo,
    p_initiated_by: args.initiatedBy,
    p_metadata: args.metadata,
  });

  if (error) {
    if (isMissingRpc(error, "esign_create_envelope_draft")) {
      const { data: inserted, error: insertError } = await db
        .from("signature_envelopes")
        .insert({
          tenant_id: args.tenantId,
          document_id: args.documentId,
          subject_kind: args.subjectKind,
          subject_id: args.subjectId,
          provider: args.provider,
          status: "created",
          subject_email_to: args.subjectEmailTo,
          initiated_by: args.initiatedBy,
          metadata: args.metadata ?? {},
        })
        .select("*")
        .single();

      if (insertError || !inserted) {
        throw new Error(insertError?.message || "envelope insert failed");
      }

      return mapEnvelope(readRpcRecord(inserted, "envelope insert failed"));
    }
    throw new Error(error.message || "envelope insert failed");
  }

  return mapEnvelope(readRpcRecord(data, "envelope insert failed"));
}

async function finalizeEnvelopeCreation(
  db: SupabaseClient,
  args: {
    envelopeId: string;
    providerEnvelopeId: string;
    status: EnvelopeStatus;
    embedUrl: string | null;
    signers: Array<Record<string, unknown>>;
  },
): Promise<{ envelope: EnvelopeRecord; signers: SignerRecord[] }> {
  const { data, error } = await db.rpc("esign_finalize_envelope_creation", {
    p_envelope_id: args.envelopeId,
    p_provider_envelope_id: args.providerEnvelopeId,
    p_status: args.status,
    p_embed_url: args.embedUrl,
    p_signers: args.signers,
  });

  if (error) {
    if (isMissingRpc(error, "esign_finalize_envelope_creation")) {
      const { data: updatedEnvelope, error: updateError } = await db
        .from("signature_envelopes")
        .update({
          provider_envelope_id: args.providerEnvelopeId,
          status: args.status,
          embed_url: args.embedUrl,
        })
        .eq("id", args.envelopeId)
        .select("*")
        .single();

      if (updateError || !updatedEnvelope) {
        throw new Error(updateError?.message || "envelope provider sync failed");
      }

      const signerRows = args.signers.map((signer, index) => ({
        envelope_id: args.envelopeId,
        role: typeof signer.role === "string" ? signer.role : `signer-${index + 1}`,
        email: typeof signer.email === "string" ? signer.email : "",
        full_name: typeof signer.full_name === "string" ? signer.full_name : null,
        status: typeof signer.status === "string" ? signer.status : "sent",
        ordering: typeof signer.ordering === "number" ? signer.ordering : index + 1,
      }));

      const { data: insertedSigners, error: signerError } = await db
        .from("signature_signers")
        .insert(signerRows)
        .select("*");

      if (signerError) {
        throw new Error(signerError.message || "envelope signers insert failed");
      }

      return {
        envelope: mapEnvelope(readRpcRecord(updatedEnvelope, "envelope provider sync failed: missing envelope")),
        signers: Array.isArray(insertedSigners)
          ? insertedSigners.map((row) => mapSigner(readRpcRecord(row, "envelope signers insert failed")))
          : [],
      };
    }
    throw new Error(error.message || "envelope provider sync failed");
  }

  const payload = readRpcRecord(data, "envelope provider sync failed");
  const envelope = mapEnvelope(readRpcRecord(payload.envelope, "envelope provider sync failed: missing envelope"));
  const signers = Array.isArray(payload.signers)
    ? payload.signers.map((row) => mapSigner(readRpcRecord(row, "envelope signers insert failed")))
    : [];

  return { envelope, signers };
}

async function markEnvelopeFailed(db: SupabaseClient, envelopeId: string, errorMessage: string) {
  const { error } = await db.rpc("esign_mark_envelope_failed", {
    p_envelope_id: envelopeId,
    p_error_message: errorMessage,
  });

  if (error) {
    if (isMissingRpc(error, "esign_mark_envelope_failed")) {
      const { error: updateError } = await db
        .from("signature_envelopes")
        .update({
          status: "failed",
          metadata: { error: errorMessage },
        })
        .eq("id", envelopeId);

      if (updateError) {
        throw new Error(updateError.message || "failed to mark envelope as failed");
      }
      return;
    }
    throw new Error(error.message || "failed to mark envelope as failed");
  }
}

function mapEnvelope(row: Record<string, unknown>): EnvelopeRecord {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    documentId: row.document_id == null ? null : String(row.document_id),
    subjectKind: String(row.subject_kind),
    subjectId: String(row.subject_id),
    provider: String(row.provider),
    providerEnvelopeId: row.provider_envelope_id == null ? null : String(row.provider_envelope_id),
    status: row.status as EnvelopeStatus,
    initiatedAt: String(row.initiated_at),
    completedAt: row.completed_at == null ? null : String(row.completed_at),
    cancelledAt: row.cancelled_at == null ? null : String(row.cancelled_at),
    embedUrl: row.embed_url == null ? null : String(row.embed_url),
    downloadUrl: row.download_url == null ? null : String(row.download_url),
    auditUrl: row.audit_url == null ? null : String(row.audit_url),
    metadata: isNonArrayRecord(row.metadata)
      ? row.metadata
      : {},
  };
}

function mapSigner(row: Record<string, unknown>): SignerRecord {
  return {
    id: String(row.id),
    envelopeId: String(row.envelope_id),
    role: String(row.role),
    email: String(row.email),
    fullName: row.full_name == null ? null : String(row.full_name),
    status: row.status as SignerRecord["status"],
    signedAt: row.signed_at == null ? null : String(row.signed_at),
    declinedAt: row.declined_at == null ? null : String(row.declined_at),
    declineReason: row.decline_reason == null ? null : String(row.decline_reason),
    ordering: typeof row.ordering === "number" ? row.ordering : 1,
  };
}
