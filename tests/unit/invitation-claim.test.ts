import { describe, expect, it } from "vitest";
import {
  buildInvitationClaimExperience,
  buildTenantInvitationPortalAppRedirectMetadata,
  readTenantInvitationPortalAppRedirectMetadata,
} from "@/lib/tenant/invitation-claim";

describe("invitation claim experience", () => {
  it("treats accelerator admins as claiming a prepared workspace and routes them to onboarding", () => {
    expect(buildInvitationClaimExperience({
      role: "admin",
      tenantName: "BFN UofT",
      provisioningType: "accelerator",
    })).toEqual({
      title: "Claim your BFN UofT workspace",
      description: "Your incubator admin workspace is already prepared. Claim access to review setup, confirm Airtable intake, and start managing founders and mentors.",
      ctaLabel: "Claim workspace access",
      successMessage: "Workspace claimed. Redirecting to setup...",
      redirectPath: "/dashboard/onboarding",
      summaryLabel: "Pre-created incubator admin workspace",
    });
  });

  it("keeps non-admin accelerator invites on the standard workspace handoff", () => {
    expect(buildInvitationClaimExperience({
      role: "viewer",
      tenantName: "BFN UofT",
      provisioningType: "accelerator",
    })).toEqual({
      title: "You're invited to BFN UofT",
      description: "This incubator workspace is already prepared for you. Accept to continue into the workspace with your assigned access.",
      ctaLabel: "Accept invitation",
      successMessage: "Invitation accepted. Redirecting...",
      redirectPath: "/dashboard",
      summaryLabel: "Pre-created incubator workspace",
    });
  });

  it("gives immigration workspaces their own prepared-workspace copy", () => {
    expect(buildInvitationClaimExperience({
      role: "admin",
      tenantName: "Global Bridge",
      provisioningType: "immigration_workspace",
    })).toEqual({
      title: "Claim your Global Bridge workspace",
      description: "Your immigration workspace is already prepared. Claim access to review setup, confirm intake, and start managing your workspace.",
      ctaLabel: "Claim workspace access",
      successMessage: "Workspace claimed. Redirecting to setup...",
      redirectPath: "/dashboard/onboarding",
      summaryLabel: "Pre-created immigration workspace",
    });
  });

  it("canonicalizes operator app redirect metadata to the generated app entrypoint shape", () => {
    expect(buildTenantInvitationPortalAppRedirectMetadata({
      redirectHref: "/app/portal/portal live?releaseId=release live",
    })).toMatchObject({
      redirectHref: "/app/portal/portal%20live?releaseId=release%20live",
      summaryLabel: "Community app operator login",
    });
  });

  it("rejects operator app redirect metadata with extra params, fragments, or external origins", () => {
    for (const redirectHref of [
      "/app/portal/portal-live?releaseId=release-live&next=/dashboard",
      "/app/portal/portal-live?releaseId=release-live#seed",
      "https://evil.example/app/portal/portal-live?releaseId=release-live",
    ]) {
      expect(readTenantInvitationPortalAppRedirectMetadata({
        invitationKind: "tenant_portal_app_operator_redirect",
        redirectHref,
      })).toBeNull();
    }
  });
});
