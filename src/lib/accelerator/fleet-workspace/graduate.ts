import type { SupabaseClient } from "@supabase/supabase-js";

type EngagementRow = {
  id: string;
  name?: string | null;
  slug?: string | null;
  fleet_id?: string | null;
  phase?: string | null;
};

type FleetRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export async function graduateAcceleratorPortalToAlumni(args: {
  actorUserId: string;
  db: SupabaseClient;
  portalId: string;
  tenantId: string;
}) {
  const { data: portal, error: portalError } = await args.db
    .from("engagements")
    .select("id, name, slug, fleet_id, phase")
    .eq("tenant_id", args.tenantId)
    .eq("id", args.portalId)
    .maybeSingle();

  if (portalError) {
    throw new Error(portalError.message || "Failed to load accelerator portal.");
  }

  const engagement = portal as EngagementRow | null;
  if (!engagement?.id) {
    throw new Error("Accelerator portal not found");
  }

  if (readString(engagement.phase) === "archived") {
    throw new Error("Archived portals cannot be graduated to alumni.");
  }

  const { data: alumniFleetRow, error: alumniFleetError } = await args.db
    .from("fleets")
    .select("id, slug, name")
    .eq("tenant_id", args.tenantId)
    .eq("slug", "alumni")
    .maybeSingle();

  if (alumniFleetError) {
    throw new Error(alumniFleetError.message || "Failed to load alumni fleet.");
  }

  const alumniFleet = alumniFleetRow as FleetRow | null;
  if (!alumniFleet?.id) {
    throw new Error("Alumni fleet is not configured for this tenant.");
  }

  if (engagement.fleet_id === alumniFleet.id) {
    return {
      alumniFleetId: alumniFleet.id,
      alumniFleetName: readString(alumniFleet.name) ?? "Alumni",
      alreadyInAlumni: true,
      portalId: engagement.id,
      portalName: readString(engagement.name) ?? "Untitled startup",
      previousFleetId: alumniFleet.id,
    };
  }

  const { data: previousFleetRow, error: previousFleetError } = engagement.fleet_id
    ? await args.db
        .from("fleets")
        .select("id, slug, name")
        .eq("tenant_id", args.tenantId)
        .eq("id", engagement.fleet_id)
        .maybeSingle()
    : { data: null, error: null };

  if (previousFleetError) {
    throw new Error(previousFleetError.message || "Failed to load current fleet.");
  }

  const previousFleet = previousFleetRow as FleetRow | null;

  const { error: updateError } = await args.db
    .from("engagements")
    .update({
      fleet_id: alumniFleet.id,
    })
    .eq("tenant_id", args.tenantId)
    .eq("id", engagement.id);

  if (updateError) {
    throw new Error(updateError.message || "Failed to move accelerator portal into alumni.");
  }

  const { error: eventError } = await args.db.rpc("insert_engagement_event", {
    p_engagement_id: engagement.id,
    p_event_type: "accelerator_portal_graduated_to_alumni",
    p_payload: {
      nextFleetId: alumniFleet.id,
      nextFleetName: readString(alumniFleet.name) ?? "Alumni",
      nextFleetSlug: readString(alumniFleet.slug) ?? "alumni",
      portalName: readString(engagement.name),
      portalSlug: readString(engagement.slug),
      previousFleetId: previousFleet?.id ?? engagement.fleet_id ?? null,
      previousFleetName: readString(previousFleet?.name),
      previousFleetSlug: readString(previousFleet?.slug),
    },
    p_actor_id: args.actorUserId,
    p_actor_type: "user",
    p_automation_account_id: null,
  });

  if (eventError) {
    console.error("[accelerator-fleet-graduation] failed to record engagement event:", eventError);
  }

  return {
    alumniFleetId: alumniFleet.id,
    alumniFleetName: readString(alumniFleet.name) ?? "Alumni",
    alreadyInAlumni: false,
    portalId: engagement.id,
    portalName: readString(engagement.name) ?? "Untitled startup",
    previousFleetId: previousFleet?.id ?? engagement.fleet_id ?? null,
  };
}
