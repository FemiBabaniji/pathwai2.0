import { loadLocalEnvFiles } from "./_load-env";
import { canonicalizeAcceleratorTenantProductContainer } from "@/lib/accelerator/productization";
import { getDemoAdminClient } from "@/lib/supabase/admin";

loadLocalEnvFiles();

type ParsedArgs = {
  apply: boolean;
  tenantSlug: string | null;
};

function parseArgs(argv: string[]): ParsedArgs {
  const result: ParsedArgs = {
    apply: false,
    tenantSlug: null,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--apply") {
      result.apply = true;
      continue;
    }
    if (value === "--tenant-slug" && argv[index + 1]) {
      result.tenantSlug = argv[index + 1].trim();
      index += 1;
    }
  }

  return result;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured. Ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are available.");
  }

  let query = db
    .from("tenants")
    .select("id, slug, metadata, settings")
    .order("slug", { ascending: true });

  if (args.tenantSlug) {
    query = query.eq("slug", args.tenantSlug);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || "Failed to load tenants for accelerator product key migration.");
  }

  const rows = data ?? [];
  let changedCount = 0;

  for (const row of rows) {
    const nextMetadata = canonicalizeAcceleratorTenantProductContainer(row.metadata);
    const nextSettings = canonicalizeAcceleratorTenantProductContainer(row.settings);
    const changed = nextMetadata.changed || nextSettings.changed;

    if (!changed) {
      continue;
    }

    changedCount += 1;
    console.log(JSON.stringify({
      tenantId: row.id,
      tenantSlug: row.slug,
      apply: args.apply,
      metadataChanged: nextMetadata.changed,
      settingsChanged: nextSettings.changed,
    }));

    if (!args.apply) {
      continue;
    }

    const { error: updateError } = await db
      .from("tenants")
      .update({
        metadata: nextMetadata.value,
        settings: nextSettings.value,
      })
      .eq("id", row.id);

    if (updateError) {
      throw new Error(updateError.message || `Failed to update tenant ${row.slug ?? row.id}.`);
    }
  }

  console.log(JSON.stringify({
    apply: args.apply,
    inspected: rows.length,
    changed: changedCount,
  }, null, 2));
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
