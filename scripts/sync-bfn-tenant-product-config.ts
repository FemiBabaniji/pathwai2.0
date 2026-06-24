import { loadLocalEnvFiles } from "./_load-env";
import {
  buildBfnAcceleratorTenantMetadataOverride,
  buildBfnAcceleratorTenantSettingsOverride,
} from "@/lib/accelerator/productization/bfn-tenant-config";
import { resolveAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/selectors";
import { getDemoAdminClient } from "@/lib/supabase/admin";

loadLocalEnvFiles();

type ParsedArgs = {
  tenantSlug: string;
  brandName: string | null;
  dryRun: boolean;
};

function parseArgs(argv: string[]): ParsedArgs {
  const result: ParsedArgs = {
    tenantSlug: "bfn-uoft",
    brandName: null,
    dryRun: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--tenant-slug" && argv[index + 1]) {
      result.tenantSlug = argv[index + 1].trim();
      index += 1;
      continue;
    }
    if (value === "--brand-name" && argv[index + 1]) {
      result.brandName = argv[index + 1].trim();
      index += 1;
      continue;
    }
    if (value === "--dry-run") {
      result.dryRun = true;
    }
  }

  return result;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readBrandName(name: unknown) {
  return typeof name === "string" && name.trim().length > 0
    ? name.trim()
    : "BFN Incubator UofT";
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured. Ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are available.");
  }

  const { data: tenant, error: tenantError } = await db
    .from("tenants")
    .select("id, name, slug, metadata, settings")
    .eq("slug", args.tenantSlug)
    .maybeSingle();

  if (tenantError) {
    throw new Error(tenantError.message || "Failed to load tenant.");
  }

  if (!tenant) {
    throw new Error(`Tenant not found for slug ${args.tenantSlug}.`);
  }

  const brandName = args.brandName ?? readBrandName(tenant.name);
  const settingsOverride = buildBfnAcceleratorTenantSettingsOverride({ brandName });
  const metadataOverride = buildBfnAcceleratorTenantMetadataOverride({ brandName });
  const currentSettings = asRecord(tenant.settings);
  const currentMetadata = asRecord(tenant.metadata);
  const currentAcceleratorSettings = asRecord(currentSettings.accelerator);
  const currentAcceleratorMetadata = asRecord(currentMetadata.accelerator);

  const nextSettings = {
    ...currentSettings,
    accelerator: {
      ...currentAcceleratorSettings,
      ...settingsOverride.accelerator,
    },
  };
  const nextMetadata = {
    ...currentMetadata,
    vertical: "accelerator",
    accelerator: {
      ...currentAcceleratorMetadata,
      ...metadataOverride.accelerator,
    },
  };

  if (!args.dryRun) {
    const { error: updateError } = await db
      .from("tenants")
      .update({
        settings: nextSettings,
        metadata: nextMetadata,
      })
      .eq("id", tenant.id);

    if (updateError) {
      throw new Error(updateError.message || "Failed to update tenant product config.");
    }
  }

  const resolved = resolveAcceleratorTenantProductConfig({
    id: tenant.id,
    slug: tenant.slug,
    name: tenant.name,
    metadata: nextMetadata,
    settings: nextSettings,
  });

  console.log(JSON.stringify({
    applied: !args.dryRun,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    metadataProduct: asRecord(asRecord(nextMetadata.accelerator).product),
    settingsProduct: asRecord(asRecord(nextSettings.accelerator).product),
    resolvedProductConfig: resolved,
  }, null, 2));
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
