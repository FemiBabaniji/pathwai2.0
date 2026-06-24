import type { SupabaseClient } from "@supabase/supabase-js";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import {
  buildAcceleratorTemplateDraftFromTemplate,
  getAcceleratorTemplate,
  normalizeAcceleratorTemplateDraft,
  type AcceleratorTemplateSlug,
} from "@/lib/accelerator/templates";
import type {
  AcceleratorTemplateListItem,
  AcceleratorTemplateRepositoryClient,
  AcceleratorTemplateRepositoryRow,
  AcceleratorTemplateVersionRepositoryRow,
  LoadedAcceleratorTemplate,
} from "./template-repository.types";
export {
  resolveNextAcceleratorTemplateVersion,
  seedDefaultAcceleratorTemplateForTenant,
} from "./template-repository-seed";

function hasTemplateUnpublishedChanges(draft: unknown, published: unknown) {
  return JSON.stringify(normalizeAcceleratorTemplateDraft(draft)) !== JSON.stringify(normalizeAcceleratorTemplateDraft(published ?? draft));
}

export function allowLocalReadOnlyAcceleratorTemplates() {
  return process.env.NODE_ENV !== "production";
}

export function buildReadOnlyAcceleratorTemplateRows(): AcceleratorTemplateListItem[] {
  const fallback = getAcceleratorTemplate("startup_portfolio");
  if (!fallback) return [];

  const draft = buildAcceleratorTemplateDraftFromTemplate(fallback);
  return [{
    id: `builtin:${fallback.slug}`,
    tenantId: null,
    slug: fallback.slug,
    name: fallback.name,
    summary: fallback.summary,
    fleetId: null,
    version: 1,
    publishedAt: null,
    updatedAt: null,
    hasUnpublishedChanges: false,
    draft,
    published: draft,
  }];
}

export function mapAcceleratorTemplateRowToListItem(row: AcceleratorTemplateRepositoryRow): AcceleratorTemplateListItem {
  return {
    id: row.id,
    tenantId: row.tenant_id ?? null,
    slug: row.slug,
    name: row.name,
    summary: row.summary ?? null,
    fleetId: row.fleet_id ?? null,
    version: typeof row.version === "number" ? row.version : null,
    publishedAt: row.published_at ?? null,
    updatedAt: row.updated_at ?? null,
    hasUnpublishedChanges: hasTemplateUnpublishedChanges(row.draft, row.published),
    draft: normalizeAcceleratorTemplateDraft(row.draft),
    published: normalizeAcceleratorTemplateDraft(row.published ?? row.draft),
  };
}

export async function listAcceleratorTemplateRows(
  db: AcceleratorTemplateRepositoryClient,
  args: { tenantId: string | null; isAdmin: boolean },
) {
  let query = db
    .from("portal_templates")
    .select("id, tenant_id, slug, name, section, summary, is_planned, fleet_id, version, published_at, updated_at, draft, published, active_draft_version_id, active_published_version_id");

  if (args.tenantId) {
    query = query.eq("tenant_id", args.tenantId);
  } else if (!args.isAdmin) {
    return { data: [], error: null };
  }

  query = query.eq("section", "Portfolio");
  return query.order("updated_at", { ascending: false });
}

export async function loadAcceleratorTemplateForTenant(
  db: AcceleratorTemplateRepositoryClient,
  tenantId: string,
  slug: string,
): Promise<LoadedAcceleratorTemplate | null> {
  const productConfig = await loadAcceleratorTenantProductConfig({
    db,
    tenantId,
  });
  const { data: row, error } = await db
    .from("portal_templates")
    .select("id, tenant_id, slug, name, section, summary, is_planned, fleet_id, version, published_at, updated_at, draft, published, active_draft_version_id, active_published_version_id")
    .eq("tenant_id", tenantId)
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load accelerator template");
  }

  if (!row) {
    const fallback = allowLocalReadOnlyAcceleratorTemplates() ? getAcceleratorTemplate(slug) : null;
    if (!fallback) return null;

    return {
      tenantId,
      templateId: null,
      versionId: null,
      slug: fallback.slug,
      ref: fallback.slug,
      name: fallback.name,
      summary: fallback.summary,
      fleetId: null,
      version: 1,
      draft: buildAcceleratorTemplateDraftFromTemplate(fallback),
      productConfig,
    };
  }

  const typedRow = row as AcceleratorTemplateRepositoryRow;
  const resolvedSlug = typedRow.slug === "startup_portfolio" ? typedRow.slug : "startup_portfolio";
  const versionId = typedRow.active_published_version_id ?? typedRow.active_draft_version_id ?? null;

  return {
    tenantId,
    templateId: typedRow.id,
    versionId,
    slug: resolvedSlug as AcceleratorTemplateSlug,
    ref: typedRow.slug,
    name: typedRow.name,
    summary: typedRow.summary ?? null,
    fleetId: typedRow.fleet_id ?? null,
    version: typeof typedRow.version === "number" ? typedRow.version : null,
    draft: normalizeAcceleratorTemplateDraft(typedRow.published ?? typedRow.draft),
    productConfig,
  };
}

export async function loadAcceleratorTemplateVersionById(
  db: SupabaseClient,
  templateVersionId: string,
): Promise<{
  versionRow: AcceleratorTemplateVersionRepositoryRow;
  templateRow: AcceleratorTemplateRepositoryRow;
  loaded: LoadedAcceleratorTemplate;
} | null> {
  const { data: versionRow, error: versionError } = await db
    .from("portal_template_versions")
    .select("id, portal_template_id, tenant_id, version, status, template_json, branding_json, schema_version, published_at, published_by, created_by, created_at, updated_at")
    .eq("id", templateVersionId)
    .maybeSingle();

  if (versionError) {
    throw new Error(versionError.message || "Failed to load accelerator template version");
  }

  if (!versionRow) return null;

  const typedVersionRow = versionRow as AcceleratorTemplateVersionRepositoryRow;
  const { data: templateRow, error: templateError } = await db
    .from("portal_templates")
    .select("id, tenant_id, slug, name, section, summary, is_planned, fleet_id, version, published_at, updated_at, draft, published, active_draft_version_id, active_published_version_id")
    .eq("id", typedVersionRow.portal_template_id)
    .maybeSingle();

  if (templateError) {
    throw new Error(templateError.message || "Failed to load accelerator template row");
  }

  if (!templateRow) return null;

  const typedTemplateRow = templateRow as AcceleratorTemplateRepositoryRow;
  const resolvedSlug = typedTemplateRow.slug === "startup_portfolio" ? typedTemplateRow.slug : "startup_portfolio";
  const productConfig = await loadAcceleratorTenantProductConfig({
    db,
    tenantId: typedVersionRow.tenant_id,
  });

  return {
    versionRow: typedVersionRow,
    templateRow: typedTemplateRow,
    loaded: {
      tenantId: typedVersionRow.tenant_id,
      templateId: typedTemplateRow.id,
      versionId: typedVersionRow.id,
      slug: resolvedSlug as AcceleratorTemplateSlug,
      ref: typedTemplateRow.slug,
      name: typedTemplateRow.name,
      summary: typedTemplateRow.summary ?? null,
      fleetId: typedTemplateRow.fleet_id ?? null,
      version: typedVersionRow.version,
      draft: normalizeAcceleratorTemplateDraft(typedVersionRow.template_json),
      productConfig,
    },
  };
}
