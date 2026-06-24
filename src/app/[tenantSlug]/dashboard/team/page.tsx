import { notFound } from "next/navigation";
import { TenantTeamManagementPage } from "@/components/dashboard/tenant/TenantTeamManagementPage";
import { listTenantPublishedCommunityPortalAppOptions } from "@/lib/accelerator/app-runtime";
import { requireTenantSlugPageRole } from "@/lib/tenant/auth";
import {
  getInvitationsAdminDb,
  listTenantInvitations,
  listTenantMembers,
} from "@/lib/tenant/invitations";

export default async function TenantDashboardTeamPage({
  params,
}: {
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await params;
  const auth = await requireTenantSlugPageRole(tenantSlug, ["owner", "admin"], {
    nextPath: `/${tenantSlug}/dashboard/team`,
  });

  const db = getInvitationsAdminDb();
  if (!db) {
    notFound();
  }

  const [members, invitations, communityAppOptions] = await Promise.all([
    listTenantMembers(db, { tenantId: auth.tenant.id }),
    listTenantInvitations(db, { tenantId: auth.tenant.id }),
    listTenantPublishedCommunityPortalAppOptions({ db, tenantId: auth.tenant.id }),
  ]);

  return (
    <TenantTeamManagementPage
      actorRole={auth.tenantRole}
      communityAppOptions={communityAppOptions}
      initialInvitations={invitations}
      initialMembers={members}
      settingsHref={`/${tenantSlug}/dashboard/settings`}
      tenantName={auth.tenant.name}
    />
  );
}
