import type { TenantMembershipContext } from "@/lib/tenant/auth";

export function readSessionUserName(context: {
  user?: Pick<TenantMembershipContext["user"], "email" | "user_metadata"> | null;
}) {
  return typeof context.user?.user_metadata?.full_name === "string"
    ? context.user.user_metadata.full_name
    : context.user?.email?.split("@")[0] ?? null;
}
