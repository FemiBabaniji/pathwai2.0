import { buildAcceleratorPortalState } from "@/lib/accelerator/projector/build-portal-state";
import { buildFounderPortalStateInsertColumns } from "@/lib/founder/published-runtime-repository";
import { buildPublicPortalPageUrl } from "@/lib/public-runtime/shared/routes";
import { loadAcceleratorTemplateVersionById } from "@/lib/accelerator/repositories/template-repository";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { createClientId, slugifyClientName } from "@/types/client";
import {
  createEngagementId,
  createEngagementRoomId,
  DEFAULT_ENGAGEMENT_ROOMS,
  slugifyEngagementName,
  VALID_PHASES,
  type EngagementPhase,
  type EngagementRoomSchema,
} from "@/types/engagement";
import { createParticipantId, getDefaultAccess, isParticipantRole, type ParticipantRole } from "@/types/participant";
import type { TenantMembershipContext } from "./auth";
import { resolvePortalTemplateLineageForCreate } from "./template-lineage";

type TenantRecord = {
  id: string;
  tenant_id?: string | null;
  owner_id?: string | null;
  slug?: string | null;
};

export function getTenantCrudDb() {
  return getDemoAdminClient();
}

export function slugifyFleetName(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
}

export function normalizePortalPhase(value: unknown): EngagementPhase {
  return VALID_PHASES.includes(value as EngagementPhase)
    ? value as EngagementPhase
    : "intake";
}

// Re-export for callers that imported isParticipantRole from this module historically.
export { isParticipantRole };

export function getTenantOwnerUserId(context: Pick<TenantMembershipContext, "tenant" | "user">) {
  return context.tenant.ownerUserId || context.user.id;
}

export async function ensureUniqueTenantSlug(args: {
  db: ReturnType<typeof getTenantCrudDb>;
  table: "fleets" | "clients" | "engagements";
  tenantId: string;
  baseSlug: string;
  excludeId?: string | null;
}) {
  const db = args.db;
  if (!db) {
    throw new Error("Database not configured");
  }

  const normalizedBaseSlug = args.baseSlug.trim().toLowerCase() || "item";
  let query = db
    .from(args.table)
    .select("id, slug")
    .eq("tenant_id", args.tenantId)
    .like("slug", `${normalizedBaseSlug}%`);

  if (args.excludeId) {
    query = query.neq("id", args.excludeId);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || `Failed to load existing ${args.table} slugs`);
  }

  const taken = new Set(
    (data ?? [])
      .map((row) => (row as TenantRecord).slug)
      .filter((value): value is string => typeof value === "string" && value.length > 0),
  );

  if (!taken.has(normalizedBaseSlug)) {
    return normalizedBaseSlug;
  }

  let suffix = 2;
  let candidate = `${normalizedBaseSlug}-${suffix}`;
  while (taken.has(candidate)) {
    suffix += 1;
    candidate = `${normalizedBaseSlug}-${suffix}`;
  }

  return candidate;
}

export async function loadTenantFleet(
  db: ReturnType<typeof getTenantCrudDb>,
  tenantId: string,
  fleetId: string,
) {
  if (!db) {
    throw new Error("Database not configured");
  }

  const { data, error } = await db
    .from("fleets")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("id", fleetId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load fleet");
  }

  return data;
}

export async function loadTenantClient(
  db: ReturnType<typeof getTenantCrudDb>,
  tenantId: string,
  clientId: string,
) {
  if (!db) {
    throw new Error("Database not configured");
  }

  const { data, error } = await db
    .from("clients")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("id", clientId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load client");
  }

  return data;
}

export async function loadTenantPortal(
  db: ReturnType<typeof getTenantCrudDb>,
  tenantId: string,
  portalId: string,
) {
  if (!db) {
    throw new Error("Database not configured");
  }

  const { data, error } = await db
    .from("engagements")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("id", portalId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load portal");
  }

  return data;
}

export async function createTenantClient(args: {
  db: ReturnType<typeof getTenantCrudDb>;
  tenantId: string;
  ownerUserId: string;
  actorUserId: string;
  name: string;
  slug?: string | null;
  type?: string | null;
  industry?: string | null;
  website?: string | null;
  logoUrl?: string | null;
  notes?: string | null;
  tags?: string[] | null;
}) {
  const db = args.db;
  if (!db) {
    throw new Error("Database not configured");
  }

  const clientSlug = await ensureUniqueTenantSlug({
    db,
    table: "clients",
    tenantId: args.tenantId,
    baseSlug: (args.slug ? slugifyClientName(args.slug) : slugifyClientName(args.name)) || "client",
  });

  const clientId = createClientId();
  const { data, error } = await db
    .from("clients")
    .insert({
      id: clientId,
      tenant_id: args.tenantId,
      owner_id: args.ownerUserId,
      name: args.name,
      slug: clientSlug,
      type: args.type || "organization",
      industry: args.industry || null,
      website: args.website || null,
      logo_url: args.logoUrl || null,
      notes: args.notes || null,
      tags: args.tags || [],
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create client");
  }

  return data;
}

export function buildPortalRoomSchema(rooms?: unknown): EngagementRoomSchema[] {
  const candidateRooms = Array.isArray(rooms)
    ? rooms as EngagementRoomSchema[]
    : DEFAULT_ENGAGEMENT_ROOMS.map((room) => ({
        ...room,
        id: createEngagementRoomId(),
      } as EngagementRoomSchema));

  return candidateRooms.map((room, index) => ({
    id: room.id || createEngagementRoomId(),
    key: room.key,
    label: room.label,
    type: room.type,
    visibility: room.visibility,
    prompt: room.prompt,
    required: Boolean(room.required),
    orderIndex: typeof room.orderIndex === "number" ? room.orderIndex : index,
  }));
}

export async function seedPortalRooms(args: {
  db: ReturnType<typeof getTenantCrudDb>;
  portalId: string;
  roomSchemas: EngagementRoomSchema[];
}) {
  const db = args.db;
  if (!db || args.roomSchemas.length === 0) return;

  const roomInserts = args.roomSchemas.map((schema) => ({
    id: createEngagementRoomId(),
    engagement_id: args.portalId,
    key: schema.key,
    label: schema.label,
    room_type: schema.type,
    visibility: schema.visibility,
    prompt: schema.prompt || null,
    required: schema.required,
    order_index: schema.orderIndex,
  }));

  const { error } = await db.from("engagement_rooms").insert(roomInserts);
  if (error) {
    throw new Error(error.message || "Failed to create portal rooms");
  }
}

export async function seedPortalParticipants(args: {
  db: ReturnType<typeof getTenantCrudDb>;
  portalId: string;
  actorUserId: string;
  actorEmail: string | null;
  ownerName?: string | null;
  ownerEmail?: string | null;
  participants?: unknown;
}) {
  const db = args.db;
  if (!db) {
    throw new Error("Database not configured");
  }

  const ownerParticipant = {
    id: createParticipantId(),
    engagement_id: args.portalId,
    user_id: args.actorUserId,
    name: args.ownerName || args.actorEmail?.split("@")[0] || "Owner",
    email: args.ownerEmail || args.actorEmail || "",
    role: "lead_consultant" as const,
    access: getDefaultAccess("lead_consultant"),
    joined_at: new Date().toISOString(),
    invited_by: args.actorUserId,
  };

  const invitedParticipants = Array.isArray(args.participants)
    ? args.participants
        .filter((participant): participant is { name: string; email: string; role: ParticipantRole } => (
          Boolean(participant?.name)
          && Boolean(participant?.email)
          && isParticipantRole(participant?.role)
        ))
        .map((participant) => ({
          id: createParticipantId(),
          engagement_id: args.portalId,
          user_id: null,
          name: participant.name,
          email: participant.email,
          role: participant.role,
          access: getDefaultAccess(participant.role),
          invited_by: args.actorUserId,
        }))
    : [];

  const { error } = await db
    .from("engagement_participants")
    .insert([ownerParticipant, ...invitedParticipants]);

  if (error) {
    throw new Error(error.message || "Failed to create portal participants");
  }
}

export async function createTenantPortal(args: {
  db: ReturnType<typeof getTenantCrudDb>;
  context: Pick<TenantMembershipContext, "tenant" | "user">;
  name: string;
  slug?: string | null;
  description?: string | null;
  clientId?: string | null;
  clientName?: string | null;
  clientType?: string | null;
  clientIndustry?: string | null;
  clientWebsite?: string | null;
  clientLogoUrl?: string | null;
  clientNotes?: string | null;
  clientTags?: string[] | null;
  fleetId?: string | null;
  initialPhase?: unknown;
  source?: string | null;
  value?: number | null;
  currency?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  theme?: string | null;
  portalTemplateId?: string | null;
  portalTemplateVersionId?: string | null;
  rooms?: unknown;
  participants?: unknown;
  ownerName?: string | null;
  ownerEmail?: string | null;
}) {
  const db = args.db;
  if (!db) {
    throw new Error("Database not configured");
  }

  const tenantOwnerUserId = getTenantOwnerUserId(args.context);

  let resolvedClient: Record<string, unknown> | null = null;
  let resolvedClientId: string | null = null;
  if (args.clientId) {
    const client = await loadTenantClient(db, args.context.tenant.id, args.clientId);
    if (!client) {
      throw new Error("Selected client does not belong to this tenant");
    }
    resolvedClientId = client.id;
    resolvedClient = client as Record<string, unknown>;
  } else if (args.clientName) {
    const createdClient = await createTenantClient({
      db,
      tenantId: args.context.tenant.id,
      ownerUserId: tenantOwnerUserId,
      actorUserId: args.context.user.id,
      name: args.clientName,
      type: args.clientType,
      industry: args.clientIndustry,
      website: args.clientWebsite,
      logoUrl: args.clientLogoUrl,
      notes: args.clientNotes,
      tags: args.clientTags,
    });
    resolvedClientId = createdClient.id;
    resolvedClient = createdClient as Record<string, unknown>;
  }

  let resolvedFleet: Record<string, unknown> | null = null;
  if (args.fleetId) {
    const fleet = await loadTenantFleet(db, args.context.tenant.id, args.fleetId);
    if (!fleet) {
      throw new Error("Selected fleet does not belong to this tenant");
    }
    resolvedFleet = fleet as Record<string, unknown>;
  }

  const templateLineage = await resolvePortalTemplateLineageForCreate({
    db,
    tenantId: args.context.tenant.id,
    fleetId: args.fleetId ?? null,
    portalTemplateId: args.portalTemplateId ?? null,
    portalTemplateVersionId: args.portalTemplateVersionId ?? null,
  });

  const portalSlug = await ensureUniqueTenantSlug({
    db,
    table: "engagements",
    tenantId: args.context.tenant.id,
    baseSlug: (args.slug ? slugifyEngagementName(args.slug) : slugifyEngagementName(args.name)) || "portal",
  });

  const portalId = createEngagementId();
  const phase = normalizePortalPhase(args.initialPhase);
  const roomSchemas = buildPortalRoomSchema(args.rooms);
  let initialPortalState: Record<string, unknown> | null = null;

  if (templateLineage.usesAcceleratorProductization && templateLineage.portalTemplateVersionId) {
    const templateVersion = await loadAcceleratorTemplateVersionById(db, templateLineage.portalTemplateVersionId);
    if (!templateVersion) {
      throw new Error("Selected accelerator template version could not be loaded");
    }

    initialPortalState = buildAcceleratorPortalState({
      template: templateVersion.loaded,
      engagement: {
        name: args.name,
        phase,
      },
      client: resolvedClient
        ? {
            name: typeof resolvedClient.name === "string" ? resolvedClient.name : null,
            website: typeof resolvedClient.website === "string" ? resolvedClient.website : null,
            logoUrl: typeof resolvedClient.logo_url === "string" ? resolvedClient.logo_url : null,
          }
        : null,
      fleet: resolvedFleet
        ? {
            id: typeof resolvedFleet.id === "string" ? resolvedFleet.id : null,
            slug: typeof resolvedFleet.slug === "string" ? resolvedFleet.slug : null,
            name: typeof resolvedFleet.name === "string" ? resolvedFleet.name : null,
            metadata: resolvedFleet.metadata,
          }
        : null,
      existingDataPack: {
        founder: {
          name: args.ownerName ?? null,
          email: args.ownerEmail ?? args.context.user.email ?? null,
          role: "Founder",
        },
        startup: {
          name: args.clientName ?? args.name,
        },
      },
      tenantBranding: {
        tenantName: args.context.tenant.name ?? null,
      },
    });
  }

  const { data: portal, error } = await db
    .from("engagements")
    .insert({
      id: portalId,
      tenant_id: args.context.tenant.id,
      fleet_id: args.fleetId || null,
      owner_id: tenantOwnerUserId,
      client_id: resolvedClientId,
      name: args.name,
      slug: portalSlug,
      phase,
      source: args.source || null,
      value: args.value ?? null,
      currency: args.currency || "USD",
      start_date: args.startDate || null,
      end_date: args.endDate || null,
      theme: args.theme || "dark",
      portal_template_id: templateLineage.portalTemplateId,
      portal_template_version_id: templateLineage.portalTemplateVersionId,
      ...buildFounderPortalStateInsertColumns(initialPortalState ?? undefined),
      room_schema: roomSchemas,
    })
    .select("*")
    .single();

  if (error || !portal) {
    throw new Error(error?.message || "Failed to create portal");
  }

  try {
    await seedPortalRooms({
      db,
      portalId,
      roomSchemas,
    });

    await seedPortalParticipants({
      db,
      portalId,
      actorUserId: args.context.user.id,
      actorEmail: args.context.user.email ?? null,
      ownerName: args.ownerName,
      ownerEmail: args.ownerEmail,
      participants: args.participants,
    });
  } catch (seedError) {
    await db.from("engagements").delete().eq("id", portalId);
    throw seedError;
  }

  const transitionReason = args.source ? `Seeded from ${args.source}` : "Created from tenant portal API";

  const [{ error: transitionError }, { error: eventError }] = await Promise.all([
    db.from("engagement_phase_transitions").insert({
      engagement_id: portalId,
      from_phase: null,
      to_phase: phase,
      transitioned_by: args.context.user.id,
      reason: transitionReason,
    }),
    db.rpc("insert_engagement_event", {
      p_engagement_id: portalId,
      p_event_type: "engagement_created",
      p_payload: {
        name: args.name,
        description: args.description || null,
        clientId: resolvedClientId,
        fleetId: args.fleetId || null,
        source: args.source || null,
        initialPhase: phase,
        rooms: roomSchemas,
        ownerId: args.context.user.id,
        ownerName: args.ownerName || null,
        ownerEmail: args.ownerEmail || null,
        tenantId: args.context.tenant.id,
        portalTemplateId: templateLineage.portalTemplateId,
        portalTemplateVersionId: templateLineage.portalTemplateVersionId,
      },
      p_actor_id: args.context.user.id,
      p_actor_type: "user",
      p_automation_account_id: null,
    }),
  ]);

  if (transitionError) {
    console.error("Tenant portal transition seed failed:", transitionError);
  }

  if (eventError) {
    console.error("Tenant portal creation event failed:", eventError);
  }

  return portal;
}

export function buildPortalUrl(hostname: string, slug: string, token?: string | null, currentHost?: string | null) {
  return buildPublicPortalPageUrl({
    runtimeFamily: "accelerator",
    slug,
    token,
    tenantHostname: hostname,
    currentHost,
    publicRouteStyle: "default_host",
  });
}
