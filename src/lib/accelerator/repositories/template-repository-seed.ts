import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildAcceleratorTemplateDraftFromTemplate,
  getAcceleratorTemplate,
} from "@/lib/accelerator/templates";
import type { AcceleratorTemplateRepositoryRow } from "./template-repository.types";

export async function resolveNextAcceleratorTemplateVersion(
  db: SupabaseClient,
  templateId: string,
) {
  const { data, error } = await db
    .from("portal_template_versions")
    .select("version")
    .eq("portal_template_id", templateId)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to resolve next accelerator template version");
  }

  return (typeof data?.version === "number" ? data.version : 0) + 1;
}

export async function seedDefaultAcceleratorTemplateForTenant(args: {
  db: SupabaseClient;
  tenantId: string;
  ownerUserId: string | null;
  createdBy: string | null;
}) {
  const fallback = getAcceleratorTemplate("startup_portfolio");
  if (!fallback) {
    throw new Error("Default accelerator template is not configured");
  }

  const { data: existingRow, error: existingError } = await args.db
    .from("portal_templates")
    .select("id, tenant_id, slug, name, section, summary, is_planned, fleet_id, version, published_at, updated_at, draft, published, active_draft_version_id, active_published_version_id")
    .eq("tenant_id", args.tenantId)
    .eq("slug", fallback.slug)
    .maybeSingle();

  if (existingError) {
    throw new Error(existingError.message || "Failed to load accelerator template seed state");
  }

  const draft = buildAcceleratorTemplateDraftFromTemplate(fallback);
  const publishedAt = new Date().toISOString();

  let templateRow = existingRow as AcceleratorTemplateRepositoryRow | null;
  if (!templateRow) {
    const { data: fleetRow } = await args.db
      .from("fleets")
      .select("id")
      .eq("tenant_id", args.tenantId)
      .eq("slug", "portfolio")
      .maybeSingle();

    const { data: insertedTemplate, error: insertError } = await args.db
      .from("portal_templates")
      .insert({
        tenant_id: args.tenantId,
        fleet_id: typeof fleetRow?.id === "string" ? fleetRow.id : null,
        slug: fallback.slug,
        name: fallback.name,
        section: fallback.section,
        summary: fallback.summary,
        is_system: true,
        is_planned: false,
        draft,
        published: draft,
        published_at: publishedAt,
        published_by: args.ownerUserId ?? args.createdBy,
        created_by: args.createdBy,
        version: 1,
      })
      .select("id, tenant_id, slug, name, section, summary, is_planned, fleet_id, version, published_at, updated_at, draft, published, active_draft_version_id, active_published_version_id")
      .single();

    if (insertError || !insertedTemplate) {
      throw new Error(insertError?.message || "Failed to seed accelerator template");
    }

    templateRow = insertedTemplate as AcceleratorTemplateRepositoryRow;
  }

  if (templateRow.active_published_version_id) {
    return templateRow;
  }

  const nextVersion = await resolveNextAcceleratorTemplateVersion(args.db, templateRow.id);
  const versionId = crypto.randomUUID();
  const { data: versionRow, error: versionError } = await args.db
    .from("portal_template_versions")
    .insert({
      id: versionId,
      portal_template_id: templateRow.id,
      tenant_id: args.tenantId,
      version: nextVersion,
      status: "published",
      template_json: templateRow.published ?? templateRow.draft ?? draft,
      published_at: publishedAt,
      published_by: args.ownerUserId ?? args.createdBy,
      created_by: args.createdBy,
    })
    .select("id")
    .single();

  if (versionError || !versionRow) {
    throw new Error(versionError?.message || "Failed to seed accelerator template version");
  }

  const { data: updatedTemplate, error: updateError } = await args.db
    .from("portal_templates")
    .update({
      published: templateRow.published ?? templateRow.draft ?? draft,
      draft: templateRow.draft ?? draft,
      version: nextVersion,
      published_at: templateRow.published_at ?? publishedAt,
      active_published_version_id: versionRow.id,
      active_draft_version_id: versionRow.id,
    })
    .eq("id", templateRow.id)
    .select("id, tenant_id, slug, name, section, summary, is_planned, fleet_id, version, published_at, updated_at, draft, published, active_draft_version_id, active_published_version_id")
    .single();

  if (updateError || !updatedTemplate) {
    throw new Error(updateError?.message || "Failed to finalize accelerator template seed");
  }

  return updatedTemplate as AcceleratorTemplateRepositoryRow;
}
