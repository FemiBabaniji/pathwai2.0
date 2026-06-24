import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getDemoAdminClientMock,
  loadCachedAcceleratorNetworkDirectoryProfilesMock,
  loadAcceleratorNetworkDirectoryContextMock,
  loadServerUserContextMock,
  redirectMock,
  buildAcceleratorNetworkDirectoryRuleMatchesMock,
  resolveBfnAccessContextMock,
  resolveAcceleratorDirectoryAccessMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  loadCachedAcceleratorNetworkDirectoryProfilesMock: vi.fn(() => []),
  loadAcceleratorNetworkDirectoryContextMock: vi.fn(),
  loadServerUserContextMock: vi.fn(),
  redirectMock: vi.fn(),
  buildAcceleratorNetworkDirectoryRuleMatchesMock: vi.fn(() => []),
  resolveBfnAccessContextMock: vi.fn(),
  resolveAcceleratorDirectoryAccessMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  notFound: vi.fn(),
  redirect: redirectMock,
  useRouter: vi.fn(() => ({
    prefetch: vi.fn(),
  })),
}));

vi.mock("@/components/accelerator/network/BfnNetworkDirectory", () => ({
  AcceleratorNetworkDirectory: (props: {
    accessiblePortalSlugs?: string[] | null;
    backToPortalHref?: string | null;
    deferInitialSmartResults?: boolean;
    directoryAccessMode?: string;
    initialMatches?: Array<{ profile: { founderName: string } }>;
    initialQuery?: string;
    initialScope?: string | null;
  }) => createElement(
    "div",
    {
      "data-accessible-portals": JSON.stringify(props.accessiblePortalSlugs ?? null),
      "data-back-to-portal-href": props.backToPortalHref ?? "",
      "data-directory-access-mode": props.directoryAccessMode ?? "",
      "data-defer-smart-results": props.deferInitialSmartResults ? "true" : "false",
      "data-initial-query": props.initialQuery ?? "",
      "data-initial-scope": props.initialScope ?? "",
    },
    props.initialMatches?.map((match) => match.profile.founderName).join("|") ?? "Mock directory",
  ),
  BfnNetworkDirectory: (props: {
    accessiblePortalSlugs?: string[] | null;
    backToPortalHref?: string | null;
    deferInitialSmartResults?: boolean;
    directoryAccessMode?: string;
    initialMatches?: Array<{ profile: { founderName: string } }>;
    initialQuery?: string;
    initialScope?: string | null;
  }) => createElement(
    "div",
    {
      "data-accessible-portals": JSON.stringify(props.accessiblePortalSlugs ?? null),
      "data-back-to-portal-href": props.backToPortalHref ?? "",
      "data-directory-access-mode": props.directoryAccessMode ?? "",
      "data-defer-smart-results": props.deferInitialSmartResults ? "true" : "false",
      "data-initial-query": props.initialQuery ?? "",
      "data-initial-scope": props.initialScope ?? "",
    },
    props.initialMatches?.map((match) => match.profile.founderName).join("|") ?? "Mock directory",
  ),
}));

vi.mock("@/components/dashboard/accelerator/sidebar/AcceleratorWorkspaceShell", () => ({
  AcceleratorWorkspaceShell: (props: {
    campaignsHref?: string | null;
    children?: ReactNode;
    questionnairesHref?: string | null;
  }) => (
    createElement(
      "div",
      {
        "data-campaigns-href": props.campaignsHref ?? "",
        "data-questionnaires-href": props.questionnairesHref ?? "",
      },
      props.children ?? "Mock workspace shell",
    )
  ),
}));

vi.mock("@/lib/accelerator/directory-access", () => ({
  resolveAcceleratorDirectoryAccess: resolveAcceleratorDirectoryAccessMock,
}));

vi.mock("@/lib/accelerator/bfn/rbac", () => ({
  resolveBfnAccessContext: resolveBfnAccessContextMock,
}));

vi.mock("@/lib/accelerator/network-directory/build-surface-matches", () => ({
  buildAcceleratorNetworkDirectoryRuleMatches: buildAcceleratorNetworkDirectoryRuleMatchesMock,
}));

vi.mock("@/lib/accelerator/network-directory/load-cached-profiles", () => ({
  loadCachedAcceleratorNetworkDirectoryProfiles: loadCachedAcceleratorNetworkDirectoryProfilesMock,
}));

vi.mock("@/lib/accelerator/network-directory/load", () => ({
  loadAcceleratorNetworkDirectoryContext: loadAcceleratorNetworkDirectoryContextMock,
}));

vi.mock("@/lib/auth/server-user", () => ({
  loadServerUserContext: loadServerUserContextMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

import { renderWorkspaceAcceleratorDirectoryPage } from "@/lib/accelerator/network-directory/render-workspace-directory-page";
import { renderPublicAcceleratorDirectoryPage } from "@/lib/accelerator/network-directory/render-public-directory-page";

function buildDirectoryRecord(overrides?: Partial<{
  portalId: string;
  portalSlug: string;
  founderName: string;
  startupName: string;
  stage: string;
  updatedAt: string;
  publishedAt: string;
}>) {
  return {
    tenantId: "tenant-1",
    portalId: overrides?.portalId ?? "portal-atlas",
    portalSlug: overrides?.portalSlug ?? "atlas-health",
    packetId: null,
    portalSource: null,
    founderName: overrides?.founderName ?? "Alicia Stone",
    founderEmail: null,
    founderRole: "Founder",
    founderLocation: "Toronto",
    founderBio: "Founder profile",
    startupName: overrides?.startupName ?? "Atlas Health",
    headline: "Care navigation for newcomer families",
    stage: overrides?.stage ?? "MVP",
    revenueStatus: null,
    industries: ["Health Tech"],
    cohort: "BFN 2026",
    openTo: ["Peer Mentorship"],
    supportAreas: ["Fundraising"],
    supportQuestions: [],
    mentorExpertise: [],
    expertiseOffered: ["Product Strategy"],
    peerTopics: [],
    strengths: [],
    growthAreas: [],
    goals: [],
    qualitiesSought: [],
    currentTools: [],
    links: [],
    readinessScore: null,
    readinessLabel: null,
    founderClaimed: true,
    status: "published" as const,
    updatedAt: overrides?.updatedAt ?? "2026-05-04T12:00:00.000Z",
    publishedAt: overrides?.publishedAt ?? "2026-05-04T12:00:00.000Z",
    lastActivityAt: overrides?.updatedAt ?? "2026-05-04T12:00:00.000Z",
  };
}

function buildDirectoryProfile(overrides?: Partial<{
  id: string;
  slug: string;
  founderName: string;
  startupName: string;
  stage: string;
}>) {
  return {
    id: overrides?.id ?? "portal-atlas",
    slug: overrides?.slug ?? "atlas-health",
    founderName: overrides?.founderName ?? "Alicia Stone",
    founderRole: "Founder",
    founderLocation: "Toronto",
    founderBio: "Founder profile",
    startupName: overrides?.startupName ?? "Atlas Health",
    headline: "Care navigation for newcomer families",
    stage: overrides?.stage ?? "MVP",
    industries: ["Health Tech"],
    cohort: "BFN 2026",
    openTo: ["Peer Mentorship"],
    supportAreas: ["Fundraising"],
    mentorExpertise: [],
    expertiseOffered: ["Product Strategy"],
    peerTopics: [],
    strengths: [],
    growthAreas: [],
    goals: [],
    qualitiesSought: [],
    currentTools: [],
    links: [],
    updatedAt: "2026-05-04T12:00:00.000Z",
    publishedAt: "2026-05-04T12:00:00.000Z",
  };
}

function buildDirectoryMatch(profile: ReturnType<typeof buildDirectoryProfile>) {
  return {
    profile,
    score: 100,
    reasons: [`${profile.founderName} matches the search.`],
    relationshipSummary: null,
    matchedSignals: ["query"],
    inferenceMode: "rules" as const,
    inferenceProvider: null,
    inferenceModel: null,
    confidence: 1,
  };
}

function buildDirectoryContext(overrides?: Partial<{
  sourceProfile: { id: string; slug: string };
  visibleRecords: Array<ReturnType<typeof buildDirectoryRecord>>;
}>) {
  const visibleRecords = overrides?.visibleRecords ?? [];
  const sourceProfile = overrides?.sourceProfile
    ? {
        id: overrides.sourceProfile.id,
        slug: overrides.sourceProfile.slug,
        founderName: "Alicia Stone",
        founderRole: "Founder",
        founderLocation: "Toronto",
        founderBio: "Founder profile",
        startupName: "Atlas Health",
        headline: "Care navigation for newcomer families",
        stage: "MVP",
        industries: ["Health Tech"],
        cohort: "BFN 2026",
        openTo: ["Peer Mentorship"],
        supportAreas: ["Fundraising"],
        mentorExpertise: [],
        expertiseOffered: ["Product Strategy"],
        peerTopics: [],
        strengths: [],
        growthAreas: [],
        goals: [],
        qualitiesSought: [],
        currentTools: [],
        links: [],
        updatedAt: "2026-05-04T12:00:00.000Z",
        publishedAt: "2026-05-04T12:00:00.000Z",
      }
    : null;

  return {
    index: {},
    settings: {},
    data: {
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN UofT",
        hostname: "network.example.com",
        productPresetKey: "bfn_networking",
        publicRouteStyle: "tenant_slug",
      },
      stats: {
        totalProfiles: visibleRecords.length,
        openToIntroProfiles: visibleRecords.length,
        expertiseProfiles: visibleRecords.length,
        supportProfiles: visibleRecords.length,
        scopeCounts: {
          all: visibleRecords.length,
          pilot: visibleRecords.filter((record) => record.stage.toLowerCase().includes("pilot")).length,
          recent: visibleRecords.length,
          smart: visibleRecords.length,
        },
      },
      profiles: [],
      sourceProfile,
    },
    visibleRecords,
  };
}

describe("workspace accelerator directory renderer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getDemoAdminClientMock.mockReturnValue(buildDirectoryRendererDbMock() as never);
    loadServerUserContextMock.mockResolvedValue({
      user: { id: "user-1" },
    });
    resolveAcceleratorDirectoryAccessMock.mockResolvedValue({
      ok: true,
      accessMode: "member",
      tenantRole: "admin",
    });
    resolveBfnAccessContextMock.mockResolvedValue(null);
    loadAcceleratorNetworkDirectoryContextMock.mockResolvedValue(buildDirectoryContext());
  });

  it("keeps questionnaires visible in the operator-shell sidebar", async () => {
    const page = await renderWorkspaceAcceleratorDirectoryPage({
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN UofT",
      } as never,
      productConfig: {
        directoryAccessPolicy: "tenant_members_only",
      } as never,
      searchParams: Promise.resolve({}),
      basePath: "/bfn-uoft/directory",
    });

    const html = renderToStaticMarkup(page);

    expect(html).toContain('data-campaigns-href="/bfn-uoft/dashboard/campaigns"');
    expect(html).toContain('data-questionnaires-href="/bfn-uoft/dashboard/questionnaires"');
    expect(html).toContain('data-accessible-portals="null"');
    expect(html).toContain('data-directory-access-mode="workspace"');
    expect(html).toContain('data-defer-smart-results="false"');
    expect(resolveBfnAccessContextMock).not.toHaveBeenCalled();
    expect(loadCachedAcceleratorNetworkDirectoryProfilesMock).not.toHaveBeenCalled();
    expect(buildAcceleratorNetworkDirectoryRuleMatchesMock).not.toHaveBeenCalled();
  });

  it("keeps read-only BFN members scoped to their owned portals", async () => {
    resolveAcceleratorDirectoryAccessMock.mockResolvedValue({
      ok: true,
      accessMode: "member",
      tenantRole: "viewer",
    });
    resolveBfnAccessContextMock.mockResolvedValue({
      capabilities: {
        accessiblePortalSlugs: ["northline"],
        primaryPortalSlug: "northline",
      },
    });

    const page = await renderWorkspaceAcceleratorDirectoryPage({
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN UofT",
      } as never,
      productConfig: {
        directoryAccessPolicy: "member_or_portal_holder",
        presetKey: "bfn_networking",
      } as never,
      searchParams: Promise.resolve({}),
      basePath: "/bfn-uoft/directory",
    });

    const html = renderToStaticMarkup(page);

    expect(html).toContain('data-accessible-portals="[&quot;northline&quot;]"');
    expect(html).toContain('data-back-to-portal-href="/t/portal/northline"');
    expect(resolveBfnAccessContextMock).toHaveBeenCalledTimes(1);
  });

  it("keeps portal-holder access scoped to the active shared portal link", async () => {
    resolveAcceleratorDirectoryAccessMock.mockResolvedValue({
      ok: true,
      accessMode: "portal_holder",
      tenantRole: null,
    });

    const page = await renderPublicAcceleratorDirectoryPage({
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN UofT",
      } as never,
      productConfig: {
        directoryAccessPolicy: "member_or_portal_holder",
        presetKey: "bfn_networking",
      } as never,
      searchParams: Promise.resolve({
        portal: "northline",
        token: "share-123",
      }),
      basePath: "/bfn-uoft/directory",
      prefetchedUser: null,
    });

    const html = renderToStaticMarkup(page);

    expect(html).toContain('data-accessible-portals="[&quot;northline&quot;]"');
    expect(html).toContain('data-back-to-portal-href="/t/portal/northline?token=share-123"');
    expect(html).toContain('data-directory-access-mode="public"');
  });

  it("server-renders query matches before the client smart upgrade", async () => {
    const visibleRecords = [
      buildDirectoryRecord({
        founderName: "Alicia Stone",
        portalId: "portal-atlas",
        portalSlug: "atlas-health",
        startupName: "Atlas Health",
      }),
      buildDirectoryRecord({
        founderName: "Bianca Reed",
        portalId: "portal-beacon",
        portalSlug: "beacon-care",
        startupName: "Beacon Care",
      }),
    ];
    const matchingProfile = buildDirectoryProfile({
      founderName: "Alicia Stone",
      id: "portal-atlas",
      slug: "atlas-health",
      startupName: "Atlas Health",
    });
    const nonMatchingProfile = buildDirectoryProfile({
      founderName: "Bianca Reed",
      id: "portal-beacon",
      slug: "beacon-care",
      startupName: "Beacon Care",
    });

    loadAcceleratorNetworkDirectoryContextMock.mockResolvedValue(buildDirectoryContext({
      visibleRecords,
    }));
    loadCachedAcceleratorNetworkDirectoryProfilesMock.mockResolvedValue([
      matchingProfile,
      nonMatchingProfile,
    ]);
    buildAcceleratorNetworkDirectoryRuleMatchesMock.mockReturnValue([
      buildDirectoryMatch(matchingProfile),
    ]);

    const page = await renderWorkspaceAcceleratorDirectoryPage({
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN UofT",
      } as never,
      productConfig: {
        directoryAccessPolicy: "tenant_members_only",
      } as never,
      searchParams: Promise.resolve({
        q: "health",
      }),
      basePath: "/bfn-uoft/directory",
      renderShell: false,
    });

    const html = renderToStaticMarkup(page);

    expect(html).toContain('data-defer-smart-results="true"');
    expect(html).toContain('data-initial-query="health"');
    expect(html).toContain('data-initial-scope="smart"');
    expect(html).toContain("Alicia Stone");
    expect(html).not.toContain("Bianca Reed");
    expect(loadAcceleratorNetworkDirectoryContextMock).toHaveBeenCalledWith(expect.objectContaining({
      fromSlug: null,
      profileHydration: "lazy",
    }));
    expect(loadCachedAcceleratorNetworkDirectoryProfilesMock).toHaveBeenCalledWith({
      tenantSlug: "bfn-uoft",
      fromSlug: null,
      records: visibleRecords,
    });
    expect(buildAcceleratorNetworkDirectoryRuleMatchesMock).toHaveBeenCalledWith(expect.objectContaining({
      profiles: [matchingProfile, nonMatchingProfile],
      query: "health",
      sourceProfile: null,
    }));
  });

  it("server-renders shared from-url matches before the client smart upgrade", async () => {
    const visibleRecords = [
      buildDirectoryRecord({
        founderName: "Alicia Stone",
        portalId: "portal-atlas",
        portalSlug: "atlas-health",
        startupName: "Atlas Health",
      }),
      buildDirectoryRecord({
        founderName: "Cara Mills",
        portalId: "portal-cinder",
        portalSlug: "cinder-ops",
        startupName: "Cinder Ops",
      }),
    ];
    const sourceProfile = buildDirectoryProfile({
      founderName: "Alicia Stone",
      id: "portal-atlas",
      slug: "atlas-health",
      startupName: "Atlas Health",
    });
    const matchingProfile = buildDirectoryProfile({
      founderName: "Cara Mills",
      id: "portal-cinder",
      slug: "cinder-ops",
      startupName: "Cinder Ops",
    });

    loadAcceleratorNetworkDirectoryContextMock.mockResolvedValue(buildDirectoryContext({
      sourceProfile: {
        id: "portal-atlas",
        slug: "atlas-health",
      },
      visibleRecords,
    }));
    loadCachedAcceleratorNetworkDirectoryProfilesMock.mockResolvedValue([
      sourceProfile,
      matchingProfile,
    ]);
    buildAcceleratorNetworkDirectoryRuleMatchesMock.mockReturnValue([
      buildDirectoryMatch(matchingProfile),
    ]);

    const page = await renderWorkspaceAcceleratorDirectoryPage({
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN UofT",
      } as never,
      productConfig: {
        directoryAccessPolicy: "tenant_members_only",
      } as never,
      searchParams: Promise.resolve({
        from: "atlas-health",
      }),
      basePath: "/bfn-uoft/directory",
      renderShell: false,
    });

    const html = renderToStaticMarkup(page);

    expect(html).toContain('data-defer-smart-results="true"');
    expect(html).toContain('data-initial-query=""');
    expect(html).toContain('data-initial-scope="smart"');
    expect(html).toContain("Cara Mills");
    expect(html).not.toContain("Alicia Stone");
    expect(loadAcceleratorNetworkDirectoryContextMock).toHaveBeenCalledWith(expect.objectContaining({
      fromSlug: "atlas-health",
      profileHydration: "lazy",
    }));
    expect(loadCachedAcceleratorNetworkDirectoryProfilesMock).toHaveBeenCalledWith({
      tenantSlug: "bfn-uoft",
      fromSlug: "atlas-health",
      records: visibleRecords,
    });
    expect(buildAcceleratorNetworkDirectoryRuleMatchesMock).toHaveBeenCalledWith(expect.objectContaining({
      profiles: [sourceProfile, matchingProfile],
      query: "",
      sourceProfile: expect.objectContaining({
        id: "portal-atlas",
        slug: "atlas-health",
      }),
    }));
  });
});

function buildDirectoryRendererDbMock() {
  const query = {
    eq: vi.fn(() => query),
    in: vi.fn(() => query),
    limit: vi.fn(() => query),
    maybeSingle: vi.fn(async () => ({ data: null, error: null })),
    order: vi.fn(() => query),
    select: vi.fn(() => query),
  };

  return {
    from: vi.fn(() => query),
  };
}
