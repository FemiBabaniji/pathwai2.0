import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export const loadServerUserContext = cache(async (host: string | null = null) => {
  const supabase = await createClient(host ?? undefined);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return {
    supabase,
    user,
  };
});
