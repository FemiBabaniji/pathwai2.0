import { notFound } from "next/navigation";
import { TenantInvitationClaimPage } from "@/components/tenant/TenantInvitationClaimPage";
import { loadServerUserContext } from "@/lib/auth/server-user";
import { readTenantPortalAppInvitationMetadata } from "@/lib/accelerator/app-runtime";
import {
  buildInvitationClaimExperience,
  readTenantInvitationPortalAppRedirectMetadata,
} from "@/lib/tenant/invitation-claim";
import {
  findInvitationByToken,
  getInvitationsAdminDb,
  isInvitationExpired,
} from "@/lib/tenant/invitations";
import { resolveTenantProvisioningTypeFromTenant } from "@/lib/tenant/provisioning-types";

export default async function InvitationClaimPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const db = getInvitationsAdminDb();
  if (!db) {
    notFound();
  }

  const invitation = await findInvitationByToken(db, { token });
  if (!invitation) {
    notFound();
  }

  const { data: tenantRow, error: tenantError } = await db
    .from("tenants")
    .select("slug, name, settings, metadata")
    .eq("id", invitation.tenantId)
    .maybeSingle();
  if (tenantError || !tenantRow) {
    notFound();
  }

  const tenant = tenantRow as {
    metadata?: Record<string, unknown> | null;
    name?: string | null;
    settings?: Record<string, unknown> | null;
    slug?: string | null;
  };
  const tenantSlug = typeof tenant.slug === "string" && tenant.slug.trim().length > 0
    ? tenant.slug
    : invitation.tenantId;
  const tenantName = typeof tenant.name === "string" && tenant.name.trim().length > 0
    ? tenant.name
    : tenantSlug;
  const claimExperience = buildInvitationClaimExperience({
    role: invitation.role,
    tenantName,
    provisioningType: resolveTenantProvisioningTypeFromTenant({
      metadata: tenant.metadata ?? {},
      settings: tenant.settings ?? {},
    }),
  });
  const portalAppMetadata = readTenantPortalAppInvitationMetadata(invitation.metadata);
  const portalAppRedirectMetadata = readTenantInvitationPortalAppRedirectMetadata(invitation.metadata);
  const { user } = await loadServerUserContext();
  const status = isInvitationExpired(invitation) ? "expired" : invitation.status;
  const redirectHref = portalAppMetadata?.redirectHref
    ?? portalAppRedirectMetadata?.redirectHref
    ?? `/${tenantSlug}${claimExperience.redirectPath}`;

  return (
    <TenantInvitationClaimPage
      ctaLabel={claimExperience.ctaLabel}
      description={claimExperience.description}
      invitedEmail={invitation.email}
      redirectHref={redirectHref}
      signInHref={`/auth/login?next=${encodeURIComponent(`/invite/${token}`)}`}
      signedInEmail={user?.email ?? null}
      status={status}
      successMessage={portalAppRedirectMetadata?.successMessage ?? claimExperience.successMessage}
      summaryLabel={portalAppRedirectMetadata?.summaryLabel ?? claimExperience.summaryLabel}
      tenantName={tenantName}
      title={claimExperience.title}
      token={token}
    />
  );
}
