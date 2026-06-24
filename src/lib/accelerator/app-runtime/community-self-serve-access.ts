import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildTenantPortalMemberSetupRecordsForTarget,
  createSupabaseAcceleratorStateEngineStore,
  type AcceleratorTenantPortalAppRuntime,
} from "@/lib/accelerator/state-engine";
import { buildTenantPortalAppEntrypoint } from "./member-access-activation";

type CommunityAccessDb = SupabaseClient;

type CommunitySelfServeActivationAudit = {
  actorUserId: string;
  reason: "community_self_serve_entry";
  surface: "generated_portal_app_page" | "portal_app_access_service";
};

export type TenantPublishedCommunityPortalAppOption = {
  accessMode: "tenant_members";
  appId: string;
  entrypointHref: string;
  label: string;
  portalId: string;
  releaseId: string;
  solutionSlug: string;
  updatedAt: string | null;
};

export async function ensureCommunitySelfServePortalAccess(args: {
  audit?: CommunitySelfServeActivationAudit | null;
  db: CommunityAccessDb;
  portalId: string;
  releaseId: string;
  userId: string;
  now?: () => string;
}) {
  const portalApp = await loadPublishedTenantPortalApp(args);
  if (portalApp?.login.accessPolicy.mode !== "tenant_members") {
    return { ensured: false, reason: "not_self_serve" as const };
  }
  if (!portalApp) return { ensured: false, reason: "not_self_serve" as const };

  const issuedAt = args.now?.() ?? new Date().toISOString();
  const relationship = portalApp.login.accessPolicy.requiredRelationship;
  await activateAuditedCommunitySelfServeAccess({
    appId: portalApp.appId,
    actorUserId: args.audit?.actorUserId ?? args.userId,
    audit: args.audit ?? {
      actorUserId: args.userId,
      reason: "community_self_serve_entry",
      surface: "portal_app_access_service",
    },
    db: args.db,
    portalId: portalApp.hierarchy.portalId,
    relation: relationship.relation,
    releaseId: portalApp.blueprintReleaseId,
    objectType: relationship.objectType,
    tenantId: portalApp.tenantId,
    userId: args.userId,
    joinedAt: issuedAt,
  });

  const store = createSupabaseAcceleratorStateEngineStore(args.db);
  const records = buildTenantPortalMemberSetupRecordsForTarget({
    createdAt: issuedAt,
    portalApp,
    targetUserId: args.userId,
  });
  for (const session of records.sessions) await store.recordPortalMemberSetupSession(session);
  for (const request of records.intakeRequests) await store.recordPortalMemberIntakeRequest(request);
  return { ensured: true, portalApp, reason: null };
}

export async function listTenantPublishedCommunityPortalAppOptions(args: {
  db: CommunityAccessDb;
  tenantId: string;
}): Promise<TenantPublishedCommunityPortalAppOption[]> {
  const { data, error } = await args.db
    .from("accelerator_portal_instances")
    .select("portal_id, blueprint_release_id, updated_at, app_runtime_json")
    .eq("tenant_id", args.tenantId)
    .eq("runtime_state", "published")
    .order("updated_at", { ascending: false });
  if (error) {
    throw new Error(error.message || "Failed to load published community apps.");
  }

  const seen = new Set<string>();
  return ((data ?? []) as PortalInstanceRow[])
    .map((row) => {
      const portalApp = readPortalAppRuntime(row.app_runtime_json);
      if (!portalApp) return null;
      if (!portalAppMatchesPublishedRow(portalApp, row)) return null;
      if (!isTenantOperatorLoginPortalApp(portalApp, args.tenantId)) return null;
      const portalId = portalApp.hierarchy.portalId || row.portal_id;
      const releaseId = portalApp.blueprintReleaseId || row.blueprint_release_id;
      if (!portalId || !releaseId) return null;
      const key = `${portalId}:${releaseId}`;
      if (seen.has(key)) return null;
      seen.add(key);
      return {
        accessMode: "tenant_members" as const,
        appId: portalApp.appId,
        entrypointHref: buildTenantPortalAppEntrypoint({ portalId, releaseId }),
        label: humanizeSolutionSlug(portalApp.solutionSlug),
        portalId,
        releaseId,
        solutionSlug: portalApp.solutionSlug,
        updatedAt: readString(row.updated_at),
      };
    })
    .filter((option): option is TenantPublishedCommunityPortalAppOption => Boolean(option));
}

async function activateAuditedCommunitySelfServeAccess(args: {
  appId: string;
  actorUserId: string;
  audit: CommunitySelfServeActivationAudit;
  db: CommunityAccessDb;
  objectType: "portal" | "portal_object";
  portalId: string;
  relation: "can_read" | "can_write";
  releaseId: string;
  tenantId: string;
  userId: string;
  joinedAt: string;
}) {
  const { error } = await args.db.rpc("activate_accelerator_community_self_serve_access", {
    p_actor_user_id: args.actorUserId,
    p_app_id: args.appId,
    p_audit: args.audit,
    p_joined_at: args.joinedAt,
    p_required_object_type: args.objectType,
    p_required_relation: args.relation,
    p_portal_id: args.portalId,
    p_release_id: args.releaseId,
    p_tenant_id: args.tenantId,
    p_user_id: args.userId,
  });
  if (error) {
    throw new Error(readErrorMessage(error, "Failed to activate audited community membership."));
  }
}

export async function loadCommunitySelfServePortalApp(args: {
  db: CommunityAccessDb;
  portalId: string;
  releaseId: string;
}) {
  const portalApp = await loadPublishedTenantPortalApp(args);
  return portalApp?.login.accessPolicy.mode === "tenant_members" ? portalApp : null;
}

export async function loadPublishedTenantOperatorLoginPortalApp(args: {
  db: CommunityAccessDb;
  portalId: string;
  releaseId: string;
  tenantId: string;
}) {
  const portalApp = await loadPublishedTenantPortalApp(args);
  return portalApp && isTenantOperatorLoginPortalApp(portalApp, args.tenantId) ? portalApp : null;
}

export async function loadPublishedTenantPortalApp(args: {
  db: CommunityAccessDb;
  portalId: string;
  releaseId: string;
}) {
  if (!args.releaseId) {
    throw new Error("releaseId is required to load a generated portal app.");
  }
  const query = args.db
    .from("accelerator_portal_instances")
    .select("tenant_id,portal_id,blueprint_release_id,app_runtime_json")
    .eq("portal_id", args.portalId)
    .eq("runtime_state", "published")
    .eq("blueprint_release_id", args.releaseId);
  const { data } = await query.order("instantiated_at", { ascending: false }).limit(1).maybeSingle();
  const row = data as PortalInstanceRow | null;
  const portalApp = readPortalAppRuntime(row?.app_runtime_json);
  return portalApp && row && portalAppMatchesPublishedRow(portalApp, row) ? portalApp : null;
}

type PortalInstanceRow = {
  app_runtime_json?: unknown;
  blueprint_release_id?: string | null;
  portal_id?: string | null;
  tenant_id?: string | null;
  updated_at?: string | null;
};

function readPortalAppRuntime(value: unknown): AcceleratorTenantPortalAppRuntime | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const runtime = value as Partial<AcceleratorTenantPortalAppRuntime>;
  const hierarchy = readRecord(runtime.hierarchy);
  const login = readRecord(runtime.login);
  const accessPolicy = readRecord(login?.accessPolicy);
  return runtime.schema === "accelerator.tenant_portal_app_runtime"
    && readNonEmptyString(runtime.appId)
    && readNonEmptyString(runtime.tenantId)
    && readNonEmptyString(runtime.blueprintReleaseId)
    && readNonEmptyString(hierarchy?.portalId)
    && readNonEmptyString(accessPolicy?.mode)
    ? runtime as AcceleratorTenantPortalAppRuntime
    : null;
}

function isTenantOperatorLoginPortalApp(
  portalApp: AcceleratorTenantPortalAppRuntime,
  tenantId: string,
) {
  return portalApp.tenantId === tenantId
    && portalApp.login.accessPolicy.mode === "tenant_members"
    && portalApp.login.accessPolicy.allowTenantAdmins === true;
}

function portalAppMatchesPublishedRow(
  portalApp: AcceleratorTenantPortalAppRuntime,
  row: PortalInstanceRow,
) {
  return portalApp.tenantId === row.tenant_id
    && portalApp.hierarchy.portalId === row.portal_id
    && portalApp.blueprintReleaseId === row.blueprint_release_id;
}

function readErrorMessage(error: unknown, fallback: string) {
  return error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? error.message
    : fallback;
}

function humanizeSolutionSlug(value: string) {
  const words = value
    .split(/[-_\s]+/g)
    .map((word) => word.trim())
    .filter(Boolean);
  if (words.length === 0) return "Community app";
  return words.map((word) => `${word[0]?.toUpperCase() ?? ""}${word.slice(1)}`).join(" ");
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNonEmptyString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}
