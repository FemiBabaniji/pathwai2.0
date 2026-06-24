import { loadAcceleratorTemplateVersionById } from "../src/lib/accelerator/repositories/template-repository";
import {
  buildFounderPortalStateUpdateColumns,
} from "../src/lib/founder/published-runtime-repository";
import {
  buildImmigrationWorkspacePublishedDescriptor,
  parseImmigrationWorkspacePublishedDescriptor,
} from "../src/lib/immigration/workspace/published-snapshot";
import { loadImmigrationWorkspacePublicSnapshot } from "../src/lib/immigration/workspace/service";
import { getDemoAdminClient } from "../src/lib/supabase/admin";

type EngagementRow = {
  id: string;
  tenant_id?: string | null;
  name?: string | null;
  client_id?: string | null;
  owner_id?: string | null;
  portal_template_version_id?: string | null;
  published_runtime_family?: string | null;
  published_runtime_json?: unknown;
  portal_state?: unknown;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function parseArg(name: string) {
  const direct = process.argv.find((value) => value.startsWith(`--${name}=`));
  if (direct) {
    return direct.slice(name.length + 3);
  }

  const index = process.argv.findIndex((value) => value === `--${name}`);
  if (index >= 0) {
    return process.argv[index + 1] ?? null;
  }

  return null;
}

function readRuntimeSnapshot(row: EngagementRow) {
  return row.published_runtime_json ?? row.portal_state ?? null;
}

async function resolveFallbackTemplateVersionId(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("portal_templates")
    .select("active_published_version_id")
    .eq("tenant_id", args.tenantId)
    .eq("slug", "startup_portfolio")
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to resolve startup_portfolio template");
  }

  return readString(data?.active_published_version_id);
}

async function migrateLegacyPortal(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  engagement: EngagementRow;
}) {
  const tenantId = readString(args.engagement.tenant_id);
  if (!tenantId) {
    return { ok: false as const, reason: "missing tenant_id" };
  }

  const templateVersionId = readString(args.engagement.portal_template_version_id)
    ?? await resolveFallbackTemplateVersionId({
      db: args.db,
      tenantId,
    });
  if (!templateVersionId) {
    return { ok: false as const, reason: "missing portal template version" };
  }

  const templateVersion = await loadAcceleratorTemplateVersionById(args.db, templateVersionId);
  if (!templateVersion) {
    return { ok: false as const, reason: `template version ${templateVersionId} not found` };
  }

  const [{ data: tenantRow }, { data: clientRow }, { data: ownerRow }, workspaceSnapshot] = await Promise.all([
    args.db
      .from("tenants")
      .select("name")
      .eq("id", tenantId)
      .maybeSingle(),
    args.engagement.client_id
      ? args.db
          .from("clients")
          .select("name")
          .eq("id", args.engagement.client_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    args.engagement.owner_id
      ? args.db
          .from("profiles")
          .select("full_name")
          .eq("id", args.engagement.owner_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    loadImmigrationWorkspacePublicSnapshot({
      db: args.db,
      portalId: args.engagement.id,
    }).catch(() => null),
  ]);

  const portalName = readString(args.engagement.name) ?? "Immigration Workspace";
  const clientName = readString(workspaceSnapshot?.workspace.matter.clientName)
    ?? readString(clientRow?.name)
    ?? portalName;
  const ownerName = readString(ownerRow?.full_name)
    ?? readString(tenantRow?.name)
    ?? "Immigration team";

  const descriptor = buildImmigrationWorkspacePublishedDescriptor({
    publishedAt: new Date().toISOString(),
    portalName,
    clientName,
    ownerName,
    template: {
      tenantId,
      templateId: templateVersion.loaded.templateId,
      versionId: templateVersion.loaded.versionId,
      slug: templateVersion.loaded.slug,
      ref: templateVersion.loaded.ref,
      name: templateVersion.loaded.name,
      summary: templateVersion.loaded.summary,
      version: templateVersion.loaded.version,
      draft: templateVersion.loaded.draft,
      productConfig: templateVersion.loaded.productConfig,
    },
  });

  const { error } = await args.db
    .from("engagements")
    .update(buildFounderPortalStateUpdateColumns({
      portalState: descriptor,
      portalName,
    }))
    .eq("id", args.engagement.id);

  if (error) {
    return { ok: false as const, reason: error.message || "update failed" };
  }

  return {
    ok: true as const,
    portalId: args.engagement.id,
    portalName,
  };
}

async function main() {
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Supabase service role environment is not configured.");
  }

  const tenantSlug = readString(parseArg("tenant-slug"));
  const dryRun = process.argv.includes("--dry-run");

  const { data, error } = tenantSlug
    ? await db
        .from("engagements")
        .select("id, tenant_id, name, client_id, owner_id, portal_template_version_id, published_runtime_family, published_runtime_json, portal_state, tenants!inner(slug)")
        .eq("tenants.slug", tenantSlug)
    : await db
        .from("engagements")
        .select("id, tenant_id, name, client_id, owner_id, portal_template_version_id, published_runtime_family, published_runtime_json, portal_state");

  if (error) {
    throw new Error(error.message || "Failed to load engagements");
  }

  const rows = (data ?? []) as EngagementRow[];
  const legacyRows = rows.filter((row) => {
    const snapshot = readRuntimeSnapshot(row);
    const runtimeFamily = readString((snapshot as Record<string, unknown> | null)?.runtimeFamily)
      ?? readString(row.published_runtime_family);
    if (runtimeFamily !== "immigration") {
      return false;
    }

    return !parseImmigrationWorkspacePublishedDescriptor(snapshot);
  });

  console.log(`Found ${legacyRows.length} legacy immigration portal runtime(s).`);

  if (dryRun) {
    for (const row of legacyRows) {
      console.log(`- ${row.id} :: ${readString(row.name) ?? "Untitled portal"}`);
    }
    return;
  }

  let migrated = 0;
  let failed = 0;

  for (const engagement of legacyRows) {
    const result = await migrateLegacyPortal({
      db,
      engagement,
    });

    if (result.ok) {
      migrated += 1;
      console.log(`✓ migrated ${result.portalId} :: ${result.portalName}`);
      continue;
    }

    failed += 1;
    console.error(`✗ failed ${engagement.id} :: ${result.reason}`);
  }

  console.log(`Done. Migrated ${migrated}, failed ${failed}.`);
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
