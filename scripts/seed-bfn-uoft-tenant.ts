import { loadLocalEnvFiles } from "./_load-env";
import {
  buildBfnAcceleratorTenantMetadataOverride,
  buildBfnAcceleratorTenantSettingsOverride,
} from "@/lib/accelerator/productization/bfn-tenant-config";
import { provisionTenant } from "@/lib/tenant/provision";
import { getDemoAdminClient } from "@/lib/supabase/admin";

loadLocalEnvFiles();

type ParsedArgs = {
  name: string;
  slug: string;
  primaryHostname: string;
  createdBy: string;
  ownerUserId: string | null;
  additionalHostnames: string[];
};

function parseArgs(argv: string[]): ParsedArgs {
  const result: ParsedArgs = {
    name: "BFN Incubator UofT",
    slug: "bfn-uoft",
    primaryHostname: "bfn-uoft.coarray.com",
    createdBy: "",
    ownerUserId: null,
    additionalHostnames: [],
  };

  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--name" && argv[index + 1]) {
      result.name = argv[index + 1].trim();
      index += 1;
      continue;
    }
    if (value === "--slug" && argv[index + 1]) {
      result.slug = argv[index + 1].trim();
      index += 1;
      continue;
    }
    if (value === "--primary-hostname" && argv[index + 1]) {
      result.primaryHostname = argv[index + 1].trim();
      index += 1;
      continue;
    }
    if (value === "--created-by" && argv[index + 1]) {
      result.createdBy = argv[index + 1].trim();
      index += 1;
      continue;
    }
    if (value === "--owner-user-id" && argv[index + 1]) {
      result.ownerUserId = argv[index + 1].trim();
      index += 1;
      continue;
    }
    if (value === "--additional-hostname" && argv[index + 1]) {
      result.additionalHostnames.push(argv[index + 1].trim());
      index += 1;
    }
  }

  if (!result.createdBy) {
    throw new Error("Usage: tsx scripts/seed-bfn-uoft-tenant.ts --created-by <user-id> [--owner-user-id <user-id>] [--name <tenant-name>] [--slug <tenant-slug>] [--primary-hostname <hostname>] [--additional-hostname <hostname>]");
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
    verticalPreset: "accelerator",
    ownerUserId: args.ownerUserId,
    settingsOverrides: buildBfnAcceleratorTenantSettingsOverride({
      brandName: args.name,
    }),
    metadataOverrides: buildBfnAcceleratorTenantMetadataOverride({
      brandName: args.name,
    }),
    createdBy: args.createdBy,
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
  }, null, 2));
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
