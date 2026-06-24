import { describe, expect, it } from "vitest";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller";
import { findQuery } from "../helpers/supabase";
import {
  buildAcceleratorPublishedSnapshot,
  buildEngagementRow,
  buildImmigrationWorkspacePublishedSnapshot,
  buildTenantIndexFixture,
  createTenantIndexDb,
} from "./tenant-portfolio-index.fixtures";

describe("tenant portfolio index loader", () => {
  it("loads and deterministically sorts multiple accelerator portfolio records for one tenant", async () => {
    const db = createTenantIndexDb(buildTenantIndexFixture({
      engagements: [
        buildEngagementRow({
          id: "portal-zeta",
          slug: "zeta-health",
          name: "Zeta Health",
          updatedAt: "2026-05-03T10:00:00.000Z",
          portalState: buildAcceleratorPublishedSnapshot({
            startupName: "Zeta Health",
            founderName: "Zara Fields",
          }),
        }),
        buildEngagementRow({
          id: "portal-alpha",
          slug: "alpha-labs",
          name: "Alpha Labs",
          updatedAt: "2026-05-03T10:00:00.000Z",
          portalState: buildAcceleratorPublishedSnapshot({
            startupName: "Alpha Labs",
            founderName: "Amara Cole",
            sparse: true,
          }),
        }),
        buildEngagementRow({
          id: "portal-beta",
          slug: "beta-works",
          name: "Beta Works",
          updatedAt: "2026-05-01T09:00:00.000Z",
          portalState: buildAcceleratorPublishedSnapshot({
            startupName: "Beta Works",
            founderName: "Bri Hall",
          }),
        }),
      ],
    }));

    const index = await loadTenantPortfolioIndex({
      db: db as never,
      tenantSlug: "bfn-uoft",
    });

    expect(index).toBeTruthy();
    expect(index?.tenant).toMatchObject({
      id: "tenant-1",
      slug: "bfn-uoft",
      hostname: "bfn-uoft.coarray.com",
    });
    expect(index?.source).toBe("published_snapshot");
    expect(index?.recordCount).toBe(3);
    expect(index?.records.map((record) => record.startupName)).toEqual([
      "Alpha Labs",
      "Zeta Health",
      "Beta Works",
    ]);
  });

  it("skips invalid snapshots safely without crashing the tenant index build", async () => {
    const db = createTenantIndexDb(buildTenantIndexFixture({
      engagements: [
        buildEngagementRow({
          id: "portal-valid",
          slug: "sora-health",
          name: "Sora Health",
          updatedAt: "2026-05-03T10:00:00.000Z",
          portalState: buildAcceleratorPublishedSnapshot(),
        }),
        buildEngagementRow({
          id: "portal-invalid",
          slug: "broken-profile",
          name: "Broken Profile",
          updatedAt: "2026-05-02T10:00:00.000Z",
          portalState: {
            vertical: "accelerator",
            template: {},
          },
        }),
        buildEngagementRow({
          id: "portal-sparse",
          slug: "alpha-labs",
          name: "Alpha Labs",
          updatedAt: "2026-05-01T10:00:00.000Z",
          portalState: buildAcceleratorPublishedSnapshot({
            startupName: "Alpha Labs",
            sparse: true,
          }),
        }),
      ],
    }));

    const index = await loadTenantPortfolioIndex({
      db: db as never,
      tenantSlug: "bfn-uoft",
    });

    expect(index?.recordCount).toBe(2);
    expect(index?.records.map((record) => record.portalSlug)).toEqual([
      "sora-health",
      "alpha-labs",
    ]);
  });

  it("excludes archived portals from the tenant index load", async () => {
    const db = createTenantIndexDb(buildTenantIndexFixture({
      engagements: [
        buildEngagementRow({
          id: "portal-active",
          slug: "sora-health",
          name: "Sora Health",
          updatedAt: "2026-05-03T10:00:00.000Z",
          portalState: buildAcceleratorPublishedSnapshot(),
        }),
        buildEngagementRow({
          id: "portal-archived",
          slug: "archived-health",
          name: "Archived Health",
          updatedAt: "2026-05-04T10:00:00.000Z",
          phase: "archived",
          portalState: buildAcceleratorPublishedSnapshot({
            startupName: "Archived Health",
          }),
        }),
      ],
    }));

    const index = await loadTenantPortfolioIndex({
      db: db as never,
      tenantSlug: "bfn-uoft",
    });

    expect(index?.recordCount).toBe(1);
    expect(index?.records[0]?.portalSlug).toBe("sora-health");
    expect(findQuery(db.queries, "engagements", "select", (query) => (
      query.filters.some((filter) => filter.op === "neq" && filter.column === "phase" && filter.value === "archived")
    ))).toBeTruthy();
  });

  it("prefers a persisted tenant index projection when one is available", async () => {
    const projectedSnapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Projected Startup",
      founderName: "Projected Founder",
    });
    const projectionIndex = {
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN Incubator UofT",
        hostname: "bfn-uoft.coarray.com",
      },
      generatedAt: "2026-05-04T11:00:00.000Z",
      source: "controller_projection" as const,
      recordCount: 1,
      records: [
        {
          tenantId: "tenant-1",
          portalId: "portal-projected",
          portalSlug: "projected-startup",
          packetId: "portal-projected",
          founderName: "Projected Founder",
          founderEmail: "founder@example.com",
          founderRole: "CEO",
          founderLocation: "Toronto",
          founderBio: "Projected bio",
          startupName: "Projected Startup",
          headline: "Projection first",
          stage: "Seed",
          revenueStatus: "Pre-revenue",
          industries: ["healthtech"],
          cohort: "2026",
          openTo: ["customer discovery"],
          supportAreas: ["go-to-market"],
          supportQuestions: [],
          mentorExpertise: [],
          expertiseOffered: [],
          peerTopics: [],
          strengths: [],
          growthAreas: [],
          goals: [],
          qualitiesSought: [],
          currentTools: [],
          links: [],
          readinessScore: 82,
          readinessLabel: "Strong",
          founderClaimed: true,
          status: "published" as const,
          updatedAt: "2026-05-04T11:00:00.000Z",
          publishedAt: "2026-05-04T11:00:00.000Z",
          lastActivityAt: "2026-05-04T11:00:00.000Z",
          rawDataPack: projectedSnapshot.acceleratorDataPack,
        },
      ],
    };
    const db = createTenantIndexDb(buildTenantIndexFixture({
      projection: {
        tenant_id: "tenant-1",
        tenant_slug: "bfn-uoft",
        tenant_name: "BFN Incubator UofT",
        tenant_hostname: "bfn-uoft.coarray.com",
        source: "controller_projection",
        record_count: 1,
        projection_json: projectionIndex,
        generated_at: "2026-05-04T11:00:00.000Z",
        refreshed_at: "2026-05-04T11:01:00.000Z",
      },
      engagements: [
        buildEngagementRow({
          id: "portal-live",
          slug: "live-startup",
          name: "Live Startup",
          updatedAt: "2026-05-04T12:00:00.000Z",
          portalState: buildAcceleratorPublishedSnapshot({
            startupName: "Live Startup",
          }),
        }),
      ],
    }));

    const index = await loadTenantPortfolioIndex({
      db: db as never,
      tenantSlug: "bfn-uoft",
    });

    expect(index?.source).toBe("controller_projection");
    expect(index?.recordCount).toBe(1);
    expect(index?.records[0]?.startupName).toBe("Projected Startup");
    expect(findQuery(db.queries, "engagements", "select")).toBeFalsy();
  });

  it("can bypass the persisted projection and read published snapshot authority directly", async () => {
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
          records: [
            {
              tenantId: "tenant-1",
              portalId: "portal-projected",
              portalSlug: "projected-startup",
              packetId: "portal-projected",
              founderName: "Projected Founder",
              founderEmail: "founder@example.com",
              founderRole: "CEO",
              founderLocation: "Toronto",
              founderBio: "Projected bio",
              startupName: "Projected Startup",
              headline: "Projection first",
              stage: "Seed",
              revenueStatus: "Pre-revenue",
              industries: ["healthtech"],
              cohort: "2026",
              openTo: ["customer discovery"],
              supportAreas: ["go-to-market"],
              supportQuestions: [],
              mentorExpertise: [],
              expertiseOffered: [],
              peerTopics: [],
              strengths: [],
              growthAreas: [],
              goals: [],
              qualitiesSought: [],
              currentTools: [],
              links: [],
              readinessScore: 82,
              readinessLabel: "Strong",
              founderClaimed: true,
              status: "published" as const,
              updatedAt: "2026-05-04T11:00:00.000Z",
              publishedAt: "2026-05-04T11:00:00.000Z",
              lastActivityAt: "2026-05-04T11:00:00.000Z",
            },
          ],
        },
        generated_at: "2026-05-04T11:00:00.000Z",
        refreshed_at: "2026-05-04T11:01:00.000Z",
      },
      engagements: [
        buildEngagementRow({
          id: "portal-live",
          slug: "live-startup",
          name: "Live Startup",
          updatedAt: "2026-05-04T12:00:00.000Z",
          publishedRuntimeFamily: "accelerator",
          publishedRuntimeJson: buildAcceleratorPublishedSnapshot({
            startupName: "Live Startup",
            founderName: "Liv Carter",
          }),
          portalState: {
            runtimeFamily: "accelerator",
            acceleratorDataPack: {
              founder: {
                name: "Stale Founder",
              },
              startup: {
                name: "Stale Startup",
              },
            },
          },
        }),
      ],
    }));

    const index = await loadTenantPortfolioIndex({
      db: db as never,
      tenantSlug: "bfn-uoft",
      authority: "published_snapshot",
    });

    expect(index?.source).toBe("published_snapshot");
    expect(index?.recordCount).toBe(1);
    expect(index?.records[0]?.startupName).toBe("Live Startup");
    expect(index?.records[0]?.founderName).toBe("Liv Carter");
    expect(findQuery(db.queries, "accelerator_tenant_index_projections", "select")).toBeFalsy();
    expect(findQuery(db.queries, "engagements", "select")).toBeTruthy();
  });

  it("keeps the persisted projection when the published-runtime gap stays inside the threshold", async () => {
    const projectedSnapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Projected Startup",
      founderName: "Projected Founder",
    });
    const projectionIndex = {
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN Incubator UofT",
        hostname: "bfn-uoft.coarray.com",
      },
      generatedAt: "2026-05-04T11:00:00.000Z",
      source: "controller_projection" as const,
      recordCount: 1,
      records: [
        {
          tenantId: "tenant-1",
          portalId: "portal-projected",
          portalSlug: "projected-startup",
          packetId: "portal-projected",
          founderName: "Projected Founder",
          founderEmail: "founder@example.com",
          founderRole: "CEO",
          founderLocation: "Toronto",
          founderBio: "Projected bio",
          startupName: "Projected Startup",
          headline: "Projection first",
          stage: "Seed",
          revenueStatus: "Pre-revenue",
          industries: ["healthtech"],
          cohort: "2026",
          openTo: ["customer discovery"],
          supportAreas: ["go-to-market"],
          supportQuestions: [],
          mentorExpertise: [],
          expertiseOffered: [],
          peerTopics: [],
          strengths: [],
          growthAreas: [],
          goals: [],
          qualitiesSought: [],
          currentTools: [],
          links: [],
          readinessScore: 82,
          readinessLabel: "Strong",
          founderClaimed: true,
          status: "published" as const,
          updatedAt: "2026-05-04T11:00:00.000Z",
          publishedAt: "2026-05-04T11:00:00.000Z",
          lastActivityAt: "2026-05-04T11:00:00.000Z",
          rawDataPack: projectedSnapshot.acceleratorDataPack,
        },
      ],
    };
    const db = createTenantIndexDb(buildTenantIndexFixture({
      projection: {
        tenant_id: "tenant-1",
        tenant_slug: "bfn-uoft",
        tenant_name: "BFN Incubator UofT",
        tenant_hostname: "bfn-uoft.coarray.com",
        source: "controller_projection",
        record_count: 1,
        projection_json: projectionIndex,
        generated_at: "2026-05-04T11:00:00.000Z",
        refreshed_at: "2026-05-04T11:01:00.000Z",
      },
      engagements: [
        buildEngagementRow({
          id: "portal-live",
          slug: "live-startup",
          name: "Live Startup",
          updatedAt: "2026-05-04T11:00:10.000Z",
          portalState: buildAcceleratorPublishedSnapshot({
            startupName: "Live Startup",
            founderName: "Liv Carter",
          }),
          publishedRuntimeUpdatedAt: "2026-05-04T11:00:10.000Z",
        }),
      ],
    }));

    const index = await loadTenantPortfolioIndex({
      db: db as never,
      tenantSlug: "bfn-uoft",
      projectionStalenessThresholdMs: 15_000,
    });

    expect(index?.source).toBe("controller_projection");
    expect(index?.records[0]?.startupName).toBe("Projected Startup");
    expect(index?.stalenessSignal).toEqual(expect.objectContaining({
      kind: "projection_published_runtime_gap",
      thresholdMs: 15_000,
      latestPublishedRuntimeUpdatedAt: "2026-05-04T11:00:10.000Z",
      projectionGeneratedAt: "2026-05-04T11:00:00.000Z",
      gapMs: 10_000,
      exceededThreshold: false,
      fallbackToPublishedRuntime: false,
    }));
    expect(db.queries.filter((query) => query.table === "engagements" && query.action === "select")).toHaveLength(1);
  });

  it("falls back to live published runtime when the projection gap exceeds the threshold", async () => {
    const projectedSnapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Projected Startup",
      founderName: "Projected Founder",
    });
    const projectionIndex = {
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN Incubator UofT",
        hostname: "bfn-uoft.coarray.com",
      },
      generatedAt: "2026-05-04T11:00:00.000Z",
      source: "controller_projection" as const,
      recordCount: 1,
      records: [
        {
          tenantId: "tenant-1",
          portalId: "portal-projected",
          portalSlug: "projected-startup",
          packetId: "portal-projected",
          founderName: "Projected Founder",
          founderEmail: "founder@example.com",
          founderRole: "CEO",
          founderLocation: "Toronto",
          founderBio: "Projected bio",
          startupName: "Projected Startup",
          headline: "Projection first",
          stage: "Seed",
          revenueStatus: "Pre-revenue",
          industries: ["healthtech"],
          cohort: "2026",
          openTo: ["customer discovery"],
          supportAreas: ["go-to-market"],
          supportQuestions: [],
          mentorExpertise: [],
          expertiseOffered: [],
          peerTopics: [],
          strengths: [],
          growthAreas: [],
          goals: [],
          qualitiesSought: [],
          currentTools: [],
          links: [],
          readinessScore: 82,
          readinessLabel: "Strong",
          founderClaimed: true,
          status: "published" as const,
          updatedAt: "2026-05-04T11:00:00.000Z",
          publishedAt: "2026-05-04T11:00:00.000Z",
          lastActivityAt: "2026-05-04T11:00:00.000Z",
          rawDataPack: projectedSnapshot.acceleratorDataPack,
        },
      ],
    };
    const db = createTenantIndexDb(buildTenantIndexFixture({
      projection: {
        tenant_id: "tenant-1",
        tenant_slug: "bfn-uoft",
        tenant_name: "BFN Incubator UofT",
        tenant_hostname: "bfn-uoft.coarray.com",
        source: "controller_projection",
        record_count: 1,
        projection_json: projectionIndex,
        generated_at: "2026-05-04T11:00:00.000Z",
        refreshed_at: "2026-05-04T11:01:00.000Z",
      },
      engagements: [
        buildEngagementRow({
          id: "portal-live",
          slug: "live-startup",
          name: "Live Startup",
          updatedAt: "2026-05-04T11:00:45.000Z",
          publishedRuntimeFamily: "accelerator",
          publishedRuntimeJson: buildAcceleratorPublishedSnapshot({
            startupName: "Live Startup",
            founderName: "Liv Carter",
          }),
          portalState: {
            runtimeFamily: "accelerator",
            acceleratorDataPack: {
              founder: {
                name: "Stale Founder",
              },
              startup: {
                name: "Stale Startup",
              },
            },
          },
          publishedRuntimeUpdatedAt: "2026-05-04T11:00:45.000Z",
        }),
      ],
    }));

    const index = await loadTenantPortfolioIndex({
      db: db as never,
      tenantSlug: "bfn-uoft",
      projectionStalenessThresholdMs: 15_000,
    });

    expect(index?.source).toBe("published_snapshot");
    expect(index?.records[0]?.startupName).toBe("Live Startup");
    expect(index?.records[0]?.founderName).toBe("Liv Carter");
    expect(index?.records[0]?.rawDataPack?.founder.name).toBe("Liv Carter");
    expect(index?.stalenessSignal).toEqual(expect.objectContaining({
      kind: "projection_published_runtime_gap",
      thresholdMs: 15_000,
      latestPublishedRuntimeUpdatedAt: "2026-05-04T11:00:45.000Z",
      projectionGeneratedAt: "2026-05-04T11:00:00.000Z",
      gapMs: 45_000,
      exceededThreshold: true,
      fallbackToPublishedRuntime: true,
    }));
    expect(db.queries.filter((query) => query.table === "engagements" && query.action === "select")).toHaveLength(2);
  });

  it("prefers the lightweight persisted tenant index projection for directory-style loads", async () => {
    const projectedSnapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Projected Startup",
      founderName: "Projected Founder",
    });
    const fullProjectionIndex = {
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN Incubator UofT",
        hostname: "bfn-uoft.coarray.com",
      },
      generatedAt: "2026-05-04T11:00:00.000Z",
      source: "controller_projection" as const,
      recordCount: 1,
      records: [
        {
          tenantId: "tenant-1",
          portalId: "portal-projected",
          portalSlug: "projected-startup",
          packetId: "portal-projected",
          founderName: "Projected Founder",
          founderEmail: "founder@example.com",
          founderRole: "CEO",
          founderLocation: "Toronto",
          founderBio: "Projected bio",
          startupName: "Projected Startup",
          headline: "Projection first",
          stage: "Seed",
          revenueStatus: "Pre-revenue",
          industries: ["healthtech"],
          cohort: "2026",
          openTo: ["customer discovery"],
          supportAreas: ["go-to-market"],
          supportQuestions: [],
          mentorExpertise: [],
          expertiseOffered: [],
          peerTopics: [],
          strengths: [],
          growthAreas: [],
          goals: [],
          qualitiesSought: [],
          currentTools: [],
          links: [],
          readinessScore: 82,
          readinessLabel: "Strong",
          founderClaimed: true,
          status: "published" as const,
          updatedAt: "2026-05-04T11:00:00.000Z",
          publishedAt: "2026-05-04T11:00:00.000Z",
          lastActivityAt: "2026-05-04T11:00:00.000Z",
          rawDataPack: projectedSnapshot.acceleratorDataPack,
        },
      ],
    };
    const lightweightProjectionIndex = {
      ...fullProjectionIndex,
      records: fullProjectionIndex.records.map((record) => ({
        ...record,
        rawDataPack: undefined,
      })),
    };
    const db = createTenantIndexDb(buildTenantIndexFixture({
      projection: {
        tenant_id: "tenant-1",
        tenant_slug: "bfn-uoft",
        tenant_name: "BFN Incubator UofT",
        tenant_hostname: "bfn-uoft.coarray.com",
        source: "controller_projection",
        record_count: 1,
        projection_json: fullProjectionIndex,
        projection_json_light: lightweightProjectionIndex,
        generated_at: "2026-05-04T11:00:00.000Z",
        refreshed_at: "2026-05-04T11:01:00.000Z",
      },
      engagements: [
        buildEngagementRow({
          id: "portal-live",
          slug: "live-startup",
          name: "Live Startup",
          updatedAt: "2026-05-04T12:00:00.000Z",
          portalState: buildAcceleratorPublishedSnapshot({
            startupName: "Live Startup",
            founderName: "Liv Carter",
          }),
        }),
      ],
    }));

    const index = await loadTenantPortfolioIndex({
      db: db as never,
      tenantSlug: "bfn-uoft",
      requireRawDataPack: false,
    });

    expect(index?.source).toBe("controller_projection");
    expect(index?.recordCount).toBe(1);
    expect(index?.records[0]?.startupName).toBe("Projected Startup");
    expect(index?.records[0]?.rawDataPack).toBeUndefined();
    expect(findQuery(db.queries, "engagements", "select")).toBeFalsy();
  });

  it("falls back to published accelerator portals when a legacy projection is missing raw founder data", async () => {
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
          records: [
            {
              tenantId: "tenant-1",
              portalId: "portal-projected",
              portalSlug: "projected-startup",
              packetId: "portal-projected",
              founderName: "Projected Founder",
              founderEmail: "founder@example.com",
              founderRole: "CEO",
              founderLocation: "Toronto",
              founderBio: "Projected bio",
              startupName: "Projected Startup",
              headline: "Projection first",
              stage: "Seed",
              revenueStatus: "Pre-revenue",
              industries: ["healthtech"],
              cohort: "2026",
              openTo: ["customer discovery"],
              supportAreas: ["go-to-market"],
              supportQuestions: [],
              mentorExpertise: [],
              expertiseOffered: [],
              peerTopics: [],
              strengths: [],
              growthAreas: [],
              goals: [],
              qualitiesSought: [],
              currentTools: [],
              links: [],
              readinessScore: 82,
              readinessLabel: "Strong",
              founderClaimed: true,
              status: "published" as const,
              updatedAt: "2026-05-04T11:00:00.000Z",
              publishedAt: "2026-05-04T11:00:00.000Z",
              lastActivityAt: "2026-05-04T11:00:00.000Z",
            },
          ],
        },
        generated_at: "2026-05-04T11:00:00.000Z",
        refreshed_at: "2026-05-04T11:01:00.000Z",
      },
      engagements: [
        buildEngagementRow({
          id: "portal-live",
          slug: "live-startup",
          name: "Live Startup",
          updatedAt: "2026-05-04T12:00:00.000Z",
          portalState: buildAcceleratorPublishedSnapshot({
            startupName: "Live Startup",
            founderName: "Liv Carter",
          }),
        }),
      ],
    }));

    const index = await loadTenantPortfolioIndex({
      db: db as never,
      tenantSlug: "bfn-uoft",
    });

    expect(index?.source).toBe("published_snapshot");
    expect(index?.records[0]?.startupName).toBe("Live Startup");
    expect(index?.records[0]?.rawDataPack?.founder.name).toBe("Liv Carter");
    expect(findQuery(db.queries, "engagements", "select")).toBeTruthy();
  });

  it("falls back to published accelerator portals when the projection table is missing locally", async () => {
    const db = createTenantIndexDb(buildTenantIndexFixture({
      projectionSelectError: {
        message: "Could not find the table 'public.accelerator_tenant_index_projections' in the schema cache",
      },
      engagements: [
        buildEngagementRow({
          id: "portal-live",
          slug: "live-startup",
          name: "Live Startup",
          updatedAt: "2026-05-04T12:00:00.000Z",
          portalState: buildAcceleratorPublishedSnapshot({
            startupName: "Live Startup",
            founderName: "Liv Carter",
          }),
        }),
      ],
    }));

    const index = await loadTenantPortfolioIndex({
      db: db as never,
      tenantSlug: "bfn-uoft",
    });

    expect(index?.source).toBe("published_snapshot");
    expect(index?.recordCount).toBe(1);
    expect(index?.records[0]?.startupName).toBe("Live Startup");
    expect(findQuery(db.queries, "accelerator_tenant_index_projections", "select")).toBeTruthy();
    expect(findQuery(db.queries, "engagements", "select")).toBeTruthy();
  });

  it("includes immigration workspace portals that belong to the current tenant", async () => {
    const immigrationSnapshot = buildImmigrationWorkspacePublishedSnapshot();
    const otherTenantSnapshot = buildImmigrationWorkspacePublishedSnapshot({
      portalName: "Other Tenant Workspace",
      clientName: "Other Client",
    });
    const db = createTenantIndexDb(buildTenantIndexFixture({
      engagements: [
        buildEngagementRow({
          id: "portal-immigration-1",
          slug: "priya-singh-immigration-workspace",
          name: "Priya Singh Immigration Workspace",
          updatedAt: "2026-05-05T12:00:00.000Z",
          portalState: immigrationSnapshot,
          publishedRuntimeFamily: "immigration",
          publishedRuntimeJson: immigrationSnapshot,
        }),
        buildEngagementRow({
          id: "portal-other-tenant",
          slug: "other-tenant-workspace",
          name: "Other Tenant Workspace",
          updatedAt: "2026-05-06T12:00:00.000Z",
          portalState: otherTenantSnapshot,
          publishedRuntimeFamily: "immigration",
          publishedRuntimeJson: otherTenantSnapshot,
          tenantId: "tenant-2",
        }),
      ],
    }));

    const index = await loadTenantPortfolioIndex({
      db: db as never,
      tenantSlug: "bfn-uoft",
    });

    expect(index?.recordCount).toBe(1);
    expect(index?.records[0]?.portalSlug).toBe("priya-singh-immigration-workspace");
    expect(index?.records[0]?.founderName).toBe("Priya Singh");
    expect(index?.records[0]?.stage).toBe("Eligibility assessment");
  });
});
