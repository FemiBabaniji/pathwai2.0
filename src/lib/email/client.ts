import { Resend, type Tag } from "resend";
import { getLogger } from "@/lib/observability/logger";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import {
  buildDmarcRecord,
  buildFromAddress,
  buildTags,
  clearDefaultDomain,
  deriveRecordStatus,
  mapDomain,
  type DomainDb,
} from "./client-domain-helpers";
import { findActiveEmailSuppressions } from "./suppression";
export type { TenantSendingDomainSummary } from "./client-domain-helpers";

export type ManagedEmailInput = {
  tenantId?: string | null;
  from?: string;
  fromName?: string | null;
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  replyTo?: string | string[] | null;
  headers?: Record<string, string>;
  tags?: Tag[];
};

export type ManagedEmailResult =
  | { success: true; providerMessageId: string | null; fromAddress: string; dryRun?: boolean }
  | { success: false; error: string; fromAddress?: string; suppressedRecipients?: string[] };

let resend: Resend | null = null;

export function normalizeEmailRecipient(value: string) {
  return value.trim().toLowerCase();
}

export function extractEmailDomain(value: string) {
  const [, domain = ""] = normalizeEmailRecipient(value).split("@");
  return domain || null;
}

export function getResendClient() {
  if (!process.env.RESEND_API_KEY) return null;
  if (!resend) resend = new Resend(process.env.RESEND_API_KEY);
  return resend;
}

export function getResendWebhookVerifier() {
  return new Resend();
}

export function resolveEmailAdminDb() {
  return getDemoAdminClient() as DomainDb | null;
}

function allowEmailDryRun() {
  return process.env.ALLOW_EMAIL_DRY_RUN === "true";
}

export async function listTenantSendingDomains(db: DomainDb, tenantId: string) {
  const { data, error } = await db.from("email_sending_domains").select("*").eq("tenant_id", tenantId).order("is_default", { ascending: false }).order("created_at", { ascending: false });
  if (error) throw new Error(error.message || "Failed to load sending domains");
  return ((data ?? []) as Record<string, unknown>[]).map(mapDomain);
}

export async function getTenantDefaultSendingDomain(db: DomainDb, tenantId: string) {
  const { data, error } = await db.from("email_sending_domains").select("*").eq("tenant_id", tenantId).eq("is_default", true).maybeSingle();
  if (error) throw new Error(error.message || "Failed to load default sending domain");
  return data ? mapDomain(data as Record<string, unknown>) : null;
}

export async function syncTenantSendingDomain(db: DomainDb, domainId: string, actorUserId?: string | null) {
  const { data, error } = await db.from("email_sending_domains").select("*").eq("id", domainId).maybeSingle();
  if (error || !data) throw new Error(error?.message || "Sending domain not found");
  const local = mapDomain(data as Record<string, unknown>);
  const client = getResendClient();
  if (!client || !local.providerDomainId) throw new Error("Resend domain API is not configured");
  const response = await client.domains.get(local.providerDomainId);
  if (response.error || !response.data) throw new Error(response.error?.message || "Failed to sync sending domain");
  const updated = await db.from("email_sending_domains").update({
    domain: response.data.name,
    status: response.data.status,
    region: response.data.region,
    dmarc_record: buildDmarcRecord(response.data.name),
    spf_status: deriveRecordStatus(response.data.records, "SPF"),
    dkim_status: deriveRecordStatus(response.data.records, "DKIM"),
    dns_records: response.data.records,
    verified_at: response.data.status === "verified" ? new Date().toISOString() : null,
    last_synced_at: new Date().toISOString(),
    last_error: null,
    metadata: { capabilities: response.data.capabilities },
    updated_by: actorUserId ?? null,
  }).eq("id", local.id).select("*").single();
  if (updated.error || !updated.data) throw new Error(updated.error?.message || "Failed to update sending domain");
  return mapDomain(updated.data as Record<string, unknown>);
}

export async function provisionTenantSendingDomain(
  db: DomainDb,
  args: { tenantId: string; domain: string; actorUserId?: string | null; makeDefault?: boolean },
) {
  const domain = args.domain.trim().toLowerCase();
  const { data: existing, error: existingError } = await db.from("email_sending_domains").select("*").eq("tenant_id", args.tenantId).eq("domain", domain).maybeSingle();
  if (existingError) throw new Error(existingError.message || "Failed to inspect existing sending domains");
  if (existing) {
    if (args.makeDefault !== false && existing.is_default !== true) {
      await clearDefaultDomain(db, args.tenantId, String(existing.id));
      await db.from("email_sending_domains").update({
        is_default: true,
        updated_by: args.actorUserId ?? null,
      }).eq("id", existing.id);
    }
    return syncTenantSendingDomain(db, String(existing.id), args.actorUserId ?? null);
  }

  const client = getResendClient();
  if (!client) throw new Error("RESEND_API_KEY is not configured");
  const response = await client.domains.create({ name: domain, openTracking: true, clickTracking: true });
  if (response.error || !response.data) throw new Error(response.error?.message || "Failed to provision sending domain");
  if (args.makeDefault !== false) await clearDefaultDomain(db, args.tenantId);
  const result = await db.from("email_sending_domains").insert({
    tenant_id: args.tenantId,
    domain: response.data.name,
    provider: "resend",
    provider_domain_id: response.data.id,
    status: response.data.status,
    region: response.data.region,
    is_default: args.makeDefault !== false,
    dmarc_record: buildDmarcRecord(response.data.name),
    spf_status: deriveRecordStatus(response.data.records, "SPF"),
    dkim_status: deriveRecordStatus(response.data.records, "DKIM"),
    dns_records: response.data.records,
    verified_at: response.data.status === "verified" ? new Date().toISOString() : null,
    last_synced_at: new Date().toISOString(),
    metadata: { capabilities: response.data.capabilities },
    created_by: args.actorUserId ?? null,
    updated_by: args.actorUserId ?? null,
  }).select("*").single();
  if (result.error || !result.data) throw new Error(result.error?.message || "Failed to save sending domain");
  return mapDomain(result.data as Record<string, unknown>);
}

export async function verifyTenantSendingDomain(
  db: DomainDb,
  args: { domainId: string; actorUserId?: string | null },
) {
  const { data, error } = await db.from("email_sending_domains").select("*").eq("id", args.domainId).maybeSingle();
  if (error || !data) throw new Error(error?.message || "Sending domain not found");
  const local = mapDomain(data as Record<string, unknown>);
  const client = getResendClient();
  if (!client || !local.providerDomainId) throw new Error("Resend domain API is not configured");
  const response = await client.domains.verify(local.providerDomainId);
  if (response.error) throw new Error(response.error.message || "Failed to verify sending domain");
  return syncTenantSendingDomain(db, local.id, args.actorUserId ?? null);
}

export async function sendManagedEmail(args: ManagedEmailInput): Promise<ManagedEmailResult> {
  const recipients = (Array.isArray(args.to) ? args.to : [args.to]).map(normalizeEmailRecipient).filter(Boolean);
  if (recipients.length === 0) return { success: false, error: "At least one recipient is required" };

  const db = args.tenantId ? resolveEmailAdminDb() : null;

  if (args.tenantId && db) {
    const suppressions = await findActiveEmailSuppressions(db, { tenantId: args.tenantId, emails: recipients });
    if (suppressions.length > 0) {
      return {
        success: false,
        error: "Recipient is suppressed",
        suppressedRecipients: suppressions.map((row) => row.email),
      };
    }
  }

  const client = getResendClient();
  if (!client) {
    const fromAddress = args.from || "CoArray <noreply@artefact.so>";
    if (!allowEmailDryRun()) {
      getLogger({ component: "email.client" }).warn(
        { recipients, subject: args.subject },
        "Resend is not configured; refusing to treat email delivery as successful",
      );
      return { success: false, error: "RESEND_API_KEY is not configured", fromAddress };
    }

    getLogger({ component: "email.client" }).warn(
      { recipients, subject: args.subject },
      "Resend is not configured; email delivery is running in explicit dry-run mode",
    );
    return { success: true, providerMessageId: null, fromAddress, dryRun: true };
  }

  if (args.tenantId && !db) {
    return { success: false, error: "Deliverability state is unavailable; refusing to send live email" };
  }

  const defaultDomain = args.tenantId && db ? await getTenantDefaultSendingDomain(db, args.tenantId) : null;
  const fromAddress = buildFromAddress({
    fallbackFrom: args.from,
    fromName: args.fromName ?? null,
    domain: defaultDomain?.status === "verified" ? defaultDomain.domain : null,
  });

  const payload = {
    from: fromAddress,
    to: recipients,
    subject: args.subject,
    html: args.html,
    text: args.text,
    reply_to: args.replyTo ?? undefined,
    headers: args.headers,
    tags: buildTags({ tenantId: args.tenantId ?? null, tags: args.tags }),
  } as Parameters<typeof client.emails.send>[0];

  const response = await client.emails.send(payload);

  if (response.error) {
    return { success: false, error: response.error.message || "Failed to send email", fromAddress };
  }

  return { success: true, providerMessageId: response.data?.id ?? null, fromAddress };
}
