import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getDemoAdminClientMock,
  loadAcceleratorNetworkDirectoryContextMock,
  loadServerUserContextMock,
  redirectMock,
  resolveAcceleratorDirectoryAccessMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  loadAcceleratorNetworkDirectoryContextMock: vi.fn(),
  loadServerUserContextMock: vi.fn(),
  redirectMock: vi.fn(),
  resolveAcceleratorDirectoryAccessMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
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
    "Mock public directory",
  ),
  BfnNetworkDirectory: (props: {
    accessiblePortalSlugs?: string[] | null;
    backToPortalHref?: string | null;
    deferInitialSmartResults?: boolean;
    directoryAccessMode?: string;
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
    "Mock public directory",
  ),
}));

vi.mock("@/lib/accelerator/directory-access", () => ({
  resolveAcceleratorDirectoryAccess: resolveAcceleratorDirectoryAccessMock,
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

import { renderPublicAcceleratorDirectoryPage } from "@/lib/accelerator/network-directory/render-public-directory-page";

function buildDirectoryRecord() {
  return {
    tenantId: "tenant-1",
    portalId: "portal-atlas",
    portalSlug: "atlas-health",
    packetId: null,
    portalSource: null,
    founderName: "Alicia Stone",
    founderEmail: null,
    founderRole: "Founder",
    founderLocation: "Toronto",
    founderBio: "Founder profile",
    startupName: "Atlas Health",
    headline: "Care navigation for newcomer families",
    stage: "MVP",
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
    updatedAt: "2026-05-04T12:00:00.000Z",
    publishedAt: "2026-05-04T12:00:00.000Z",
    lastActivityAt: "2026-05-04T12:00:00.000Z",
  };
}

function buildDirectoryContext() {
  const visibleRecords = [buildDirectoryRecord()];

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
          pilot: 0,
          recent: visibleRecords.length,
          smart: visibleRecords.length,
        },
      },
      profiles: [],
      sourceProfile: null,
    },
    visibleRecords,
  };
}

describe("public accelerator directory renderer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    redirectMock.mockImplementation((url: string) => {
      throw new Error(`NEXT_REDIRECT:${url}`);
    });
    getDemoAdminClientMock.mockReturnValue(buildDirectoryRendererDbMock() as never);
    loadServerUserContextMock.mockResolvedValue({
      user: null,
    });
    resolveAcceleratorDirectoryAccessMock.mockResolvedValue({
      ok: true,
      accessMode: "portal_holder",
      tenantRole: null,
    });
    loadAcceleratorNetworkDirectoryContextMock.mockResolvedValue(buildDirectoryContext());
  });

  it("limits portal CTAs to the active portal-holder link", async () => {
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
    });

    const html = renderToStaticMarkup(page);

    expect(html).toContain('data-accessible-portals="[&quot;northline&quot;]"');
    expect(html).toContain('data-back-to-portal-href="/t/portal/northline?token=share-123"');
    expect(html).toContain('data-directory-access-mode="public"');
    expect(html).toContain('data-defer-smart-results="false"');
  });

  it("redirects unauthenticated public requests back through login with the full next path", async () => {
    resolveAcceleratorDirectoryAccessMock.mockResolvedValue({
      ok: false,
      status: 401,
      error: "Sign in",
    });

    await expect(renderPublicAcceleratorDirectoryPage({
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
        from: "atlas-health",
        q: "health",
      }),
      basePath: "/bfn-uoft/directory",
    })).rejects.toThrowError(
      "NEXT_REDIRECT:/auth/login?next=%2Fbfn-uoft%2Fdirectory%3Ffrom%3Datlas-health%26q%3Dhealth",
    );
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
