import { captureException } from "@/lib/observability/sentry";
import { getLogger } from "@/lib/observability/logger";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ReputationDb = { from: (table: string) => any };

type ReputationRow = {
  tenant_id: string | null;
  event_type: string;
  provider_message_id: string | null;
  recipient_email: string | null;
};

export type EmailReputationSnapshot = {
  tenantId: string;
  windowStartedAt: string;
  windowEndedAt: string;
  sentCount: number;
  deliveredCount: number;
  bouncedCount: number;
  complaintCount: number;
  suppressedCount: number;
  deliveryRate: number;
  bounceRate: number;
  complaintRate: number;
  status: "healthy" | "warning" | "critical";
  alertTriggered: boolean;
};

export type EmailReputationRunResult = {
  checkedTenants: number;
  alertsTriggered: number;
  snapshots: EmailReputationSnapshot[];
};

function readThreshold(name: string, fallback: number) {
  const value = process.env[name];
  if (!value) return fallback;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toRate(value: number, total: number) {
  return total > 0 ? Number((value / total).toFixed(5)) : 0;
}

function attemptId(row: ReputationRow) {
  return `${row.provider_message_id || "unknown"}:${row.recipient_email || "unknown"}`;
}

function determineStatus(args: {
  deliveryRate: number;
  bounceRate: number;
  complaintRate: number;
}) {
  const deliveryMin = readThreshold("EMAIL_REPUTATION_DELIVERY_RATE_MIN", 0.95);
  const bounceMax = readThreshold("EMAIL_REPUTATION_BOUNCE_RATE_MAX", 0.05);
  const complaintMax = readThreshold("EMAIL_REPUTATION_COMPLAINT_RATE_MAX", 0.001);

  if (args.deliveryRate < deliveryMin || args.bounceRate > bounceMax || args.complaintRate > complaintMax) {
    return "critical" as const;
  }

  if (
    args.deliveryRate < Math.min(0.99, deliveryMin + 0.02)
    || args.bounceRate > Math.max(0, bounceMax * 0.5)
    || args.complaintRate > Math.max(0, complaintMax * 0.5)
  ) {
    return "warning" as const;
  }

  return "healthy" as const;
}

export async function runEmailReputationCheck(
  db: ReputationDb,
  args?: {
    tenantId?: string | null;
    lookbackHours?: number;
    now?: Date;
  },
): Promise<EmailReputationRunResult> {
  const now = args?.now ?? new Date();
  const lookbackHours = args?.lookbackHours ?? 24;
  const windowEndedAt = now.toISOString();
  const windowStartedAt = new Date(now.getTime() - lookbackHours * 60 * 60 * 1000).toISOString();

  let query = db
    .from("email_delivery_events")
    .select("tenant_id, event_type, provider_message_id, recipient_email")
    .gte("event_created_at", windowStartedAt);
  if (args?.tenantId) {
    query = query.eq("tenant_id", args.tenantId);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || "Failed to load email delivery events");
  }

  const rows = ((data ?? []) as Record<string, unknown>[])
    .map((row) => ({
      tenant_id: typeof row.tenant_id === "string" ? row.tenant_id : null,
      event_type: String(row.event_type ?? ""),
      provider_message_id: typeof row.provider_message_id === "string" ? row.provider_message_id : null,
      recipient_email: typeof row.recipient_email === "string" ? row.recipient_email : null,
    }))
    .filter((row) => row.tenant_id);

  const byTenant = new Map<string, ReputationRow[]>();
  for (const row of rows) {
    const tenantId = row.tenant_id as string;
    byTenant.set(tenantId, [...(byTenant.get(tenantId) ?? []), row]);
  }

  const snapshots: EmailReputationSnapshot[] = [];
  let alertsTriggered = 0;

  for (const [tenantId, tenantRows] of Array.from(byTenant.entries())) {
    const sent = new Set<string>();
    const delivered = new Set<string>();
    const bounced = new Set<string>();
    const complained = new Set<string>();
    const suppressed = new Set<string>();

    for (const row of tenantRows) {
      const id = attemptId(row);
      if (["email.sent", "email.delivered", "email.bounced", "email.complained", "email.failed", "email.suppressed"].includes(row.event_type)) {
        sent.add(id);
      }
      if (row.event_type === "email.delivered") delivered.add(id);
      if (row.event_type === "email.bounced") bounced.add(id);
      if (row.event_type === "email.complained") complained.add(id);
      if (row.event_type === "email.suppressed") suppressed.add(id);
    }

    if (sent.size === 0) continue;
    const deliveryRate = toRate(delivered.size, sent.size);
    const bounceRate = toRate(bounced.size, sent.size);
    const complaintRate = toRate(complained.size, sent.size);
    const status = determineStatus({ deliveryRate, bounceRate, complaintRate });
    const alertTriggered = status === "critical";

    const snapshot: EmailReputationSnapshot = {
      tenantId,
      windowStartedAt,
      windowEndedAt,
      sentCount: sent.size,
      deliveredCount: delivered.size,
      bouncedCount: bounced.size,
      complaintCount: complained.size,
      suppressedCount: suppressed.size,
      deliveryRate,
      bounceRate,
      complaintRate,
      status,
      alertTriggered,
    };
    snapshots.push(snapshot);

    if (alertTriggered) {
      alertsTriggered += 1;
      await captureException(new Error("Email reputation dropped below threshold"), {
        tags: { category: "email_deliverability", tenant_id: tenantId, status },
        extra: snapshot,
        fingerprint: ["email-deliverability", tenantId, windowStartedAt],
      });
    }
  }

  if (snapshots.length > 0) {
    const { error: upsertError } = await db.from("email_reputation_daily").upsert(
      snapshots.map((snapshot) => ({
        tenant_id: snapshot.tenantId,
        window_started_at: snapshot.windowStartedAt,
        window_ended_at: snapshot.windowEndedAt,
        sent_count: snapshot.sentCount,
        delivered_count: snapshot.deliveredCount,
        bounced_count: snapshot.bouncedCount,
        complaint_count: snapshot.complaintCount,
        suppressed_count: snapshot.suppressedCount,
        delivery_rate: snapshot.deliveryRate,
        bounce_rate: snapshot.bounceRate,
        complaint_rate: snapshot.complaintRate,
        status: snapshot.status,
        alert_triggered: snapshot.alertTriggered,
        details: { sampleSize: snapshot.sentCount },
      })),
      { onConflict: "tenant_id,window_started_at,window_ended_at" },
    );
    if (upsertError) {
      throw new Error(upsertError.message || "Failed to store reputation snapshots");
    }
  }

  getLogger({ component: "email.reputation" }).info(
    { checkedTenants: snapshots.length, alertsTriggered, lookbackHours },
    "Completed email reputation check",
  );

  return {
    checkedTenants: snapshots.length,
    alertsTriggered,
    snapshots,
  };
}
