import { createClient } from "@supabase/supabase-js";
import { loadLocalEnvFiles } from "./_load-env";
import { rebuildFounderHistoryProjectionsForTenant } from "@/lib/accelerator/background-jobs/founder-history-projections";
import { normalizeTenantVerticalPreset } from "@/lib/portal-vertical/types";

loadLocalEnvFiles();

type CliOptions = {
  tenantSlug: string | null;
};

type TenantRow = {
  id: string;
  slug?: string | null;
  status?: string | null;
  metadata?: unknown;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringFlag(flag: string) {
  const index = process.argv.indexOf(flag);
  if (index < 0) return null;
  return readString(process.argv[index + 1]);
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function isActiveAcceleratorTenant(row: TenantRow) {
  if (row.status === "suspended" || row.status === "archived") {
    return false;
  }

  return normalizeTenantVerticalPreset(asRecord(row.metadata).vertical) === "accelerator";
}

function parseCliOptions(): CliOptions {
  return {
    tenantSlug: readStringFlag("--tenant-slug"),
  };
}

async function run() {
  const supabaseUrl = readString(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceRoleKey = readString(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }

  const db = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  const options = parseCliOptions();
  const tenantQuery = db
    .from("tenants")
    .select("id, slug, status, metadata");
  const { data, error } = options.tenantSlug
    ? await tenantQuery.eq("slug", options.tenantSlug)
    : await tenantQuery;

  if (error) {
    throw new Error(error.message || "Failed to load tenants for founder-history backfill");
  }

  const tenants = ((data ?? []) as TenantRow[])
    .filter(isActiveAcceleratorTenant)
    .sort((left, right) => (readString(left.slug) ?? left.id).localeCompare(readString(right.slug) ?? right.id));

  if (tenants.length === 0) {
    console.log("No active accelerator tenants matched the founder-history backfill scope.");
    return;
  }

  for (const tenant of tenants) {
    const result = await rebuildFounderHistoryProjectionsForTenant({
      db,
      tenantId: tenant.id,
      reason: "founder_history_backfill_v1",
      triggerEventType: "founder_history_backfill_v1",
    });

    if (!result) {
      console.log(`Skipped ${tenant.id}: tenant portfolio index unavailable.`);
      continue;
    }

    console.log(
      `Backfilled founder history for ${readString(tenant.slug) ?? tenant.id}: `
      + `${result.projectionCount} projections, `
      + `latest event ${result.lastEventAt ?? "unknown"}.`,
    );
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
