import type { SupabaseClient } from "@supabase/supabase-js";
import type { ControllerEventInput } from "./types";

export async function dispatchAcceleratorApprovalGrantedEvent(args: {
  db: SupabaseClient;
  tenantId: string;
  actorId: string;
  event: ControllerEventInput;
}) {
  void args;
  return {
    ok: true as const,
    eventId: null,
  };
}
