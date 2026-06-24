import { describe, expect, it } from "vitest";
import { buildProfilePortalHref } from "@/components/accelerator/network/directory-page-card-actions";
import type { AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";

describe("accelerator directory profile links", () => {
  it("keeps generated directory drill views inside the directory for non-self profiles", () => {
    expect(buildProfilePortalHref({
      accessPortalSlug: null,
      allowCrossPortalNavigation: true,
      profile: buildProfile({
        portalHref: "/admin/accelerator/solutions/directory-portal-builder-preview?preview=portal-builder",
        slug: "aisha-rahman-ledgercare",
      }),
    })).toBeNull();

    expect(buildProfilePortalHref({
      accessPortalSlug: "logged-in-founder",
      allowCrossPortalNavigation: true,
      profile: buildProfile({
        portalHref: "/t/portal/aisha-rahman-ledgercare",
        slug: "aisha-rahman-ledgercare",
      }),
    })).toBeNull();
  });

  it("allows a logged-in member to open only their own full portal", () => {
    expect(buildProfilePortalHref({
      accessPortalSlug: "logged-in-founder",
      accessToken: "member-token",
      accessiblePortalSlugs: ["logged-in-founder"],
      profile: buildProfile({
        slug: "logged-in-founder",
      }),
    })).toBe("/t/portal/logged-in-founder?token=member-token");
  });
});

function buildProfile(
  overrides: Partial<AcceleratorNetworkDirectoryProfile> = {},
): AcceleratorNetworkDirectoryProfile {
  return {
    cohort: null,
    currentTools: [],
    expertiseOffered: [],
    founderBio: null,
    founderLocation: null,
    founderName: "Aisha Rahman",
    founderRole: "Founder",
    goals: [],
    growthAreas: [],
    headline: null,
    id: "profile_aisha_rahman",
    industries: [],
    links: [],
    mentorExpertise: [],
    openTo: [],
    peerTopics: [],
    portalHref: null,
    publishedAt: null,
    qualitiesSought: [],
    slug: "aisha-rahman-ledgercare",
    stage: null,
    startupName: "LedgerCare",
    strengths: [],
    supportAreas: [],
    updatedAt: null,
    ...overrides,
  };
}
