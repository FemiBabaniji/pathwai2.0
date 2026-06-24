import { SupabaseClient } from "@supabase/supabase-js";
import { getLogger, serializeError } from "@/lib/observability/logger";

export async function logIntegrationEvent(
  supabase: SupabaseClient,
  params: {
    engagementId: string;
    eventType: string;
    payload: Record<string, unknown>;
    actorId?: string | null;
    actorType?: "user" | "ai" | "system";
  },
) {
  try {
    await supabase.rpc("insert_engagement_event", {
      p_engagement_id: params.engagementId,
      p_event_type: params.eventType,
      p_payload: params.payload,
      p_actor_id: params.actorId || null,
      p_actor_type: params.actorType || "system",
    });
  } catch (error) {
    getLogger({ component: "integrations.events" }).warn(
      { err: serializeError(error), engagementId: params.engagementId, eventType: params.eventType },
      "Failed to log integration event",
    );
  }
}
