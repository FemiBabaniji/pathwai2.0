import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  mapAcceleratorTemplateRowToListItem,
  resolveNextAcceleratorTemplateVersion,
} from "@/lib/accelerator/repositories/template-repository";
import type { AcceleratorTemplateRepositoryRow } from "@/lib/accelerator/repositories/template-repository.types";
import {
  buildAcceleratorTemplatePreviewPortalState,
  buildAcceleratorTemplatePreviewTemplate,
  readAcceleratorTemplatePreviewSnapshot,
  resolveAcceleratorTemplatePreviewDraft,
} from "./preview-helpers";
import {
  mergeAcceleratorTemplateDraft,
  validateAcceleratorTemplateDraftShape,
} from "@/lib/accelerator/templates";

export { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";

export function mapAcceleratorTemplateResponse(template: Record<string, unknown>) {
  return {
    ...template,
    vertical: "accelerator" as const,
    publishedVersionId: typeof template.active_published_version_id === "string"
      ? template.active_published_version_id
      : null,
  };
}

export async function loadAcceleratorTemplateRowForTenant(
  db: SupabaseClient,
  tenantId: string,
  slug: string,
) {
  const { data, error } = await db
    .from("portal_templates")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to fetch accelerator template");
  }

  return data as AcceleratorTemplateRepositoryRow | null;
}

export async function loadPublishedAcceleratorTemplateRowForTenant(
  db: SupabaseClient,
  tenantId: string,
  slug = "startup_portfolio",
) {
  const row = await loadAcceleratorTemplateRowForTenant(db, tenantId, slug);
  if (!row || typeof row.active_published_version_id !== "string" || row.active_published_version_id.length === 0) {
    return null;
  }
  return row;
}

export async function listAcceleratorTemplatesForTenant(
  db: SupabaseClient,
  tenantId: string,
) {
  const { data, error } = await db
    .from("portal_templates")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("section", "Portfolio")
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "Failed to fetch accelerator templates");
  }

  return ((data ?? []) as AcceleratorTemplateRepositoryRow[]).map((row) => ({
    ...mapAcceleratorTemplateRowToListItem(row),
    vertical: "accelerator" as const,
    section: row.section ?? "Portfolio",
    isPlanned: Boolean(row.is_planned),
    publishedVersionId: row.active_published_version_id ?? null,
  }));
}

export async function updateAcceleratorTemplateForTenant(args: {
  db: SupabaseClient;
  tenantId: string;
  slug: string;
  body: Record<string, unknown>;
}) {
  const existing = await loadAcceleratorTemplateRowForTenant(args.db, args.tenantId, args.slug);
  if (!existing) return null;

  const updatePayload: Record<string, unknown> = {};
  if (args.body.draft !== undefined) {
    if (!validateAcceleratorTemplateDraftShape(args.body.draft)) {
      throw new Error("Invalid draft shape");
    }
    updatePayload.draft = mergeAcceleratorTemplateDraft(existing.draft, args.body.draft);
  }
  if (typeof args.body.name === "string") updatePayload.name = args.body.name.trim();
  if (typeof args.body.summary === "string") updatePayload.summary = args.body.summary;
  if (typeof args.body.section === "string") updatePayload.section = args.body.section.trim();

  if (Object.keys(updatePayload).length === 0) {
    throw new Error("No editable fields in payload");
  }

  const { data, error } = await args.db
    .from("portal_templates")
    .update(updatePayload)
    .eq("id", existing.id)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to update accelerator template");
  }

  return data as Record<string, unknown> | null;
}

export async function publishAcceleratorTemplateForTenant(args: {
  db: SupabaseClient;
  tenantId: string;
  slug: string;
  userId: string;
}) {
  const existing = await loadAcceleratorTemplateRowForTenant(args.db, args.tenantId, args.slug);
  if (!existing) return null;

  const publishedAt = new Date().toISOString();
  const versionId = crypto.randomUUID();
  const nextVersion = await resolveNextAcceleratorTemplateVersion(args.db, existing.id);

  const { error: versionError } = await args.db
    .from("portal_template_versions")
    .insert({
      id: versionId,
      portal_template_id: existing.id,
      tenant_id: args.tenantId,
      version: nextVersion,
      status: "published",
      template_json: existing.draft,
      published_at: publishedAt,
      published_by: args.userId,
      created_by: args.userId,
    });

  if (versionError) {
    throw new Error(versionError.message || "Failed to create accelerator template version");
  }

  const { data, error } = await args.db
    .from("portal_templates")
    .update({
      published: existing.draft,
      published_at: publishedAt,
      version: nextVersion,
      active_published_version_id: versionId,
    })
    .eq("id", existing.id)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to publish accelerator template");
  }

  return data as Record<string, unknown> | null;
}

export async function revertAcceleratorTemplateToPublished(args: {
  db: SupabaseClient;
  tenantId: string;
  slug: string;
}) {
  const existing = await loadAcceleratorTemplateRowForTenant(args.db, args.tenantId, args.slug);
  if (!existing) return null;

  const { data, error } = await args.db
    .from("portal_templates")
    .update({ draft: existing.published ?? existing.draft })
    .eq("id", existing.id)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to revert accelerator template");
  }

  return data as Record<string, unknown> | null;
}

export function buildAcceleratorTemplatePreview(args: {
  templateRow: AcceleratorTemplateRepositoryRow;
  tenantName?: string | null;
  draftOverride?: unknown;
  dataPackPatch?: unknown;
}) {
  const draft = resolveAcceleratorTemplatePreviewDraft(args.templateRow, args.draftOverride);
  const template = buildAcceleratorTemplatePreviewTemplate(args.templateRow, draft);
  const portalState = buildAcceleratorTemplatePreviewPortalState({
    template,
    tenantName: args.tenantName,
    dataPackPatch: args.dataPackPatch,
  });
  const acceleratorSnapshot = readAcceleratorTemplatePreviewSnapshot(portalState);

  return {
    template,
    portalState,
    tenantRecords: null,
    portalDataPack: acceleratorSnapshot.portalDataPack,
    portalLedger: acceleratorSnapshot.portalLedger,
    acceleratorDataPack: acceleratorSnapshot.acceleratorDataPack,
    acceleratorPresentation: acceleratorSnapshot.acceleratorPresentation,
  };
}
