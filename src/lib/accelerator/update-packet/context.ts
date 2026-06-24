import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildLoadedAcceleratorTemplateFromPublishedSnapshot,
  parseAcceleratorPublishedSnapshot,
  type AcceleratorPublishedSnapshot,
} from "@/lib/accelerator/published-snapshot";
import {
  loadPortalStateForViewer,
  type AcceleratorPortalStateViewer,
} from "@/lib/accelerator/portal-state-access";
import { loadAcceleratorTemplateVersionById } from "@/lib/accelerator/repositories/template-repository";
import { readFounderPublishedRuntimeRecord } from "@/lib/founder/published-runtime-repository";

export type JsonRecord = Record<string, unknown>;

export type PortalRow = {
  id: string;
  tenant_id?: string | null;
  client_id?: string | null;
  fleet_id?: string | null;
  name: string;
  phase?: string | null;
  portal_template_version_id?: string | null;
  portal_state?: unknown;
  portal_state_gated?: unknown;
  published_runtime_family?: unknown;
  published_runtime_json?: unknown;
  published_runtime_updated_at?: string | null;
};

export type ClientRow = {
  id: string;
  name?: string | null;
  website?: string | null;
  logo_url?: string | null;
};

export type FleetRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  metadata?: unknown;
};

export type ParticipantRow = {
  id: string;
  user_id?: string | null;
  email?: string | null;
  role?: string | null;
  joined_at?: string | null;
};

export type TenantRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  settings?: unknown;
};

export function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeEmail(value: unknown) {
  const email = readString(value);
  return email ? email.toLowerCase() : null;
}

function filterClaimedParticipants(participants?: ParticipantRow[] | null) {
  return (participants ?? []).filter((participant) => readString(participant.user_id));
}

export type AcceleratorPortalClaimState = {
  founderClaimed: boolean;
  claimantParticipantId: string | null;
  claimantUserId: string | null;
  claimantEmail: string | null;
};

export function resolveAcceleratorFounderClaimState(args: {
  founderEmail?: string | null;
  participants?: ParticipantRow[] | null;
}): AcceleratorPortalClaimState {
  const founderEmail = normalizeEmail(args.founderEmail);
  const claimedParticipants = filterClaimedParticipants(args.participants);
  const claimant = founderEmail
    ? claimedParticipants.find((participant) => normalizeEmail(participant.email) === founderEmail) ?? null
    : claimedParticipants[0] ?? null;

  return {
    founderClaimed: Boolean(claimant),
    claimantParticipantId: claimant?.id ?? null,
    claimantUserId: readString(claimant?.user_id) ?? null,
    claimantEmail: normalizeEmail(claimant?.email) ?? null,
  };
}

export type AcceleratorPortalContext = {
  portal: PortalRow;
  snapshot: AcceleratorPublishedSnapshot;
  template: ReturnType<typeof buildLoadedAcceleratorTemplateFromPublishedSnapshot>;
  client: ClientRow | null;
  fleet: FleetRow | null;
  tenant: TenantRow | null;
  claimState: AcceleratorPortalClaimState;
};

async function loadPortalRow(args: {
  db: SupabaseClient;
  tenantId: string;
  portalId: string;
}) {
  const { data, error } = await args.db
    .from("engagements")
    .select("id, tenant_id, client_id, fleet_id, name, phase, portal_template_version_id, portal_state, portal_state_gated, published_runtime_family, published_runtime_json, published_runtime_updated_at")
    .eq("tenant_id", args.tenantId)
    .eq("id", args.portalId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load accelerator portal");
  }

  return data as PortalRow | null;
}

function parsePortalSnapshot(portal: PortalRow, viewer?: AcceleratorPortalStateViewer | null) {
  const founderPublishedRuntime = readFounderPublishedRuntimeRecord(portal, viewer ?? {
    actorClass: "operator_owner",
  });
  return founderPublishedRuntime
    ? parseAcceleratorPublishedSnapshot(founderPublishedRuntime.snapshot)
    : null;
}

async function loadPortalRelations(args: {
  db: SupabaseClient;
  portal: PortalRow;
}) {
  const { db, portal } = args;
  const [clientResult, fleetResult, participantResult, tenantResult] = await Promise.all([
    portal.client_id
      ? db.from("clients").select("id, name, website, logo_url").eq("id", portal.client_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    portal.fleet_id
      ? db.from("fleets").select("id, slug, name, metadata").eq("id", portal.fleet_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    db
      .from("engagement_participants")
      .select("id, user_id, email, role, joined_at")
      .eq("engagement_id", portal.id)
      .eq("role", "client_contact"),
    portal.tenant_id
      ? db.from("tenants").select("id, slug, name, settings").eq("id", portal.tenant_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (clientResult.error) throw new Error(clientResult.error.message || "Failed to load accelerator portal client");
  if (fleetResult.error) throw new Error(fleetResult.error.message || "Failed to load accelerator portal fleet");
  if (participantResult.error) throw new Error(participantResult.error.message || "Failed to load accelerator portal claim state");
  if (tenantResult.error) throw new Error(tenantResult.error.message || "Failed to load accelerator tenant context");

  return {
    client: clientResult.data as ClientRow | null,
    fleet: fleetResult.data as FleetRow | null,
    tenant: tenantResult.data as TenantRow | null,
    participants: Array.isArray(participantResult.data)
      ? filterClaimedParticipants(participantResult.data as ParticipantRow[])
      : [],
  };
}

async function loadPortalTemplate(args: {
  db: SupabaseClient;
  portal: PortalRow;
  snapshot: AcceleratorPublishedSnapshot;
}) {
  const template = buildLoadedAcceleratorTemplateFromPublishedSnapshot(args.snapshot);
  const templateVersionId = readString(args.portal.portal_template_version_id) ?? args.snapshot.template.versionId;

  if (!templateVersionId) {
    return template;
  }

  const templateVersion = await loadAcceleratorTemplateVersionById(args.db, templateVersionId);
  return templateVersion ? templateVersion.loaded : template;
}

export async function loadAcceleratorPortalContext(args: {
  db: SupabaseClient;
  tenantId: string;
  portalId: string;
  viewer?: AcceleratorPortalStateViewer | null;
}) {
  const portal = await loadPortalRow(args);
  if (!portal) return null;

  const snapshot = parsePortalSnapshot(portal, args.viewer);
  if (!snapshot) {
    return null;
  }
  // Downstream context.portal.portal_state reads use this viewer-projected copy,
  // not the raw engagement row payload.
  const mergedPortalState = loadPortalStateForViewer({
    portalState: portal.portal_state ?? portal.published_runtime_json,
    portalStateGated: portal.portal_state_gated,
    viewer: args.viewer ?? {
      actorClass: "operator_owner",
    },
  });

  const [relations, template] = await Promise.all([
    loadPortalRelations({
      db: args.db,
      portal,
    }),
    loadPortalTemplate({
      db: args.db,
      portal,
      snapshot,
    }),
  ]);

  return {
    portal: {
      ...portal,
      portal_state: mergedPortalState,
    },
    snapshot,
    template,
    client: relations.client,
    fleet: relations.fleet,
    tenant: relations.tenant,
    claimState: resolveAcceleratorFounderClaimState({
      founderEmail: snapshot.acceleratorDataPack.founder.email,
      participants: relations.participants,
    }),
  } satisfies AcceleratorPortalContext;
}
