import type { DomainDeletedEvent, DomainRecords, WebhookEventPayload } from "resend";
import { captureException } from "@/lib/observability/sentry";
import { getLogger } from "@/lib/observability/logger";
import { extractEmailDomain, getResendWebhookVerifier } from "./client";
import { addEmailSuppression, normalizeEmailAddress, type EmailSuppressionDb } from "./suppression";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type BounceDb = EmailSuppressionDb & { from: (table: string) => any };

export type ResendWebhookProcessingResult = { eventType: string; tenantId: string | null; rowsRecorded: number; suppressionsAdded: number };

export function categorizeResendBounce(bounce: { type?: string; subType?: string; message?: string }) {
  const haystack = [bounce.type, bounce.subType, bounce.message]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .join(" ")
    .toLowerCase();

  if (
    haystack.includes("hard")
    || haystack.includes("permanent")
    || haystack.includes("invalid")
    || haystack.includes("recipient")
    || haystack.includes("not exist")
  ) {
    return "hard" as const;
  }

  return "soft" as const;
}

export function verifyResendWebhookSignature(args: { payload: string; webhookSecret?: string | null; headers: { id: string | null; timestamp: string | null; signature: string | null } }): { ok: true; event: WebhookEventPayload } | { ok: false; message: string } {
  const webhookSecret = args.webhookSecret?.trim();
  if (!webhookSecret) {
    return { ok: false, message: "Webhook signing secret is not configured" };
  }

  if (!args.headers.id || !args.headers.timestamp || !args.headers.signature) {
    return { ok: false, message: "Missing required Resend webhook headers" };
  }

  try {
    const event = getResendWebhookVerifier().webhooks.verify({
      payload: args.payload,
      headers: {
        id: args.headers.id,
        timestamp: args.headers.timestamp,
        signature: args.headers.signature,
      },
      webhookSecret,
    });

    return { ok: true, event };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "Invalid signature" };
  }
}

async function resolveTenantId(db: BounceDb, event: Extract<WebhookEventPayload, { data: { from: string } }>) {
  const tags = (event.data as { tags?: Record<string, string> }).tags;
  const taggedTenantId = tags && typeof tags.tenant_id === "string"
    ? tags.tenant_id.trim()
    : null;
  if (taggedTenantId) return taggedTenantId;

  const domain = extractEmailDomain(event.data.from);
  if (!domain) return null;

  const { data, error } = await db.from("email_sending_domains").select("tenant_id").eq("domain", domain).maybeSingle();
  if (error) throw new Error(error.message || "Failed to resolve tenant for webhook event");
  return typeof data?.tenant_id === "string" ? data.tenant_id : null;
}

function buildDmarcRecord(domain: string) {
  return `v=DMARC1; p=quarantine; adkim=s; aspf=s; rua=mailto:dmarc@${domain}`;
}

function deriveStatus(records: DomainRecords[], recordType: "SPF" | "DKIM") {
  const filtered = records.filter((record) => record.record === recordType);
  if (filtered.length === 0) return null;
  return filtered.every((record) => record.status === "verified")
    ? "verified"
    : filtered.some((record) => record.status === "failed")
      ? "failed"
      : "pending";
}

async function persistDomainEvent(db: BounceDb, event: { type: string; data: { id: string; name?: string; status?: string; records?: DomainRecords[] } }) {
  if (event.type === "domain.deleted") {
    const deleted = event as DomainDeletedEvent;
    await db.from("email_sending_domains").update({
      status: "disabled",
      last_error: "Domain deleted in Resend",
      last_synced_at: new Date().toISOString(),
    }).eq("provider_domain_id", deleted.data.id);
    return;
  }

  await db.from("email_sending_domains").update({
    domain: event.data.name,
    status: event.data.status,
    dmarc_record: buildDmarcRecord(event.data.name || ""),
    spf_status: deriveStatus(event.data.records ?? [], "SPF"),
    dkim_status: deriveStatus(event.data.records ?? [], "DKIM"),
    dns_records: event.data.records ?? [],
    verified_at: event.data.status === "verified" ? new Date().toISOString() : null,
    last_synced_at: new Date().toISOString(),
    last_error: event.data.status === "failed" ? "Resend domain verification failed" : null,
  }).eq("provider_domain_id", event.data.id);
}

async function persistEmailRows(db: BounceDb, args: { tenantId: string | null; event: Extract<WebhookEventPayload, { data: { email_id: string; from: string; to: string[]; subject: string } }>; bounceCategory: "hard" | "soft" | "complaint" | null }) {
  const recipients = (args.event.data.to ?? []).map((value) => normalizeEmailAddress(value)).filter(Boolean);
  const rows = (recipients.length > 0 ? recipients : [""]).map((recipientEmail) => ({
    tenant_id: args.tenantId,
    provider: "resend",
    provider_message_id: args.event.data.email_id,
    event_type: args.event.type,
    recipient_email: recipientEmail,
    sender_email: args.event.data.from,
    subject: args.event.data.subject,
    bounce_category: args.bounceCategory,
    event_created_at: args.event.created_at,
    processed_at: new Date().toISOString(),
    tags: ((args.event.data as { tags?: Record<string, string> }).tags ?? {}),
    payload: args.event,
  }));

  const { error } = await db.from("email_delivery_events").upsert(rows, {
    onConflict: "provider,event_type,provider_message_id,recipient_email",
  });
  if (error) throw new Error(error.message || "Failed to persist email delivery events");
  return recipients;
}

async function countSoftBounces(db: BounceDb, tenantId: string, email: string) {
  const { data, error } = await db
    .from("email_delivery_events")
    .select("id")
    .eq("tenant_id", tenantId)
    .eq("recipient_email", email)
    .eq("event_type", "email.bounced")
    .eq("bounce_category", "soft");

  if (error) throw new Error(error.message || "Failed to count soft bounces");
  return (data ?? []).length;
}

export async function processResendWebhookEvent(db: BounceDb, event: WebhookEventPayload): Promise<ResendWebhookProcessingResult> {
  if (event.type.startsWith("domain.")) {
    await persistDomainEvent(db, event as Extract<WebhookEventPayload, { data: { id: string; name: string; status: string; records: DomainRecords[] } }>);
    return { eventType: event.type, tenantId: null, rowsRecorded: 0, suppressionsAdded: 0 };
  }

  const emailEvent = event as Extract<WebhookEventPayload, { data: { email_id: string; from: string; to: string[]; subject: string } }>;
  if (!emailEvent.data?.email_id) {
    return { eventType: event.type, tenantId: null, rowsRecorded: 0, suppressionsAdded: 0 };
  }

  const tenantId = await resolveTenantId(db, emailEvent);
  const bounceCategory = event.type === "email.complained"
    ? "complaint"
    : event.type === "email.bounced"
      ? categorizeResendBounce((event as { data: { bounce?: { type?: string; subType?: string; message?: string } } }).data.bounce ?? {})
      : null;
  const recipients = await persistEmailRows(db, { tenantId, event: emailEvent, bounceCategory });

  let suppressionsAdded = 0;
  const softBounceThreshold = Number.parseInt(process.env.EMAIL_SOFT_BOUNCE_SUPPRESSION_THRESHOLD || "3", 10) || 3;

  if (tenantId && (event.type === "email.bounced" || event.type === "email.complained")) {
    for (const recipient of recipients) {
      if (event.type === "email.complained") {
        await addEmailSuppression(db, {
          tenantId,
          email: recipient,
          reason: "spam_complaint",
          justification: "Auto-suppressed after complaint webhook",
          lastEventAt: event.created_at,
          metadata: { provider: "resend", messageId: emailEvent.data.email_id, eventType: event.type },
        });
        suppressionsAdded += 1;
        continue;
      }

      if (bounceCategory === "hard") {
        await addEmailSuppression(db, {
          tenantId,
          email: recipient,
          reason: "hard_bounce",
          justification: "Auto-suppressed after hard bounce webhook",
          bounceCount: 1,
          lastEventAt: event.created_at,
          metadata: { provider: "resend", messageId: emailEvent.data.email_id, eventType: event.type },
        });
        suppressionsAdded += 1;
        continue;
      }

      const softBounceCount = await countSoftBounces(db, tenantId, recipient);
      if (softBounceCount >= softBounceThreshold) {
        await addEmailSuppression(db, {
          tenantId,
          email: recipient,
          reason: "soft_bounce_threshold",
          justification: `Auto-suppressed after ${softBounceCount} soft bounces`,
          bounceCount: softBounceCount,
          lastEventAt: event.created_at,
          metadata: { provider: "resend", messageId: emailEvent.data.email_id, eventType: event.type, softBounceThreshold },
        });
        suppressionsAdded += 1;
      }
    }
  }

  if (tenantId && event.type === "email.complained") {
    await captureException(new Error("Email spam complaint received"), {
      tags: { category: "email_deliverability", tenant_id: tenantId, event_type: event.type },
      extra: { tenantId, recipients, messageId: emailEvent.data.email_id },
      fingerprint: ["email-deliverability", tenantId, "complaint"],
    });
  }

  getLogger({ component: "email.bounces" }).info({ tenantId, eventType: event.type, rowsRecorded: recipients.length, suppressionsAdded }, "Processed Resend webhook event");

  return { eventType: event.type, tenantId, rowsRecorded: recipients.length, suppressionsAdded };
}
