import { redirect } from "next/navigation";
import { requireTenantPageRole } from "@/lib/tenant/auth";

export default async function LegacyDashboardTeamPage() {
  const auth = await requireTenantPageRole(["owner", "admin"], {
    nextPath: "/dashboard/team",
  });

  redirect(`/${auth.tenant.slug}/dashboard/team`);
}
