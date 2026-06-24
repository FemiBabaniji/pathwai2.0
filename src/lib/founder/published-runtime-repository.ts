import type { SupabaseClient } from "@supabase/supabase-js";
import {
  loadPortalStateForViewer,
  splitAcceleratorPortalStateForStorage,
  type AcceleratorPortalStateViewer,
} from "@/lib/accelerator/portal-state-access";

// Compatibility boundary for founder-family runtime reads. Callers may hand us
// raw portal rows, but every downstream consumer gets the helper-projected
// snapshot rather than reading `portal_state` / `published_runtime_json`
// directly.
export type FounderPublishedRuntimeFamily = "accelerator" | "immigration";
export type FounderPortalStateViewer = AcceleratorPortalStateViewer;

export type FounderPublishedRuntimeRow = {
  id: string;
  tenant_id?: string | null;
  portal_template_version_id?: string | null;
  published_runtime_family?: unknown;
  published_runtime_json?: unknown;
  published_runtime_updated_at?: string | null;
  portal_state?: unknown;
  portal_state_gated?: unknown;
};

function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function isFounderPublishedRuntimeFamily(value: unknown): value is FounderPublishedRuntimeFamily {
  return value === "accelerator" || value === "immigration";
}

export function readFounderPublishedRuntimeFromSnapshot(snapshot: unknown) {
  const record = asObject(snapshot);
  if (!record) {
    return null;
  }

  const runtimeFamily = isFounderPublishedRuntimeFamily(record.runtimeFamily)
    ? record.runtimeFamily
    : null;

  if (!runtimeFamily) {
    return null;
  }

  return {
    runtimeFamily,
    snapshot: record,
    publishedAt: readString(record.publishedAt),
  };
}

export function readFounderPublishedRuntimeRecord(
  row: FounderPublishedRuntimeRow | null | undefined,
  viewer?: FounderPortalStateViewer | null,
) {
  if (!row) {
    return null;
  }

  const mergedPortalState = loadPortalStateForViewer({
    portalState: row.portal_state,
    portalStateGated: row.portal_state_gated,
    viewer,
  });
  const mergedPublishedRuntime = loadPortalStateForViewer({
    portalState: row.published_runtime_json ?? row.portal_state,
    portalStateGated: row.portal_state_gated,
    viewer,
  });
  const fallbackRuntime = readFounderPublishedRuntimeFromSnapshot(
    mergedPublishedRuntime ?? mergedPortalState,
  );
  const runtimeFamily = isFounderPublishedRuntimeFamily(row.published_runtime_family)
    ? row.published_runtime_family
    : fallbackRuntime?.runtimeFamily ?? null;
  const snapshot = mergedPublishedRuntime ?? mergedPortalState;

  if (!runtimeFamily || !snapshot) {
    return null;
  }

  return {
    tenantId: readString(row.tenant_id),
    portalTemplateVersionId: readString(row.portal_template_version_id),
    runtimeFamily,
    snapshot,
    publishedRuntimeUpdatedAt: readString(row.published_runtime_updated_at) ?? fallbackRuntime?.publishedAt ?? null,
  };
}

export function buildFounderPublishedRuntimeColumns(args: {
  portalState: unknown;
  updatedAt?: string | null;
}) {
  const founderRuntime = readFounderPublishedRuntimeFromSnapshot(
    splitAcceleratorPortalStateForStorage(args.portalState).portalState,
  );
  if (!founderRuntime) {
    return {};
  }

  return {
    published_runtime_family: founderRuntime.runtimeFamily,
    published_runtime_json: founderRuntime.snapshot,
    published_runtime_updated_at: founderRuntime.publishedAt ?? args.updatedAt ?? new Date().toISOString(),
  };
}

export function buildFounderPortalStateInsertColumns(portalState: unknown) {
  const splitState = splitAcceleratorPortalStateForStorage(portalState);
  const portalStateRecord = asObject(splitState.portalState);
  if (!portalStateRecord) {
    return {};
  }

  return {
    portal_state: portalStateRecord,
    portal_state_gated: splitState.portalStateGated,
    ...buildFounderPublishedRuntimeColumns({ portalState: portalStateRecord }),
  };
}

export function buildFounderPortalStateUpdateColumns(args: {
  portalState: unknown;
  portalStateGated?: unknown;
  portalName?: string | null;
  updatedAt?: string | null;
}) {
  const splitState = splitAcceleratorPortalStateForStorage(args.portalState);
  const portalStateRecord = asObject(splitState.portalState);
  if (!portalStateRecord) {
    return {};
  }
  const rawPortalStateRecord = asObject(args.portalState);
  const derivedGatedStateRecord = asObject(splitState.portalStateGated);
  const shouldUseDerivedGatedState = JSON.stringify(splitState.portalState) !== JSON.stringify(rawPortalStateRecord);
  const gatedStateRecord = asObject(args.portalStateGated)
    ?? (shouldUseDerivedGatedState ? derivedGatedStateRecord : null);

  const update = {
    portal_state: portalStateRecord,
    ...buildFounderPublishedRuntimeColumns({
      portalState: portalStateRecord,
      updatedAt: args.updatedAt,
    }),
  } as Record<string, unknown>;

  if (args.portalStateGated !== undefined || shouldUseDerivedGatedState) {
    update.portal_state_gated = gatedStateRecord ?? null;
  }

  const portalName = readString(args.portalName);
  if (portalName) {
    update.name = portalName;
  }

  if (args.updatedAt) {
    update.updated_at = args.updatedAt;
  }

  return update;
}

export async function loadFounderPublishedRuntimeRowByEngagementId(args: {
  db: SupabaseClient;
  engagementId: string;
}) {
  const publishedRuntimeResult = await args.db
    .from("engagements")
    .select("id, tenant_id, portal_template_version_id, published_runtime_family, published_runtime_json, published_runtime_updated_at, portal_state, portal_state_gated")
    .eq("id", args.engagementId)
    .maybeSingle();

  const errorMessage = publishedRuntimeResult.error?.message ?? "";
  if (
    (!errorMessage.includes("published_runtime_") && !errorMessage.includes("portal_state_gated"))
    || !errorMessage.includes("does not exist")
  ) {
    return publishedRuntimeResult;
  }

  return args.db
    .from("engagements")
    .select("id, tenant_id, portal_template_version_id, portal_state, portal_state_gated")
    .eq("id", args.engagementId)
    .maybeSingle();
}
