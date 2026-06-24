import { loadLocalEnvFiles } from "./_load-env";
import { provisionTenant } from "@/lib/tenant/provision";
import { getDemoAdminClient } from "@/lib/supabase/admin";

loadLocalEnvFiles();

type ParsedArgs = {
  name: string;
  slug: string | null;
  primaryHostname: string | null;
  createdBy: string;
  ownerUserId: string | null;
  additionalHostnames: string[];
  notes: string | null;
};

function readString(value: string | undefined) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function parseArgs(argv: string[]): ParsedArgs {
  const result: ParsedArgs = {
    name: "",
    slug: null,
    primaryHostname: null,
    createdBy: "",
    ownerUserId: null,
    additionalHostnames: [],
    notes: null,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--name" && argv[index + 1]) {
      result.name = argv[index + 1].trim();
      index += 1;
      continue;
    }
    if (value === "--slug" && argv[index + 1]) {
      result.slug = readString(argv[index + 1]);
      index += 1;
      continue;
    }
    if (value === "--primary-hostname" && argv[index + 1]) {
      result.primaryHostname = readString(argv[index + 1]);
      index += 1;
      continue;
    }
    if (value === "--created-by" && argv[index + 1]) {
      result.createdBy = argv[index + 1].trim();
      index += 1;
      continue;
    }
    if (value === "--owner-user-id" && argv[index + 1]) {
      result.ownerUserId = readString(argv[index + 1]);
      index += 1;
      continue;
    }
    if (value === "--additional-hostname" && argv[index + 1]) {
      const hostname = readString(argv[index + 1]);
      if (hostname) {
        result.additionalHostnames.push(hostname);
      }
      index += 1;
      continue;
    }
    if (value === "--notes" && argv[index + 1]) {
      result.notes = readString(argv[index + 1]);
      index += 1;
    }
  }

  if (!result.name || !result.createdBy) {
    throw new Error(
      "Usage: tsx scripts/provision-accelerator-tenant.ts --name <tenant-name> --created-by <user-id> "
      + "[--owner-user-id <user-id>] [--slug <tenant-slug>] [--primary-hostname <hostname>] "
      + "[--additional-hostname <hostname>] [--notes <freeform-notes>]",
    );
  }

  return result;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured. Ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are available.");
  }

  const result = await provisionTenant({
    name: args.name,
    slug: args.slug,
    primaryHostname: args.primaryHostname,
    additionalHostnames: args.additionalHostnames,
    provisioningType: "accelerator",
    verticalPreset: "accelerator",
    ownerUserId: args.ownerUserId,
    createdBy: args.createdBy,
    notes: args.notes ?? "Provisioned by scripts/provision-accelerator-tenant.ts",
  });

  const { data: templateRow, error: templateError } = await db
    .from("portal_templates")
    .select("id, slug, active_published_version_id")
    .eq("tenant_id", result.tenant.id)
    .eq("slug", "startup_portfolio")
    .maybeSingle();

  if (templateError) {
    throw new Error(templateError.message || "Tenant created, but failed to verify startup portfolio template seed");
  }

  console.log(JSON.stringify({
    tenantId: result.tenant.id,
    tenantSlug: result.tenant.slug,
    hostnames: result.domains.map((domain) => domain.hostname).filter(Boolean),
    startupPortfolioTemplateId: templateRow?.id ?? null,
    startupPortfolioPublishedVersionId: templateRow?.active_published_version_id ?? null,
    provisioningType: "accelerator",
    productPreset: "generic_accelerator",
  }, null, 2));
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
