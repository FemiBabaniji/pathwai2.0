import {
  resolveTenantIdentityVerticalPreset,
  resolveTenantProvisioningTypeFromTenant,
  usesAcceleratorProductizationForProvisioningType,
} from "./provisioning-types";

type QueryableDb = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- this helper accepts the shared subset of tenant/template Supabase query builders.
  from: (table: string) => any;
};

type TenantRow = {
  metadata?: Record<string, unknown> | null;
  settings?: Record<string, unknown> | null;
};

type TemplateRow = {
  id: string;
  tenant_id?: string | null;
  fleet_id?: string | null;
  active_published_version_id?: string | null;
};

type TemplateVersionRow = {
  id: string;
  portal_template_id?: string | null;
  tenant_id?: string | null;
  status?: string | null;
};

export class TemplateLineageValidationError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "TemplateLineageValidationError";
    this.statusCode = statusCode;
  }
}

async function loadTenantProvisioningContext(db: QueryableDb, tenantId: string) {
  const { data, error } = await db
    .from("tenants")
    .select("metadata, settings")
    .eq("id", tenantId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load tenant provisioning context");
  }

  const row = (data ?? null) as TenantRow | null;
  const metadata = row?.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
    ? row.metadata
    : {};
  const settings = row?.settings && typeof row.settings === "object" && !Array.isArray(row.settings)
    ? row.settings
    : {};
  const provisioningType = resolveTenantProvisioningTypeFromTenant({
    metadata,
    settings,
  });

  return {
    tenantVertical: resolveTenantIdentityVerticalPreset({
      metadata,
      settings,
    }),
    provisioningType,
    usesAcceleratorProductization: usesAcceleratorProductizationForProvisioningType(provisioningType),
  };
}

async function loadTemplateVersion(db: QueryableDb, templateVersionId: string) {
  const { data, error } = await db
    .from("portal_template_versions")
    .select("id, portal_template_id, tenant_id, status")
    .eq("id", templateVersionId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load portal template version");
  }

  return (data ?? null) as TemplateVersionRow | null;
}

async function loadTemplate(db: QueryableDb, templateId: string) {
  const { data, error } = await db
    .from("portal_templates")
    .select("id, tenant_id, fleet_id, active_published_version_id")
    .eq("id", templateId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load portal template");
  }

  return (data ?? null) as TemplateRow | null;
}

export async function resolvePortalTemplateLineageForCreate(args: {
  db: QueryableDb;
  tenantId: string;
  fleetId?: string | null;
  portalTemplateId?: string | null;
  portalTemplateVersionId?: string | null;
}) {
  const tenantProvisioning = await loadTenantProvisioningContext(args.db, args.tenantId);
  const requiresPublishedTemplate = tenantProvisioning.usesAcceleratorProductization;

  if (!args.portalTemplateVersionId) {
    if (requiresPublishedTemplate) {
      throw new TemplateLineageValidationError("Accelerator-family portals require a published template version");
    }

    return {
      tenantVertical: tenantProvisioning.tenantVertical,
      provisioningType: tenantProvisioning.provisioningType,
      usesAcceleratorProductization: tenantProvisioning.usesAcceleratorProductization,
      portalTemplateId: null,
      portalTemplateVersionId: null,
    };
  }

  const templateVersion = await loadTemplateVersion(args.db, args.portalTemplateVersionId);
  if (!templateVersion?.id) {
    throw new TemplateLineageValidationError("Portal template version not found", 404);
  }

  if (templateVersion.tenant_id !== args.tenantId) {
    throw new TemplateLineageValidationError("Portal template version does not belong to this tenant");
  }

  if (templateVersion.status !== "published") {
    throw new TemplateLineageValidationError("Portals can only be created from a published template version");
  }

  if (!templateVersion.portal_template_id) {
    throw new TemplateLineageValidationError("Portal template version is missing its template linkage");
  }

  const template = await loadTemplate(args.db, templateVersion.portal_template_id);
  if (!template?.id) {
    throw new TemplateLineageValidationError("Portal template not found", 404);
  }

  if (template.tenant_id !== args.tenantId) {
    throw new TemplateLineageValidationError("Portal template does not belong to this tenant");
  }

  if (args.portalTemplateId && template.id !== args.portalTemplateId) {
    throw new TemplateLineageValidationError("Template version does not match the selected template");
  }

  if (args.fleetId && template.fleet_id && template.fleet_id !== args.fleetId) {
    throw new TemplateLineageValidationError("Selected template does not belong to the target fleet");
  }

  return {
    tenantVertical: tenantProvisioning.tenantVertical,
    provisioningType: tenantProvisioning.provisioningType,
    usesAcceleratorProductization: tenantProvisioning.usesAcceleratorProductization,
    portalTemplateId: template.id,
    portalTemplateVersionId: templateVersion.id,
  };
}
