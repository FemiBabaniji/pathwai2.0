import type { SupabaseClient } from "@supabase/supabase-js";

type JsonObject = Record<string, unknown>;

export async function mirrorPortalStateCache(args: {
  db: SupabaseClient;
  engagementId: string;
  portalState: JsonObject;
}) {
  const { error } = await args.db
    .from("engagements")
    .update({ portal_state: args.portalState })
    .eq("id", args.engagementId);

  if (error) {
    throw new Error(error.message || "Failed to mirror projected portal state");
  }

  return args.portalState;
}
