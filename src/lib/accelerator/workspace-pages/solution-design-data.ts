import {
  loadClientPortalSolutionDraft,
  serializeClientPortalSolutionDraftForEditor,
} from "@/lib/accelerator/solutions/client-portal-service";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";
import { buildSolutionPortalBlockDesignerState } from "./solution-design-model";
import {
  buildAvailableWidgetRows,
  buildSolutionsWorkspaceBackendState,
  type AcceleratorSolutionsWorkspaceClientPortalState,
} from "./solutions-shared";
import type { AcceleratorSolutionDesignWorkspacePageData } from "./solutions-client-contracts";
import {
  buildSuperAdminSolutionDesignHref,
  buildSuperAdminSolutionStageHref,
  buildSuperAdminSolutionsHref,
  type AcceleratorSolutionBuilderStage,
} from "./solutions-routes";

export async function loadAcceleratorSolutionDesignWorkspacePageData(args: {
  initialPortalPreviewOpen?: boolean;
  previewManagedObjectId?: string | null;
  solutionSlug: string;
  stage?: AcceleratorSolutionBuilderStage;
  workspace: EnabledAcceleratorWorkspaceContext;
}): Promise<AcceleratorSolutionDesignWorkspacePageData> {
  const generatedAt = new Date().toISOString();
  const db = getDemoAdminClient() ?? args.workspace.db;
  const backend = buildSolutionsWorkspaceBackendState({ configured: true });
  const availableWidgets = buildAvailableWidgetRows();

  try {
    const draft = await loadClientPortalSolutionDraft({
      db,
      tenantId: args.workspace.tenant.id,
      solutionSlug: args.solutionSlug,
    });
    if (!draft) {
      return buildUnavailableDesignData({ args, availableWidgets, backend, generatedAt, message: "Solution not found." });
    }

    const solution = serializeClientPortalSolutionDraftForEditor(draft);
    const previewObject = args.previewManagedObjectId
      ? await loadPreviewManagedObject({
          db,
          managedObjectId: args.previewManagedObjectId,
          tenantId: args.workspace.tenant.id,
        })
      : null;
    if (args.previewManagedObjectId && !previewObject) {
      return buildUnavailableDesignData({
        args,
        availableWidgets,
        backend,
        generatedAt,
        message: `Managed object ${args.previewManagedObjectId} was not found for ${args.workspace.tenant.slug}.`,
      });
    }
    return {
      generatedAt,
      tenantName: args.workspace.tenant.name,
      tenantSlug: args.workspace.tenant.slug,
      solutionsHref: buildSuperAdminSolutionsHref(args.workspace.tenant.slug),
      designHref: buildSuperAdminSolutionDesignHref(args.workspace.tenant.slug, solution.solutionSlug),
      stage: args.stage ?? "design",
      stageHrefs: buildStageHrefs(args.workspace.tenant.slug, solution.solutionSlug),
      backend,
      availableWidgets,
      solution,
      builder: buildSolutionPortalBlockDesignerState({
        previewObject,
        solution,
        tenantName: args.workspace.tenant.name,
        widgets: availableWidgets,
      }),
      error: null,
      initialPortalPreviewOpen: Boolean(args.initialPortalPreviewOpen),
      previewObject,
    };
  } catch (error) {
    return buildUnavailableDesignData({
      args,
      availableWidgets,
      backend: buildSolutionsWorkspaceBackendState({
        configured: true,
        error: error instanceof Error ? error.message : "Failed to load solution draft.",
      }),
      generatedAt,
      message: error instanceof Error ? error.message : "Failed to load solution draft.",
    });
  }
}

export type { AcceleratorSolutionDesignWorkspacePageData } from "./solutions-client-contracts";

function buildUnavailableDesignData(args: {
  args: {
    initialPortalPreviewOpen?: boolean;
    previewManagedObjectId?: string | null;
    solutionSlug: string;
    stage?: AcceleratorSolutionBuilderStage;
    workspace: EnabledAcceleratorWorkspaceContext;
  };
  availableWidgets: AcceleratorSolutionsWorkspaceClientPortalState["availableWidgets"];
  backend: ReturnType<typeof buildSolutionsWorkspaceBackendState>;
  generatedAt: string;
  message: string;
}) {
  return {
    generatedAt: args.generatedAt,
    tenantName: args.args.workspace.tenant.name,
    tenantSlug: args.args.workspace.tenant.slug,
    solutionsHref: buildSuperAdminSolutionsHref(args.args.workspace.tenant.slug),
    designHref: buildSuperAdminSolutionDesignHref(args.args.workspace.tenant.slug, args.args.solutionSlug),
    stage: args.args.stage ?? "design",
    stageHrefs: buildStageHrefs(args.args.workspace.tenant.slug, args.args.solutionSlug),
    backend: args.backend,
    availableWidgets: args.availableWidgets,
    solution: null,
    builder: null,
    error: args.message,
    initialPortalPreviewOpen: Boolean(args.args.initialPortalPreviewOpen),
    previewObject: null,
  };
}

function buildStageHrefs(tenantSlug: string, solutionSlug: string) {
  return {
    contracts: buildSuperAdminSolutionStageHref(tenantSlug, solutionSlug, "contracts"),
    design: buildSuperAdminSolutionStageHref(tenantSlug, solutionSlug, "design"),
    release: buildSuperAdminSolutionStageHref(tenantSlug, solutionSlug, "release"),
  };
}

async function loadPreviewManagedObject(args: {
  db: EnabledAcceleratorWorkspaceContext["db"];
  managedObjectId: string;
  tenantId: string;
}): Promise<AcceleratorSolutionDesignWorkspacePageData["previewObject"]> {
  const { data, error } = await args.db
    .from("accelerator_managed_objects")
    .select("managed_object_id, member_id, object_class, current_state, canonical_fields_json, derived_fields_json, updated_at")
    .eq("tenant_id", args.tenantId)
    .eq("managed_object_id", args.managedObjectId)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to load portal builder preview object.");
  const row = readRecord(data);
  const managedObjectId = readString(row.managed_object_id);
  if (!managedObjectId) return null;
  const canonicalFields = readRecord(row.canonical_fields_json);
  const derivedFields = readRecord(row.derived_fields_json);
  const fields = [canonicalFields, derivedFields];
  const displayName = firstStringField(fields, ["name", "founder_name", "subject.name", "full_name", "display_name"])
    ?? firstStringField(fields, ["company_name", "startup_name", "organization"])
    ?? managedObjectId;
  const company = firstStringField(fields, ["company_name", "company.name", "company", "startup_name", "organization"]);
  return {
    company,
    displayName,
    firstName: displayName.split(/\s+/)[0] ?? displayName,
    initials: initialsForName(displayName),
    managedObjectId,
    memberId: readString(row.member_id),
    objectClass: readString(row.object_class) ?? "member",
    role: firstStringField(fields, ["role", "title", "founder_role", "subject.role"]),
    stage: firstStringField(fields, ["stage", "company_stage", "funding_stage", "cohort"]),
    state: readString(row.current_state),
    updatedAt: readString(row.updated_at),
  };
}

function firstStringField(records: readonly Record<string, unknown>[], paths: readonly string[]) {
  for (const record of records) {
    for (const path of paths) {
      const value = readPath(record, path);
      if (typeof value === "string" && value.trim().length > 0) return value.trim();
      if (typeof value === "number" && Number.isFinite(value)) return String(value);
    }
  }
  return null;
}

function readPath(record: Record<string, unknown>, path: string) {
  if (Object.prototype.hasOwnProperty.call(record, path)) return record[path];
  return path.split(".").reduce<unknown>((cursor, segment) => {
    if (!cursor || typeof cursor !== "object" || Array.isArray(cursor)) return undefined;
    return (cursor as Record<string, unknown>)[segment];
  }, record);
}

function initialsForName(value: string) {
  const parts = value.split(/\s+/).filter(Boolean);
  const initials = parts.slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("");
  return initials || "MO";
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
