import type { SupabaseClient } from "@supabase/supabase-js";
import { buildAcceleratorFleetWorkspaceData } from "./selectors";
import { ACCELERATOR_FOUNDER_ACTIVITY_EVENT_TYPES } from "./types";

export async function loadAcceleratorFleetWorkspaceData(args: {
  db: SupabaseClient;
  tenantId: string;
  tenantName?: string | null;
}) {
  const [{ data: fleets, error: fleetsError }, { data: engagements, error: engagementsError }] = await Promise.all([
    args.db
      .from("fleets")
      .select("id, slug, name, status, metadata, sort_order")
      .eq("tenant_id", args.tenantId)
      .order("sort_order", { ascending: true }),
    args.db
      .from("engagements")
      .select("id, slug, name, fleet_id, portal_template_version_id, updated_at, portal_state, portal_state_gated, client:clients(name)")
      .eq("tenant_id", args.tenantId)
      .neq("phase", "archived")
      .order("updated_at", { ascending: false }),
  ]);

  if (fleetsError) {
    throw new Error(fleetsError.message || "Failed to load accelerator fleets");
  }
  if (engagementsError) {
    throw new Error(engagementsError.message || "Failed to load accelerator portals");
  }

  const engagementRows = ((engagements ?? []) as Array<Record<string, unknown>>).map((engagement) => ({
    id: String(engagement.id),
    slug: typeof engagement.slug === "string" ? engagement.slug : null,
    name: typeof engagement.name === "string" ? engagement.name : null,
    fleet_id: typeof engagement.fleet_id === "string" ? engagement.fleet_id : null,
    portal_template_version_id: typeof engagement.portal_template_version_id === "string"
      ? engagement.portal_template_version_id
      : null,
    updated_at: typeof engagement.updated_at === "string" ? engagement.updated_at : null,
    portal_state: engagement.portal_state,
    portal_state_gated: engagement.portal_state_gated,
    client_name:
      engagement.client && typeof engagement.client === "object" && !Array.isArray(engagement.client)
        ? (typeof (engagement.client as Record<string, unknown>).name === "string"
            ? (engagement.client as Record<string, unknown>).name as string
            : null)
        : null,
  }));

  const engagementIds = engagementRows.map((engagement) => engagement.id);
  const { data: eventRows, error: eventsError } = engagementIds.length > 0
    ? await args.db
        .from("engagement_events")
        .select("engagement_id, event_type, payload, created_at")
        .in("engagement_id", engagementIds)
        .in("event_type", [...ACCELERATOR_FOUNDER_ACTIVITY_EVENT_TYPES])
        .order("created_at", { ascending: false })
    : { data: [], error: null };

  if (eventsError) {
    throw new Error(eventsError.message || "Failed to load accelerator founder activity");
  }

  return buildAcceleratorFleetWorkspaceData({
    tenantName: args.tenantName ?? null,
    fleets: (fleets ?? []) as Array<{
      id: string;
      slug?: string | null;
      name?: string | null;
      status?: string | null;
      metadata?: unknown;
      sort_order?: number | null;
    }>,
    engagements: engagementRows,
    events: (eventRows ?? []) as Array<{
      engagement_id: string;
      event_type?: string | null;
      payload?: unknown;
      created_at?: string | null;
    }>,
  });
}
