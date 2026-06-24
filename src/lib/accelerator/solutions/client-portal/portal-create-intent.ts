import type { SupabaseClient } from "@supabase/supabase-js";

export type ClientPortalSolutionPortalCreateIntent = {
  errorMessage: string | null;
  idempotencyKey: string;
  portalId: string | null;
  portalName: string;
  portalSlug: string;
  status: "creating" | "created" | "failed";
  updatedAt: string | null;
};

export async function loadClientPortalSolutionPortalCreateIntent(args: {
  db: SupabaseClient;
  solutionId: string;
  tenantId: string;
}): Promise<ClientPortalSolutionPortalCreateIntent | null> {
  const { data, error } = await args.db
    .from("accelerator_solution_portal_create_intents")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("solution_id", args.solutionId)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to load portal create intent.");
  return readIntent(data);
}

export async function createClientPortalSolutionPortalCreateIntent(args: {
  actorUserId: string;
  db: SupabaseClient;
  idempotencyKey: string;
  portalName: string;
  portalSlug: string;
  solutionId: string;
  solutionSlug: string;
  tenantId: string;
}): Promise<{ created: boolean; intent: ClientPortalSolutionPortalCreateIntent | null }> {
  const now = new Date().toISOString();
  const { error } = await args.db
    .from("accelerator_solution_portal_create_intents")
    .insert({
      intent_id: buildPortalCreateIntentId(args.tenantId, args.solutionId, args.idempotencyKey),
      tenant_id: args.tenantId,
      solution_id: args.solutionId,
      solution_slug: args.solutionSlug,
      idempotency_key: args.idempotencyKey,
      portal_name: args.portalName,
      portal_slug: args.portalSlug,
      status: "creating",
      created_by: args.actorUserId,
      created_at: now,
      updated_at: now,
    });
  if (!error) return {
    created: true,
    intent: {
      errorMessage: null,
      idempotencyKey: args.idempotencyKey,
      portalId: null,
      portalName: args.portalName,
      portalSlug: args.portalSlug,
      status: "creating",
      updatedAt: now,
    },
  };
  const existing = await loadClientPortalSolutionPortalCreateIntent({
    db: args.db,
    solutionId: args.solutionId,
    tenantId: args.tenantId,
  });
  if (existing) return { created: false, intent: existing };
  throw new Error(error.message || "Failed to create portal create intent.");
}

export async function markClientPortalSolutionPortalCreateIntentCreated(args: {
  db: SupabaseClient;
  expectedStatus?: ClientPortalSolutionPortalCreateIntent["status"] | null;
  expectedUpdatedAt?: string | null;
  portalId: string;
  portalSlug?: string | null;
  solutionId: string;
  tenantId: string;
}) {
  const values: Record<string, unknown> = {
    portal_id: args.portalId,
    status: "created",
    updated_at: new Date().toISOString(),
  };
  if (args.portalSlug) values.portal_slug = args.portalSlug;
  let query = args.db
    .from("accelerator_solution_portal_create_intents")
    .update(values)
    .eq("tenant_id", args.tenantId)
    .eq("solution_id", args.solutionId);
  if (args.expectedStatus) query = query.eq("status", args.expectedStatus);
  if (args.expectedUpdatedAt) query = query.eq("updated_at", args.expectedUpdatedAt);
  const { data, error } = await query
    .select("intent_id")
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to mark portal create intent created.");
  return Boolean(data);
}

export async function markClientPortalSolutionPortalCreateIntentCreating(args: {
  actorUserId: string;
  db: SupabaseClient;
  expectedStatus?: ClientPortalSolutionPortalCreateIntent["status"] | null;
  expectedUpdatedAt?: string | null;
  leaseUpdatedAt?: string | null;
  portalName: string;
  portalSlug: string;
  solutionId: string;
  tenantId: string;
}) {
  const updatedAt = args.leaseUpdatedAt ?? new Date().toISOString();
  let query = args.db
    .from("accelerator_solution_portal_create_intents")
    .update({
      portal_id: null,
      portal_name: args.portalName,
      portal_slug: args.portalSlug,
      status: "creating",
      error_message: null,
      created_by: args.actorUserId,
      updated_at: updatedAt,
    })
    .eq("tenant_id", args.tenantId)
    .eq("solution_id", args.solutionId);
  if (args.expectedStatus) query = query.eq("status", args.expectedStatus);
  if (args.expectedUpdatedAt) query = query.eq("updated_at", args.expectedUpdatedAt);
  const { data, error } = await query
    .select("intent_id")
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to restart portal create intent.");
  return Boolean(data);
}

export async function markClientPortalSolutionPortalCreateIntentFailed(args: {
  db: SupabaseClient;
  errorMessage: string;
  expectedStatus?: ClientPortalSolutionPortalCreateIntent["status"] | null;
  expectedUpdatedAt?: string | null;
  portalId?: string | null;
  portalSlug?: string | null;
  solutionId: string;
  tenantId: string;
}) {
  const values: Record<string, unknown> = {
    error_message: args.errorMessage.slice(0, 2000),
    status: "failed",
    updated_at: new Date().toISOString(),
  };
  if (args.portalId) values.portal_id = args.portalId;
  if (args.portalSlug) values.portal_slug = args.portalSlug;
  let query = args.db
    .from("accelerator_solution_portal_create_intents")
    .update(values)
    .eq("tenant_id", args.tenantId)
    .eq("solution_id", args.solutionId);
  if (args.expectedStatus) query = query.eq("status", args.expectedStatus);
  if (args.expectedUpdatedAt) query = query.eq("updated_at", args.expectedUpdatedAt);
  const { data, error } = await query
    .select("intent_id")
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to mark portal create intent failed.");
  return Boolean(data);
}

export function assertMatchingClientPortalSolutionPortalCreateIntent(
  intent: ClientPortalSolutionPortalCreateIntent,
  idempotencyKey: string,
) {
  if (intent.idempotencyKey !== idempotencyKey) {
    throw new Error("A portal create intent already exists for this solution. Retry with the original portalCreateIdempotencyKey or use the bound portal.");
  }
}

export function readPortalCreateIdempotencyKey(value: unknown) {
  const key = readString(value);
  if (!key || !/^[a-zA-Z0-9._:-]{1,160}$/.test(key)) {
    throw new Error("portalCreateIdempotencyKey is required and must be a stable operator action key.");
  }
  return key;
}

export function buildPortalCreateIntentSlug(solutionSlug: string, idempotencyKey: string) {
  const suffix = idempotencyKey.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 24).toLowerCase();
  return `${solutionSlug}-${suffix}`.replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "").slice(0, 64) || "solution-portal";
}

function readIntent(value: unknown): ClientPortalSolutionPortalCreateIntent | null {
  const record = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
  const idempotencyKey = readString(record?.idempotency_key);
  const portalName = readString(record?.portal_name);
  const portalSlug = readString(record?.portal_slug);
  const status = readStatus(record?.status);
  if (!record || !idempotencyKey || !portalName || !portalSlug || !status) return null;
  return {
    errorMessage: readString(record.error_message),
    idempotencyKey,
    portalId: readString(record.portal_id),
    portalName,
    portalSlug,
    status,
    updatedAt: readString(record.updated_at),
  };
}

function readStatus(value: unknown) {
  return value === "creating" || value === "created" || value === "failed" ? value : null;
}

function buildPortalCreateIntentId(tenantId: string, solutionId: string, idempotencyKey: string) {
  return `solution_portal_create:${tenantId}:${solutionId}:${idempotencyKey}`;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
