import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import type { Database } from "./types";
import { getSupabaseCookieOptions } from "./cookie-options";

export async function createClient(host?: string | null) {
  const cookieStore = await cookies();
  const headerStore = await headers();
  const cookieOptions = getSupabaseCookieOptions(
    host ?? headerStore.get("x-forwarded-host") ?? headerStore.get("host"),
  );

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions,
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from Server Component — ignore
          }
        },
      },
    }
  );
}
