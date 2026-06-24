import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

// Service role client — bypasses RLS.
// Use for server-side data fetching where no user session exists.
// NEVER expose to browser or client components.

let _adminClient: SupabaseClient<Database> | null = null;

export function getAdminClient(): SupabaseClient<Database> | null {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }

  if (!_adminClient) {
    _adminClient = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
  }

  return _adminClient;
}

// Untyped admin client for tables that don't yet have a generated Database
// schema. Intentionally `any`: callers work against locally-narrowed structural
// types (e.g. QueryableSupabase, FleetStorageClient, BillingDb) and `any` is
// assignable to all of them. Replace with `SupabaseClient<Database>` once the
// schema generation is wired up.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AdminDb = any;

// Named identity cast at the boundary between typed Database-aware clients
// and helpers that query tables not yet in the generated Database type.
// Prefer this over `as never` so the intent is documented at the cast site.
export function asAdminDb(db: unknown): AdminDb {
  return db as AdminDb;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _demoClient: SupabaseClient<any> | null = null;

/**
 * @deprecated Prefer runtime-specific boundary helpers instead of importing the
 * raw service-role client into public route code. This client bypasses RLS.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getDemoAdminClient(): SupabaseClient<any> | null {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }

  if (!_demoClient) {
    _demoClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
  }

  return _demoClient;
}

// Legacy export for backwards compatibility
export const adminClient = getAdminClient();
