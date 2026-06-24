import type { SupabaseClient } from "@supabase/supabase-js";
import type { PmsProvider, ProviderCredentials } from "./types";

export type PmsConnectionRecord = {
  id: string;
  tenantId: string;
  provider: PmsProvider;
  displayName: string;
  accountId: string;
  status: "active" | "paused" | "failed" | "disconnected";
  lastSyncAt: string | null;
  lastSyncStatus: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export async function createConnection(args: {
  db: SupabaseClient;
  tenantId: string;
  provider: PmsProvider;
  displayName: string;
  accountId: string;
  credentials: ProviderCredentials;
  webhookSecret: string;
  metadata?: Record<string, unknown>;
}): Promise<PmsConnectionRecord> {
  const { data, error } = await args.db
    .from("pms_connections")
    .insert({
      tenant_id: args.tenantId,
      provider: args.provider,
      display_name: args.displayName,
      account_id: args.accountId,
      credentials: args.credentials,
      webhook_secret: args.webhookSecret,
      status: "active",
      metadata: args.metadata ?? {},
    })
    .select(
      "id, tenant_id, provider, display_name, account_id, status, last_sync_at, last_sync_status, metadata, created_at",
    )
    .single();

  if (error || !data) {
    throw new Error(`pms connection insert failed: ${error?.message ?? "no row"}`);
  }
  return mapConnection(data as Record<string, unknown>);
}

export async function listConnections(args: {
  db: SupabaseClient;
  tenantId: string;
}): Promise<PmsConnectionRecord[]> {
  const { data, error } = await args.db
    .from("pms_connections")
    .select(
      "id, tenant_id, provider, display_name, account_id, status, last_sync_at, last_sync_status, metadata, created_at",
    )
    .eq("tenant_id", args.tenantId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`pms connections list failed: ${error.message}`);
  return Array.isArray(data) ? data.map((r) => mapConnection(r as Record<string, unknown>)) : [];
}

export async function loadConnection(args: {
  db: SupabaseClient;
  id: string;
}): Promise<{ connection: PmsConnectionRecord; credentials: ProviderCredentials; webhookSecret: string } | null> {
  const { data, error } = await args.db
    .from("pms_connections")
    .select(
      "id, tenant_id, provider, display_name, account_id, status, last_sync_at, last_sync_status, metadata, created_at, credentials, webhook_secret",
    )
    .eq("id", args.id)
    .maybeSingle();

  if (error) throw new Error(`pms connection load failed: ${error.message}`);
  if (!data) return null;

  const row = data as Record<string, unknown>;
  return {
    connection: mapConnection(row),
    credentials: (row.credentials && typeof row.credentials === "object")
      ? (row.credentials as ProviderCredentials)
      : {},
    webhookSecret: String(row.webhook_secret ?? ""),
  };
}

function mapConnection(row: Record<string, unknown>): PmsConnectionRecord {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    provider: row.provider as PmsProvider,
    displayName: String(row.display_name),
    accountId: String(row.account_id),
    status: row.status as PmsConnectionRecord["status"],
    lastSyncAt: row.last_sync_at == null ? null : String(row.last_sync_at),
    lastSyncStatus: row.last_sync_status == null ? null : String(row.last_sync_status),
    metadata: (row.metadata && typeof row.metadata === "object")
      ? (row.metadata as Record<string, unknown>)
      : {},
    createdAt: String(row.created_at),
  };
}
