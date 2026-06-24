import type { TenantProvisioningType } from "./provisioning-types";
import { usesAcceleratorProductizationForProvisioningType } from "./provisioning-types";

export type InvitationClaimRole = "admin" | "editor" | "viewer";

export type InvitationClaimExperience = {
  ctaLabel: string;
  description: string;
  redirectPath: string;
  successMessage: string;
  summaryLabel: string | null;
  title: string;
};

export const TENANT_INVITATION_PORTAL_APP_REDIRECT_KIND = "tenant_portal_app_operator_redirect";

export type TenantInvitationPortalAppRedirectMetadata = {
  invitationKind: typeof TENANT_INVITATION_PORTAL_APP_REDIRECT_KIND;
  redirectHref: string;
  successMessage: string;
  summaryLabel: string;
};

export function buildTenantInvitationPortalAppRedirectMetadata(args: {
  redirectHref: string;
  successMessage?: string | null;
  summaryLabel?: string | null;
}): TenantInvitationPortalAppRedirectMetadata {
  const redirectHref = normalizePortalAppRedirectHref(args.redirectHref);
  if (!redirectHref) {
    throw new Error("Operator app invitation redirects must target a generated portal app path.");
  }

  return {
    invitationKind: TENANT_INVITATION_PORTAL_APP_REDIRECT_KIND,
    redirectHref,
    successMessage: args.successMessage?.trim() || "Operator access accepted. Opening the community app...",
    summaryLabel: args.summaryLabel?.trim() || "Community app operator login",
  };
}

export function readTenantInvitationPortalAppRedirectMetadata(
  metadata: Record<string, unknown> | null | undefined,
): TenantInvitationPortalAppRedirectMetadata | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  if (metadata.invitationKind !== TENANT_INVITATION_PORTAL_APP_REDIRECT_KIND) return null;
  const redirectHref = typeof metadata.redirectHref === "string"
    ? normalizePortalAppRedirectHref(metadata.redirectHref)
    : null;
  if (!redirectHref) return null;

  return {
    invitationKind: TENANT_INVITATION_PORTAL_APP_REDIRECT_KIND,
    redirectHref,
    successMessage: typeof metadata.successMessage === "string" && metadata.successMessage.trim().length > 0
      ? metadata.successMessage.trim()
      : "Operator access accepted. Opening the community app...",
    summaryLabel: typeof metadata.summaryLabel === "string" && metadata.summaryLabel.trim().length > 0
      ? metadata.summaryLabel.trim()
      : "Community app operator login",
  };
}

export function buildInvitationClaimExperience(args: {
  role: InvitationClaimRole;
  tenantName: string;
  provisioningType: TenantProvisioningType;
}): InvitationClaimExperience {
  if (args.provisioningType === "immigration_workspace" && args.role === "admin") {
    return {
      title: `Claim your ${args.tenantName} workspace`,
      description: "Your immigration workspace is already prepared. Claim access to review setup, confirm intake, and start managing your workspace.",
      ctaLabel: "Claim workspace access",
      successMessage: "Workspace claimed. Redirecting to setup...",
      redirectPath: "/dashboard/onboarding",
      summaryLabel: "Pre-created immigration workspace",
    };
  }

  if (args.provisioningType === "immigration_workspace") {
    return {
      title: `You're invited to ${args.tenantName}`,
      description: "This immigration workspace is already prepared for you. Accept to continue into the workspace with your assigned access.",
      ctaLabel: "Accept invitation",
      successMessage: "Invitation accepted. Redirecting...",
      redirectPath: "/dashboard",
      summaryLabel: "Pre-created immigration workspace",
    };
  }

  if (usesAcceleratorProductizationForProvisioningType(args.provisioningType) && args.role === "admin") {
    return {
      title: `Claim your ${args.tenantName} workspace`,
      description: `Your incubator admin workspace is already prepared. Claim access to review setup, confirm Airtable intake, and start managing founders and mentors.`,
      ctaLabel: "Claim workspace access",
      successMessage: "Workspace claimed. Redirecting to setup...",
      redirectPath: "/dashboard/onboarding",
      summaryLabel: "Pre-created incubator admin workspace",
    };
  }

  if (usesAcceleratorProductizationForProvisioningType(args.provisioningType)) {
    return {
      title: `You're invited to ${args.tenantName}`,
      description: `This incubator workspace is already prepared for you. Accept to continue into the workspace with your assigned access.`,
      ctaLabel: "Accept invitation",
      successMessage: "Invitation accepted. Redirecting...",
      redirectPath: "/dashboard",
      summaryLabel: "Pre-created incubator workspace",
    };
  }

  return {
    title: `You're invited to ${args.tenantName}`,
    description: `You've been invited to join ${args.tenantName} as a ${args.role}. Accept to get access to the workspace.`,
    ctaLabel: "Accept invitation",
    successMessage: "Invitation accepted. Redirecting...",
    redirectPath: "/dashboard",
    summaryLabel: null,
  };
}

function normalizePortalAppRedirectHref(value: string) {
  const trimmed = value.trim();
  if (!trimmed || !trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  try {
    const url = new URL(trimmed, "https://coarray.local");
    if (url.origin !== "https://coarray.local") return null;
    if (url.hash) return null;
    const segments = url.pathname.split("/").filter(Boolean);
    const searchEntries = Array.from(url.searchParams.keys());
    const releaseId = url.searchParams.get("releaseId")?.trim();
    if (
      segments.length !== 3
      || segments[0] !== "app"
      || segments[1] !== "portal"
      || !segments[2]
      || !releaseId
      || searchEntries.length !== 1
      || searchEntries[0] !== "releaseId"
    ) {
      return null;
    }
    return `/app/portal/${encodeURIComponent(decodeURIComponent(segments[2]))}?releaseId=${encodeURIComponent(releaseId)}`;
  } catch {
    return null;
  }
}
