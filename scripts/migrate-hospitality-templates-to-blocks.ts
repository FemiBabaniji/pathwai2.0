import { createClient } from "@supabase/supabase-js";
import { migrateHospitalityTemplateDocumentToBlocks } from "@/lib/hospitality/block-migration";
import { loadLocalEnvFiles } from "./_load-env";

loadLocalEnvFiles();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

type SupportedSlug = "corporate" | "owner" | "investor" | "cleaner" | "all";

type ParsedArgs = {
  tenantSlug: string | null;
  slug: SupportedSlug;
  dryRun: boolean;
};

type PortalTemplateRow = {
  id: string;
  tenant_id: string;
  slug: string;
  name: string;
  draft: unknown;
  published: unknown;
};

function parseArgs(argv: string[]): ParsedArgs {
  const result: ParsedArgs = {
    tenantSlug: null,
    slug: "corporate",
    dryRun: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];
    const next = argv[index + 1];

    if (current === "--tenant" && next) {
      result.tenantSlug = next.trim();
      index += 1;
      continue;
    }

    if (current === "--slug" && next) {
      const value = next.trim();
      if (value === "corporate" || value === "owner" || value === "investor" || value === "cleaner" || value === "all") {
        result.slug = value;
      } else {
        throw new Error("--slug must be one of: corporate, owner, investor, cleaner, all");
      }
      index += 1;
      continue;
    }

    if (current === "--dry-run") {
      result.dryRun = true;
    }
  }

  return result;
}

async function resolveTenantId(
  db: ReturnType<typeof createClient>,
  tenantSlug: string | null,
) {
  if (!tenantSlug) return null;

  const { data, error } = await db
    .from("tenants")
    .select("id")
    .eq("slug", tenantSlug)
    .maybeSingle();

  if (error || !data?.id) {
    throw new Error(error?.message || `Tenant '${tenantSlug}' not found`);
  }

  return data.id as string;
}

function serialize(value: unknown) {
  return JSON.stringify(value ?? null);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const db = createClient(supabaseUrl!, serviceRoleKey!);
  const tenantId = await resolveTenantId(db, args.tenantSlug);

  let query = db
    .from("portal_templates")
    .select("id, tenant_id, slug, name, draft, published")
    .order("tenant_id", { ascending: true })
    .order("slug", { ascending: true });

  if (tenantId) {
    query = query.eq("tenant_id", tenantId);
  }

  if (args.slug !== "all") {
    query = query.eq("slug", args.slug);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || "Failed to load portal templates");
  }

  const rows = (data ?? []) as PortalTemplateRow[];
  const summaries: Array<Record<string, unknown>> = [];

  for (const row of rows) {
    if (
      row.slug !== "corporate"
      && row.slug !== "owner"
      && row.slug !== "investor"
      && row.slug !== "cleaner"
    ) {
      continue;
    }

    const nextDraft = migrateHospitalityTemplateDocumentToBlocks(row.slug, row.draft);
    const nextPublished = row.published == null
      ? row.published
      : migrateHospitalityTemplateDocumentToBlocks(row.slug, row.published);
    const draftChanged = serialize(nextDraft) !== serialize(row.draft);
    const publishedChanged = serialize(nextPublished) !== serialize(row.published);
    const changed = draftChanged || publishedChanged;

    summaries.push({
      id: row.id,
      tenantId: row.tenant_id,
      slug: row.slug,
      name: row.name,
      changed,
      draftChanged,
      publishedChanged,
    });

    if (!changed || args.dryRun) {
      continue;
    }

    const { error: updateError } = await db
      .from("portal_templates")
      .update({
        draft: nextDraft,
        published: nextPublished,
      })
      .eq("id", row.id);

    if (updateError) {
      throw new Error(updateError.message || `Failed to update template '${row.id}'`);
    }
  }

  console.log(JSON.stringify({
    dryRun: args.dryRun,
    tenantSlug: args.tenantSlug,
    slug: args.slug,
    total: summaries.length,
    changed: summaries.filter((summary) => summary.changed === true).length,
    templates: summaries,
  }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
