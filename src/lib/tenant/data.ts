import type { SupabaseClient } from "@supabase/supabase-js";
import { listPublishedPortalEngagementIds } from "@/lib/portal/load-published-portal-runtime";
import { loadPortalRuntimeDescriptorForTenantId, resolvePortalRuntimeDescriptorFromTenant, type PortalRuntimeFamily } from "@/lib/portal/runtime-family";
import { resolvePortalRuntimeSummary } from "@/lib/portal/runtime-summary";

type TenantDomainRow = {
  hostname?: string | null;
  is_primary?: boolean | null;
};

type FleetRow = {
  id: string;
  name?: string | null;
  slug?: string | null;
  category?: string | null;
  status?: string | null;
  sort_order?: number | null;
};

type EngagementRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  phase?: string | null;
  fleet_id?: string | null;
  client_id?: string | null;
  updated_at?: string | null;
  published_runtime_family?: unknown;
  published_runtime_json?: unknown;
  portal_state?: unknown;
  portal_state_gated?: unknown;
};

type ClientRow = {
  id: string;
  name?: string | null;
};

type MemberRow = {
  user_id?: string | null;
};

type TenantRuntimeRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  metadata?: unknown;
  settings?: unknown;
};

export type TenantFleetSummary = {
  id: string;
  name: string;
  slug: string;
  category: string;
  status: string;
  portalCount: number;
  publishedPortalCount: number;
  latestPortalAt: string | null;
};

export type TenantPortalSummary = {
  id: string;
  slug: string;
  name: string;
  phase: string;
  fleetName: string;
  clientName: string;
  updatedAt: string | null;
  published: boolean;
};

export type TenantDashboardData = {
  runtimeFamily: PortalRuntimeFamily;
  primaryHostname: string | null;
  hostnames: string[];
  counts: {
    fleets: number;
    portals: number;
    publishedPortals: number;
    clients: number;
    members: number;
  };
  fleets: TenantFleetSummary[];
  recentPortals: TenantPortalSummary[];
};

type TenantPortalPublicationSummary = {
  runtimeFamily: PortalRuntimeFamily;
  published: boolean;
};

export function resolveTenantPortalPublicationSummary(args: {
  tenantRuntimeFamily: PortalRuntimeFamily;
  engagementId: string;
  portalState: unknown;
  portalStateGated?: unknown;
  publishedRuntimeFamily?: unknown;
  publishedRuntimeJson?: unknown;
  hospitalityPublishedEngagementIds?: ReadonlySet<string>;
}): TenantPortalPublicationSummary {
  const summary = resolvePortalRuntimeSummary(args);

  return {
    runtimeFamily: summary.runtimeFamily,
    published: summary.published,
  };
}

function sortDescendingDate(left?: string | null, right?: string | null) {
  const leftMs = left ? new Date(left).getTime() : 0;
  const rightMs = right ? new Date(right).getTime() : 0;
  return rightMs - leftMs;
}

function isMissingPublishedRuntimeColumnError(message: string) {
  return message.includes("published_runtime_") && message.includes("does not exist");
}

async function loadTenantEngagementRows(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  let result = await args.db
    .from("engagements")
    .select("id, slug, name, phase, fleet_id, client_id, updated_at, published_runtime_family, published_runtime_json, portal_state, portal_state_gated")
    .eq("tenant_id", args.tenantId)
    .order("updated_at", { ascending: false });

  if (result.error && isMissingPublishedRuntimeColumnError(result.error.message ?? "")) {
    result = await args.db
      .from("engagements")
      .select("id, slug, name, phase, fleet_id, client_id, updated_at, portal_state, portal_state_gated")
      .eq("tenant_id", args.tenantId)
      .order("updated_at", { ascending: false });
  }

  return result;
}

export async function getTenantDashboardData(args: {
  db: SupabaseClient;
  tenantId: string;
}): Promise<TenantDashboardData> {
  const [
    { data: tenantData },
    { data: domainData },
    { data: fleetData },
    { data: engagementData },
    { data: memberData },
    { data: clientData },
  ] = await Promise.all([
    args.db.from("tenants").select("id, slug, name, metadata, settings").eq("id", args.tenantId).maybeSingle(),
    args.db.from("tenant_domains").select("hostname, is_primary").eq("tenant_id", args.tenantId).order("is_primary", { ascending: false }),
    args.db.from("fleets").select("id, name, slug, category, status, sort_order").eq("tenant_id", args.tenantId).order("sort_order", { ascending: true }),
    loadTenantEngagementRows(args),
    args.db.from("tenant_members").select("user_id").eq("tenant_id", args.tenantId),
    args.db.from("clients").select("id, name").eq("tenant_id", args.tenantId),
  ]);

  const domains = (domainData ?? []) as TenantDomainRow[];
  const fleets = (fleetData ?? []) as FleetRow[];
  const engagements = (engagementData ?? []) as EngagementRow[];
  const members = (memberData ?? []) as MemberRow[];
  const clients = (clientData ?? []) as ClientRow[];
  const { data: loadedRuntimeDescriptor } = await loadPortalRuntimeDescriptorForTenantId({
    db: args.db,
    tenantId: args.tenantId,
  });
  const runtimeDescriptor = loadedRuntimeDescriptor ?? resolvePortalRuntimeDescriptorFromTenant(
    (tenantData ?? null) as TenantRuntimeRow | null,
  );
  const clientNameById = new Map<string, string>();
  const { data: hospitalityPublishedEngagementIds } = await listPublishedPortalEngagementIds({
    db: args.db,
    engagementIds: engagements.map((engagement) => engagement.id),
  });

  for (const client of clients) {
    clientNameById.set(client.id, client.name ?? "Client");
  }

  const fleetNameById = new Map<string, string>();
  for (const fleet of fleets) {
    fleetNameById.set(fleet.id, fleet.name ?? "Untitled fleet");
  }

  const fleetSummaries: TenantFleetSummary[] = fleets.map((fleet) => {
    const fleetEngagements = engagements.filter((engagement) => engagement.fleet_id === fleet.id);
    const publishedPortalCount = fleetEngagements.filter((engagement) => (
      resolveTenantPortalPublicationSummary({
        tenantRuntimeFamily: runtimeDescriptor.runtimeFamily,
        engagementId: engagement.id,
        portalState: engagement.portal_state,
        portalStateGated: engagement.portal_state_gated,
        publishedRuntimeFamily: engagement.published_runtime_family,
        publishedRuntimeJson: engagement.published_runtime_json,
        hospitalityPublishedEngagementIds,
      }).published
    )).length;
    const latestPortal = [...fleetEngagements].sort((left, right) => sortDescendingDate(left.updated_at, right.updated_at))[0];

    return {
      id: fleet.id,
      name: fleet.name ?? "Untitled fleet",
      slug: fleet.slug ?? fleet.id,
      category: fleet.category ?? "custom",
      status: fleet.status ?? "active",
      portalCount: fleetEngagements.length,
      publishedPortalCount,
      latestPortalAt: latestPortal?.updated_at ?? null,
    };
  });

  const recentPortals: TenantPortalSummary[] = engagements
    .map((engagement) => ({
      ...resolveTenantPortalPublicationSummary({
        tenantRuntimeFamily: runtimeDescriptor.runtimeFamily,
        engagementId: engagement.id,
        portalState: engagement.portal_state,
        portalStateGated: engagement.portal_state_gated,
        publishedRuntimeFamily: engagement.published_runtime_family,
        publishedRuntimeJson: engagement.published_runtime_json,
        hospitalityPublishedEngagementIds,
      }),
      id: engagement.id,
      slug: engagement.slug ?? engagement.id,
      name: engagement.name ?? "Untitled portal",
      phase: engagement.phase ?? "unknown",
      fleetName: engagement.fleet_id ? (fleetNameById.get(engagement.fleet_id) ?? "Unassigned fleet") : "Unassigned fleet",
      clientName: engagement.client_id ? (clientNameById.get(engagement.client_id) ?? "Client") : "Client",
      updatedAt: engagement.updated_at ?? null,
    }))
    .sort((left, right) => sortDescendingDate(left.updatedAt, right.updatedAt))
    .slice(0, 8);

  const primaryDomain = domains.find((domain) => domain.is_primary) ?? domains[0] ?? null;
  const publishedPortals = engagements.filter((engagement) => (
    resolveTenantPortalPublicationSummary({
      tenantRuntimeFamily: runtimeDescriptor.runtimeFamily,
      engagementId: engagement.id,
      portalState: engagement.portal_state,
      publishedRuntimeFamily: engagement.published_runtime_family,
      publishedRuntimeJson: engagement.published_runtime_json,
      hospitalityPublishedEngagementIds,
    }).published
  )).length;

  return {
    runtimeFamily: runtimeDescriptor.runtimeFamily,
    primaryHostname: primaryDomain?.hostname ?? null,
    hostnames: domains
      .map((domain) => domain.hostname)
      .filter((value): value is string => typeof value === "string" && value.length > 0),
    counts: {
      fleets: fleetSummaries.length,
      portals: engagements.length,
      publishedPortals,
      clients: clients.length,
      members: members.length,
    },
    fleets: fleetSummaries,
    recentPortals,
  };
}
