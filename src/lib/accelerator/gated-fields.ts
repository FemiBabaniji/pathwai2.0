import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildUpdatedAcceleratorPortalStateWriteBundle,
  loadAcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";
import { applyAtomicAcceleratorPortalMutation } from "@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation";
import {
  isPortfolioFieldCurrentlyGated,
  type PortfolioStoredState,
} from "@/lib/accelerator/portfolio/provenance";
import {
  listActiveAcceleratorGatedFields,
  resolveStoredStateFromRow,
  sortTenantAcceleratorGatedFields,
} from "./gated-fields-list";
import type { EngagementSnapshotRow } from "./gated-fields-shared";

export type {
  AcceleratorFounderGatedFieldRow,
  AcceleratorGatedFieldRow,
} from "./gated-fields-shared";
export {
  buildAcceleratorGatedFieldProvenanceId,
  listActiveAcceleratorGatedFields,
  listFounderVisibleAcceleratorGatedFields,
  parseAcceleratorGatedFieldProvenanceId,
} from "./gated-fields-list";

export async function loadTenantAcceleratorGatedFields(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("engagements")
    .select("id, slug, name, tenant_id, portal_template_version_id, published_runtime_family, published_runtime_json, published_runtime_updated_at, portal_state, portal_state_gated")
    .eq("tenant_id", args.tenantId);

  if (error) {
    throw new Error(error.message || "Failed to load tenant portals.");
  }

  return sortTenantAcceleratorGatedFields(
    ((data ?? []) as EngagementSnapshotRow[])
      .flatMap((row) => listActiveAcceleratorGatedFields({
        portalId: row.id,
        portalName: typeof row.name === "string" ? row.name : null,
        portalSlug: typeof row.slug === "string" ? row.slug : null,
        storedState: resolveStoredStateFromRow(row),
      })),
  );
}

async function clearActiveAcceleratorFieldAccessGate(args: {
  db: SupabaseClient;
  tenantId: string;
  portalId: string;
  canonicalPath: string;
  actorUserId: string;
  reason: string;
}) {
  const { error } = await args.db
    .from("accelerator_field_access_gates")
    .update({
      cleared_at: new Date().toISOString(),
      cleared_reason: args.reason,
      cleared_by_actor_id: args.actorUserId,
      cleared_by_actor_type: "operator",
    })
    .eq("tenant_id", args.tenantId)
    .eq("portal_id", args.portalId)
    .eq("field_path", args.canonicalPath)
    .is("cleared_at", null);

  if (error) {
    throw new Error(error.message || "Failed to clear accelerator field access gate.");
  }
}

export function applyUngateToPortfolioStoredState(args: {
  storedState: PortfolioStoredState;
  canonicalPath: string;
  reason: string;
  ungatedAt: string;
  ungatedUntil?: string | null;
}) {
  const current = args.storedState.provenance[args.canonicalPath] ?? null;
  if (!current) {
    throw new Error("Gated provenance row not found.");
  }

  if (!isPortfolioFieldCurrentlyGated({ provenance: current, now: new Date(args.ungatedAt) })) {
    throw new Error("Gated provenance row is not currently gated.");
  }

  return {
    ...args.storedState,
    updatedAt: args.ungatedAt,
    provenance: {
      ...args.storedState.provenance,
      [args.canonicalPath]: {
        ...current,
        ungatedAt: args.ungatedAt,
        ungatedUntil: args.ungatedUntil ?? null,
        ungatedReason: args.reason,
      },
    },
  } satisfies PortfolioStoredState;
}

export async function ungateAcceleratorGatedField(args: {
  db: SupabaseClient;
  tenantId: string;
  portalId: string;
  canonicalPath: string;
  actorUserId: string;
  reason: string;
  ungatedUntil?: string | null;
}) {
  const context = await loadAcceleratorPortalContext({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
  });
  if (!context) {
    throw new Error("Accelerator portal not found.");
  }

  const storedState = context.snapshot.portfolioState ?? null;
  if (!storedState) {
    throw new Error("No portfolio state is available for this portal.");
  }

  const previousRow = listActiveAcceleratorGatedFields({
    portalId: args.portalId,
    storedState,
  }).find((row) => row.canonicalPath === args.canonicalPath) ?? null;
  if (!previousRow) {
    throw new Error("Gated provenance row not found.");
  }

  const ungatedAt = new Date().toISOString();
  const nextStoredState = applyUngateToPortfolioStoredState({
    storedState,
    canonicalPath: args.canonicalPath,
    reason: args.reason,
    ungatedAt,
    ungatedUntil: args.ungatedUntil ?? null,
  });
  const portalStateBundle = buildUpdatedAcceleratorPortalStateWriteBundle({
    context,
    portalName: context.portal.name,
    updateSource: "operator_update",
    portfolioState: nextStoredState,
  });
  const mutation = await applyAtomicAcceleratorPortalMutation({
    db: args.db,
    engagementId: context.portal.id,
    tenantId: args.tenantId,
    portalName: context.portal.name,
    portalState: portalStateBundle.portalState,
    portalStateGated: portalStateBundle.portalStateGated,
    events: [
      {
        eventType: "accelerator_gated_field_ungated",
        payload: {
          canonicalPath: args.canonicalPath,
          provenanceId: previousRow.provenanceId,
          reason: args.reason,
          requiredScopes: previousRow.requiredScopes,
          gatedAt: previousRow.gatedAt,
          lastValueHash: previousRow.lastValueHash,
          ungatedUntil: args.ungatedUntil ?? null,
        },
        actorId: args.actorUserId,
        actorType: "operator",
      },
    ],
  });
  await clearActiveAcceleratorFieldAccessGate({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
    canonicalPath: args.canonicalPath,
    actorUserId: args.actorUserId,
    reason: args.reason,
  });

  return {
    ungatedAt,
    eventId: mutation.eventIds[0] ?? null,
    row: previousRow,
  };
}
