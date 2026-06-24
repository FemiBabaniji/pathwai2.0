import { loadLocalEnvFiles } from "./_load-env";
import { importCanonicalImmigrationBankForTenant } from "@/lib/immigration/smart-intakes/canonical-bank-import";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { resolveTenantBySlug, resolveTenantPrimaryUserId } from "@/lib/tenant/resolve";

loadLocalEnvFiles();

type CliOptions = {
  tenantSlug: string;
};

const DEFAULT_IMMIGRATION_BANK_TENANT_SLUG = "immigration-workspace-demo";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readFlagValue(flag: string) {
  const index = process.argv.indexOf(flag);
  if (index < 0) return null;
  return readString(process.argv[index + 1]);
}

function readFlag(flag: string) {
  return process.argv.includes(flag);
}

function printHelp() {
  console.log(
    [
      "Usage: node --import tsx scripts/import-immigration-bank.ts [options]",
      "",
      "Options:",
      `  --tenant-slug <slug>   Tenant slug to import the canonical bank into. Default: ${DEFAULT_IMMIGRATION_BANK_TENANT_SLUG}`,
      "  --help                 Show this help message",
    ].join("\n"),
  );
}

function parseCliOptions(): CliOptions | null {
  if (readFlag("--help")) {
    printHelp();
    return null;
  }

  return {
    tenantSlug: readFlagValue("--tenant-slug") ?? DEFAULT_IMMIGRATION_BANK_TENANT_SLUG,
  };
}

async function main() {
  const options = parseCliOptions();
  if (!options) {
    return;
  }

  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured. Ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are available.");
  }

  const tenant = await resolveTenantBySlug(options.tenantSlug);
  if (!tenant?.id) {
    throw new Error(`Tenant '${options.tenantSlug}' could not be found.`);
  }

  const actorUserId = await resolveTenantPrimaryUserId(db, tenant.id);
  if (!actorUserId) {
    throw new Error(`Could not resolve an acting user for tenant '${options.tenantSlug}'.`);
  }

  const summary = await importCanonicalImmigrationBankForTenant({
    db,
    tenantId: tenant.id,
    actorUserId,
  });

  console.log(JSON.stringify({
    tenantSlug: tenant.slug,
    tenantId: tenant.id,
    actorUserId,
    ...summary,
  }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Failed to import immigration bank.");
  process.exitCode = 1;
});
