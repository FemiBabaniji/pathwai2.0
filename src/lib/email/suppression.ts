export type EmailSuppressionReason =
  | "hard_bounce"
  | "soft_bounce_threshold"
  | "spam_complaint"
  | "manual";

export type EmailSuppressionAction = "added" | "removed";

export type EmailSuppressionRecord = {
  id: string;
  tenant_id: string;
  email: string;
  reason: EmailSuppressionReason;
  source_event_id: string | null;
  is_active: boolean;
  suppressed_at: string;
  unsuppressed_at: string | null;
  unsuppressed_by: string | null;
  unsuppression_reason: string | null;
  bounce_count: number;
  last_event_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type EmailSuppressionAuditRecord = {
  id: string;
  tenant_id: string;
  suppression_id: string;
  email: string;
  action: EmailSuppressionAction;
  reason: string | null;
  actor_user_id: string | null;
  justification: string | null;
  source_event_id: string | null;
  snapshot: Record<string, unknown>;
  created_at: string;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type EmailSuppressionDb = { from: (table: string) => any };

function mapSuppression(row: Record<string, unknown>): EmailSuppressionRecord {
  return {
    id: String(row.id),
    tenant_id: String(row.tenant_id),
    email: String(row.email),
    reason: row.reason as EmailSuppressionReason,
    source_event_id: typeof row.source_event_id === "string" ? row.source_event_id : null,
    is_active: row.is_active !== false,
    suppressed_at: String(row.suppressed_at ?? new Date(0).toISOString()),
    unsuppressed_at: typeof row.unsuppressed_at === "string" ? row.unsuppressed_at : null,
    unsuppressed_by: typeof row.unsuppressed_by === "string" ? row.unsuppressed_by : null,
    unsuppression_reason: typeof row.unsuppression_reason === "string" ? row.unsuppression_reason : null,
    bounce_count: typeof row.bounce_count === "number" ? row.bounce_count : 0,
    last_event_at: typeof row.last_event_at === "string" ? row.last_event_at : null,
    metadata: row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
      ? row.metadata as Record<string, unknown>
      : {},
    created_at: String(row.created_at ?? new Date(0).toISOString()),
    updated_at: String(row.updated_at ?? new Date(0).toISOString()),
  };
}

function mapAudit(row: Record<string, unknown>): EmailSuppressionAuditRecord {
  return {
    id: String(row.id),
    tenant_id: String(row.tenant_id),
    suppression_id: String(row.suppression_id),
    email: String(row.email),
    action: row.action as EmailSuppressionAction,
    reason: typeof row.reason === "string" ? row.reason : null,
    actor_user_id: typeof row.actor_user_id === "string" ? row.actor_user_id : null,
    justification: typeof row.justification === "string" ? row.justification : null,
    source_event_id: typeof row.source_event_id === "string" ? row.source_event_id : null,
    snapshot: row.snapshot && typeof row.snapshot === "object" && !Array.isArray(row.snapshot)
      ? row.snapshot as Record<string, unknown>
      : {},
    created_at: String(row.created_at ?? new Date(0).toISOString()),
  };
}

export function normalizeEmailAddress(value: string) {
  return value.trim().toLowerCase();
}

async function recordAudit(
  db: EmailSuppressionDb,
  args: {
    tenantId: string;
    suppressionId: string;
    email: string;
    action: EmailSuppressionAction;
    reason: string | null;
    actorUserId?: string | null;
    justification?: string | null;
    sourceEventId?: string | null;
    snapshot: Record<string, unknown>;
  },
) {
  const { error } = await db.from("email_suppression_audit_events").insert({
    tenant_id: args.tenantId,
    suppression_id: args.suppressionId,
    email: args.email,
    action: args.action,
    reason: args.reason,
    actor_user_id: args.actorUserId ?? null,
    justification: args.justification ?? null,
    source_event_id: args.sourceEventId ?? null,
    snapshot: args.snapshot,
  });

  if (error) {
    throw new Error(error.message || "Failed to record suppression audit event");
  }
}

export async function listEmailSuppressions(
  db: EmailSuppressionDb,
  args: {
    tenantId: string;
    activeOnly?: boolean;
    emails?: string[];
    limit?: number;
  },
): Promise<EmailSuppressionRecord[]> {
  let query = db.from("email_suppressions").select("*").eq("tenant_id", args.tenantId);
  if (args.activeOnly !== false) {
    query = query.eq("is_active", true);
  }
  if ((args.emails ?? []).length > 0) {
    query = query.in("email", (args.emails ?? []).map((email) => normalizeEmailAddress(email)));
  }
  if (typeof args.limit === "number" && args.limit > 0) {
    query = query.limit(args.limit);
  }

  const { data, error } = await query.order("suppressed_at", { ascending: false });
  if (error) {
    throw new Error(error.message || "Failed to load suppressions");
  }

  return ((data ?? []) as Record<string, unknown>[]).map(mapSuppression);
}

export async function listEmailSuppressionAuditEvents(
  db: EmailSuppressionDb,
  args: {
    tenantId: string;
    limit?: number;
  },
): Promise<EmailSuppressionAuditRecord[]> {
  let query = db.from("email_suppression_audit_events").select("*").eq("tenant_id", args.tenantId);
  if (typeof args.limit === "number" && args.limit > 0) {
    query = query.limit(args.limit);
  }

  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) {
    throw new Error(error.message || "Failed to load suppression audit");
  }

  return ((data ?? []) as Record<string, unknown>[]).map(mapAudit);
}

export async function findActiveEmailSuppressions(
  db: EmailSuppressionDb,
  args: {
    tenantId: string;
    emails: string[];
  },
) {
  if (args.emails.length === 0) {
    return [] as EmailSuppressionRecord[];
  }

  return listEmailSuppressions(db, {
    tenantId: args.tenantId,
    activeOnly: true,
    emails: args.emails,
  });
}

export async function addEmailSuppression(
  db: EmailSuppressionDb,
  args: {
    tenantId: string;
    email: string;
    reason: EmailSuppressionReason;
    sourceEventId?: string | null;
    actorUserId?: string | null;
    justification?: string | null;
    bounceCount?: number;
    lastEventAt?: string | null;
    metadata?: Record<string, unknown>;
  },
): Promise<EmailSuppressionRecord> {
  const email = normalizeEmailAddress(args.email);
  const existing = await listEmailSuppressions(db, {
    tenantId: args.tenantId,
    activeOnly: false,
    emails: [email],
    limit: 10,
  });
  const current = existing.find((row) => row.is_active) ?? existing[0] ?? null;
  const payload = {
    tenant_id: args.tenantId,
    email,
    reason: args.reason,
    source_event_id: args.sourceEventId ?? current?.source_event_id ?? null,
    is_active: true,
    suppressed_at: current?.is_active ? current.suppressed_at : new Date().toISOString(),
    unsuppressed_at: null,
    unsuppressed_by: null,
    unsuppression_reason: null,
    bounce_count: Math.max(args.bounceCount ?? current?.bounce_count ?? 0, current?.bounce_count ?? 0),
    last_event_at: args.lastEventAt ?? current?.last_event_at ?? null,
    metadata: { ...(current?.metadata ?? {}), ...(args.metadata ?? {}) },
    updated_by: args.actorUserId ?? null,
  };

  const result = current
    ? await db.from("email_suppressions").update(payload).eq("id", current.id).select("*").single()
    : await db.from("email_suppressions").insert(payload).select("*").single();

  if (result.error || !result.data) {
    throw new Error(result.error?.message || "Failed to write suppression");
  }

  const record = mapSuppression(result.data as Record<string, unknown>);
  if (!current || !current.is_active) {
    await recordAudit(db, {
      tenantId: record.tenant_id,
      suppressionId: record.id,
      email: record.email,
      action: "added",
      reason: record.reason,
      actorUserId: args.actorUserId ?? null,
      justification: args.justification ?? null,
      sourceEventId: args.sourceEventId ?? null,
      snapshot: {
        reason: record.reason,
        bounceCount: record.bounce_count,
        suppressedAt: record.suppressed_at,
      },
    });
  }

  return record;
}

export async function removeEmailSuppression(
  db: EmailSuppressionDb,
  args: {
    tenantId: string;
    suppressionId: string;
    actorUserId?: string | null;
    justification: string;
  },
): Promise<EmailSuppressionRecord> {
  const reason = args.justification.trim();
  if (!reason) {
    throw new Error("A justification is required");
  }

  const { data, error } = await db
    .from("email_suppressions")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("id", args.suppressionId)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load suppression");
  }
  if (!data) {
    throw new Error("Email suppression not found");
  }

  const result = await db
    .from("email_suppressions")
    .update({
      is_active: false,
      unsuppressed_at: new Date().toISOString(),
      unsuppressed_by: args.actorUserId ?? null,
      unsuppression_reason: reason,
      updated_by: args.actorUserId ?? null,
    })
    .eq("id", args.suppressionId)
    .select("*")
    .single();

  if (result.error || !result.data) {
    throw new Error(result.error?.message || "Failed to remove suppression");
  }

  const record = mapSuppression(result.data as Record<string, unknown>);
  await recordAudit(db, {
    tenantId: record.tenant_id,
    suppressionId: record.id,
    email: record.email,
    action: "removed",
    reason: record.reason,
    actorUserId: args.actorUserId ?? null,
    justification: reason,
    sourceEventId: record.source_event_id,
    snapshot: {
      removedAt: record.unsuppressed_at,
      reason,
    },
  });

  return record;
}
