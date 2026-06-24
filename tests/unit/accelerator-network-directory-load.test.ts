import { describe, expect, it } from "vitest";
import { resolveAcceleratorFounderImageUrl } from "@/lib/accelerator/founder-image";
import { buildTenantPortfolioIndexRecord } from "@/lib/accelerator/tenant-controller";
import {
  loadAcceleratorNetworkDirectoryData,
  mapTenantPortfolioIndexRecordToNetworkDirectoryProfile,
} from "@/lib/accelerator/network-directory/load";
import type {
  AcceleratorNetworkDirectoryLink,
  AcceleratorNetworkDirectoryProfile,
} from "@/lib/accelerator/network-directory/types";
import type { AcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import {
  buildAcceleratorPublishedSnapshot,
  buildEngagementRow,
  buildTenantIndexFixture,
  createTenantIndexDb,
} from "./tenant-portfolio-index.fixtures";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function dedupeStrings(values: string[]) {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = value.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function dedupeLinks(links: AcceleratorNetworkDirectoryLink[]) {
  const seen = new Set<string>();
  return links.filter((link) => {
    const key = `${link.kind}:${link.href.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function buildLegacyDirectoryProfile(args: {
  portalId: string;
  portalSlug: string;
  portalName: string;
  updatedAt: string | null;
  snapshot: AcceleratorPublishedSnapshot;
}) : AcceleratorNetworkDirectoryProfile {
  const dataPack = args.snapshot.acceleratorDataPack;
  const links = dedupeLinks([
    ...(dataPack.founder.link
      ? [{
          label: "Founder profile",
          href: dataPack.founder.link,
          kind: "founder" as const,
        }]
      : []),
    ...(dataPack.startup.website
      ? [{
          label: "Company website",
          href: dataPack.startup.website,
          kind: "website" as const,
        }]
      : []),
    ...(dataPack.startup.demoUrl
      ? [{
          label: "Product demo",
          href: dataPack.startup.demoUrl,
          kind: "demo" as const,
        }]
      : []),
  ]);

  return {
    id: args.portalId,
    slug: args.portalSlug,
    founderName: dataPack.founder.name ?? readString(args.portalName) ?? "Founder",
    founderRole: dataPack.founder.role ?? null,
    founderLocation: dataPack.founder.location ?? dataPack.startup.location ?? null,
    founderBio: dataPack.founder.bio ?? null,
    imageUrl: resolveAcceleratorFounderImageUrl(dataPack),
    startupName: dataPack.startup.name || readString(args.portalName) || "Startup",
    headline: dataPack.startup.oneLiner ?? dataPack.pitch.summary ?? dataPack.startup.overview ?? null,
    stage: dataPack.startup.stage ?? null,
    industries: dedupeStrings(dataPack.startup.industries),
    cohort: dataPack.program.cohort ?? dataPack.fleet.cohort ?? null,
    openTo: dedupeStrings(dataPack.networking.openTo),
    supportAreas: dedupeStrings(dataPack.networking.supportAreas),
    mentorExpertise: dedupeStrings(dataPack.networking.mentorExpertise),
    expertiseOffered: dedupeStrings(dataPack.networking.expertiseOffered),
    peerTopics: dedupeStrings(dataPack.networking.peerTopics),
    strengths: dedupeStrings(dataPack.networking.strengths),
    growthAreas: dedupeStrings(dataPack.networking.growthAreas),
    goals: dedupeStrings(dataPack.program.goals),
    qualitiesSought: dedupeStrings(dataPack.networking.qualitiesSought),
    currentTools: dedupeStrings(dataPack.networking.currentTools),
    links,
    updatedAt: args.updatedAt,
    publishedAt: args.snapshot.publishedAt,
  };
}

function buildTenantMemberDiscoveryProfile(args: {
  portalId: string;
  portalSlug: string;
  portalName: string;
  updatedAt: string | null;
  snapshot: AcceleratorPublishedSnapshot;
}) : AcceleratorNetworkDirectoryProfile {
  return {
    ...buildLegacyDirectoryProfile(args),
    growthAreas: [],
    currentTools: [],
  };
}

// When records flow through loadPortalStateForViewer (no viewer attached),
// gated networking fields and the demo link are redacted before reaching the
// discovery projection. The /network-directory load path applies that redaction
// while the direct mapTenantPortfolioIndexRecord helper does not.
function buildTenantMemberDiscoveryProfileWithGatedRedaction(args: {
  portalId: string;
  portalSlug: string;
  portalName: string;
  updatedAt: string | null;
  snapshot: AcceleratorPublishedSnapshot;
}) : AcceleratorNetworkDirectoryProfile {
  const baseline = buildTenantMemberDiscoveryProfile(args);
  return {
    ...baseline,
    expertiseOffered: [],
    peerTopics: [],
    links: baseline.links.filter((link) => link.kind !== "demo"),
  };
}

describe("accelerator network directory load", () => {
  it("maps tenant index records to the same representative profile shape as the legacy snapshot path", () => {
    const snapshot = buildAcceleratorPublishedSnapshot({
      addScheduleLink: true,
    });
    snapshot.acceleratorDataPack.founder.imageUrl = "https://cdn.example.com/naomi-clarke.png";

    const record = buildTenantPortfolioIndexRecord({
      tenantId: "tenant-1",
      portalId: "portal-1",
      portalSlug: "sora-health",
      portalName: "Sora Health",
      updatedAt: "2026-05-03T10:00:00.000Z",
      snapshot,
      includeRawDataPack: true,
    });

    const profile = mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record);
    const legacy = buildTenantMemberDiscoveryProfile({
      portalId: "portal-1",
      portalSlug: "sora-health",
      portalName: "Sora Health",
      updatedAt: "2026-05-03T10:00:00.000Z",
      snapshot,
    });

    expect(profile).toEqual(legacy);
    expect(profile.links.map((link) => link.kind)).toEqual(["founder", "website", "demo"]);
  });

  it("loads directory data from the tenant portfolio index and preserves source-profile behavior", async () => {
    const richSnapshot = buildAcceleratorPublishedSnapshot();
    richSnapshot.acceleratorDataPack.founder.imageUrl = "https://cdn.example.com/sora-founder.png";
    const sparseSnapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Alpha Labs",
      founderName: "Amara Cole",
      sparse: true,
    });
    const db = createTenantIndexDb(buildTenantIndexFixture({
      engagements: [
        buildEngagementRow({
          id: "portal-rich",
          slug: "sora-health",
          name: "Sora Health",
          updatedAt: "2026-05-03T10:00:00.000Z",
          portalState: richSnapshot,
        }),
        buildEngagementRow({
          id: "portal-sparse",
          slug: "alpha-labs",
          name: "Alpha Labs",
          updatedAt: "2026-05-02T10:00:00.000Z",
          portalState: sparseSnapshot,
        }),
        buildEngagementRow({
          id: "portal-invalid",
          slug: "broken-profile",
          name: "Broken Profile",
          updatedAt: "2026-05-01T10:00:00.000Z",
          portalState: { vertical: "accelerator" },
        }),
      ],
    })) as never;

    const data = await loadAcceleratorNetworkDirectoryData({
      db,
      tenantSlug: "bfn-uoft",
      fromSlug: "alpha-labs",
    });

    expect(data).toBeTruthy();
    expect(data?.sourceProfile?.slug).toBe("alpha-labs");
    expect(data?.profiles).toEqual([
      buildTenantMemberDiscoveryProfileWithGatedRedaction({
        portalId: "portal-rich",
        portalSlug: "sora-health",
        portalName: "Sora Health",
        updatedAt: "2026-05-03T10:00:00.000Z",
        snapshot: richSnapshot,
      }),
      buildTenantMemberDiscoveryProfileWithGatedRedaction({
        portalId: "portal-sparse",
        portalSlug: "alpha-labs",
        portalName: "Alpha Labs",
        updatedAt: "2026-05-02T10:00:00.000Z",
        snapshot: sparseSnapshot,
      }),
    ]);
  });

  it("preserves founder image URLs when the directory is sourced from a persisted tenant index projection", async () => {
    const projectedSnapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Projected Startup",
      founderName: "Projected Founder",
    });
    projectedSnapshot.acceleratorDataPack.founder.imageUrl = "https://cdn.example.com/projected-founder.png";
    const projectedRecord = buildTenantPortfolioIndexRecord({
      tenantId: "tenant-1",
      portalId: "portal-projected",
      portalSlug: "projected-startup",
      packetId: "portal-projected",
      portalName: "Projected Startup",
      updatedAt: "2026-05-04T11:00:00.000Z",
      snapshot: projectedSnapshot,
      founderClaimed: true,
      includeRawDataPack: true,
    });
    const db = createTenantIndexDb(buildTenantIndexFixture({
      projection: {
        tenant_id: "tenant-1",
        tenant_slug: "bfn-uoft",
        tenant_name: "BFN Incubator UofT",
        tenant_hostname: "bfn-uoft.coarray.com",
        source: "controller_projection",
        record_count: 1,
        projection_json: {
          tenant: {
            id: "tenant-1",
            slug: "bfn-uoft",
            name: "BFN Incubator UofT",
            hostname: "bfn-uoft.coarray.com",
          },
          generatedAt: "2026-05-04T11:00:00.000Z",
          source: "controller_projection",
          recordCount: 1,
          records: [projectedRecord],
        },
        generated_at: "2026-05-04T11:00:00.000Z",
        refreshed_at: "2026-05-04T11:01:00.000Z",
      },
      engagements: [],
    })) as never;

    const data = await loadAcceleratorNetworkDirectoryData({
      db,
      tenantSlug: "bfn-uoft",
    });

    expect(data?.profiles).toHaveLength(1);
    expect(data?.profiles[0]?.imageUrl).toBe("https://cdn.example.com/projected-founder.png");
  });

  it("dedupes duplicate founder identities while still resolving source context to the canonical visible profile", async () => {
    const canonicalSnapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Northline Carbon Labs",
      founderName: "Amina Yusuf",
    });
    const duplicateSnapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Northline Carbon Labs",
      founderName: "Amina Yusuf",
    });
    const db = createTenantIndexDb(buildTenantIndexFixture({
      engagements: [
        buildEngagementRow({
          id: "portal-canonical",
          slug: "northline-carbon-labs-3",
          name: "Northline Carbon Labs",
          updatedAt: "2026-05-05T10:00:00.000Z",
          portalState: canonicalSnapshot,
        }),
        buildEngagementRow({
          id: "portal-duplicate",
          slug: "northline-carbon-labs",
          name: "Northline Carbon Labs",
          updatedAt: "2026-05-03T10:00:00.000Z",
          portalState: duplicateSnapshot,
        }),
      ],
    })) as never;

    const data = await loadAcceleratorNetworkDirectoryData({
      db,
      tenantSlug: "bfn-uoft",
      fromSlug: "northline-carbon-labs",
    });

    expect(data?.profiles).toHaveLength(1);
    expect(data?.profiles[0]?.slug).toBe("northline-carbon-labs-3");
    expect(data?.sourceProfile?.slug).toBe("northline-carbon-labs-3");
  });

  it("hides directory profiles when directory visibility is disabled in tenant settings", async () => {
    const snapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Hidden Startup",
      founderName: "Hidden Founder",
    });
    const fixture = buildTenantIndexFixture({
      engagements: [
        buildEngagementRow({
          id: "portal-hidden",
          slug: "hidden-startup",
          name: "Hidden Startup",
          updatedAt: "2026-05-04T09:00:00.000Z",
          portalState: snapshot,
        }),
      ],
    });

    (fixture.tenant as typeof fixture.tenant & { settings?: unknown }).settings = {
      acceleratorAdmin: {
        directoryVisibility: false,
      },
    };

    const db = createTenantIndexDb(fixture) as never;
    const data = await loadAcceleratorNetworkDirectoryData({
      db,
      tenantSlug: "bfn-uoft",
      fromSlug: "hidden-startup",
    });

    expect(data?.profiles).toEqual([]);
    expect(data?.sourceProfile).toBeNull();
  });
});
