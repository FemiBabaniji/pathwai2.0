import type { User } from "@supabase/supabase-js";

export const BFN_DEMO_ADMIN_PROVIDER = "bfn_demo_admin";

export function isBfnDemoAdminUser(user?: { app_metadata?: User["app_metadata"] | null } | null) {
  const provider = user?.app_metadata?.provider;
  const providers = user?.app_metadata?.providers;
  return provider === BFN_DEMO_ADMIN_PROVIDER
    || (Array.isArray(providers) && providers.includes(BFN_DEMO_ADMIN_PROVIDER));
}
