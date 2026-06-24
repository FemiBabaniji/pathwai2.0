import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";
import { getSupabaseCookieOptions } from "./cookie-options";

export function createClient() {
  const cookieOptions = typeof window === "undefined"
    ? undefined
    : getSupabaseCookieOptions(window.location.host);

  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions,
    }
  );
}
