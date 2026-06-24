import type { SupabaseClient } from "@supabase/supabase-js";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization";
import type { AcceleratorTemplateDraft, AcceleratorTemplateSlug } from "@/lib/accelerator/templates";

export type AcceleratorTemplateRepositoryClient = SupabaseClient;

export type AcceleratorTemplateRepositoryRow = {
  id: string;
  tenant_id?: string | null;
  slug: string;
  name: string;
  section?: string | null;
  summary?: string | null;
  is_planned?: boolean | null;
  fleet_id?: string | null;
  version?: number | null;
  published_at?: string | null;
  updated_at?: string | null;
  draft: unknown;
  published: unknown;
  active_draft_version_id?: string | null;
  active_published_version_id?: string | null;
};

export type AcceleratorTemplateVersionRepositoryRow = {
  id: string;
  portal_template_id: string;
  tenant_id: string;
  version: number;
  status: "draft" | "published" | "archived";
  template_json: unknown;
  branding_json?: unknown;
  schema_version?: number | null;
  published_at?: string | null;
  published_by?: string | null;
  created_by?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type AcceleratorTemplateListItem = {
  id: string;
  tenantId: string | null;
  slug: string;
  name: string;
  summary: string | null;
  fleetId: string | null;
  version: number | null;
  publishedAt: string | null;
  updatedAt: string | null;
  hasUnpublishedChanges: boolean;
  draft: AcceleratorTemplateDraft;
  published: AcceleratorTemplateDraft;
};

export type LoadedAcceleratorTemplate = {
  tenantId?: string | null;
  templateId: string | null;
  versionId: string | null;
  slug: AcceleratorTemplateSlug;
  ref: string;
  name: string;
  summary: string | null;
  fleetId: string | null;
  version: number | null;
  draft: AcceleratorTemplateDraft;
  productConfig?: ResolvedAcceleratorTenantProductConfig | null;
};
