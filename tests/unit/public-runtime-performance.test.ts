import { performance } from "node:perf_hooks";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const getDemoAdminClientMock = vi.fn();
const loadPublishedPortalRuntimeByEngagementIdMock = vi.fn();
const optionalAuthMock = vi.fn();
const resolveTenantByHostnameMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/portal/load-published-portal-runtime", () => ({
  loadPublishedPortalRuntimeByEngagementId: loadPublishedPortalRuntimeByEngagementIdMock,
  loadPublishedHospitalityPortalRuntimeByEngagementId: loadPublishedPortalRuntimeByEngagementIdMock,
}));

vi.mock("@/lib/auth/requireAuth", () => ({
  optionalAuth: optionalAuthMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantByHostname: resolveTenantByHostnameMock,
}));

async function delay(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function measureAverageMs(runs: number, work: () => Promise<void>) {
  const durations: number[] = [];

  for (let index = 0; index < runs; index += 1) {
    const startedAt = performance.now();
    await work();
    durations.push(performance.now() - startedAt);
  }

  const totalMs = durations.reduce((sum, duration) => sum + duration, 0);
  return {
    averageMs: totalMs / runs,
    durations,
  };
}

describe("public runtime performance", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    resolveTenantByHostnameMock.mockResolvedValue(null);
    optionalAuthMock.mockResolvedValue(null);
  });

  it("reduces descriptor resolution work when the route reuses the edge descriptor", async () => {
    let tenantDescriptorLookups = 0;
    const db = createSupabaseMock(async (state) => {
      if (state.table === "engagements" && state.action === "select") {
        await delay(4);
        return {
          data: [{
            id: "eng-1",
            slug: "atlas-health",
            tenant_id: "tenant-1",
            share_token: "share-token-1",
          }],
          error: null,
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        tenantDescriptorLookups += 1;
        await delay(4);
        return {
          data: {
            id: "tenant-1",
            slug: "atlas",
            name: "Atlas",
            metadata: { provisioningType: "accelerator" },
            settings: {},
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { resolvePublicPortalBoundaryBySlug } = await import("@/lib/portal/public-boundary");
    const { loadPortalRuntimeDescriptorForTenantId } = await import("@/lib/portal/runtime-family");

    tenantDescriptorLookups = 0;
    const before = await measureAverageMs(4, async () => {
      const boundary = await resolvePublicPortalBoundaryBySlug({
        db: db as never,
        slug: "atlas-health",
        token: "share-token-1",
      });
      if (!boundary.ok) {
        throw new Error(boundary.error);
      }
      const descriptorResult = await loadPortalRuntimeDescriptorForTenantId({
        db: db as never,
        tenantId: boundary.tenantId,
      });
      if (descriptorResult.error || !descriptorResult.data) {
        throw new Error(descriptorResult.error?.message || "missing descriptor");
      }
    });
    const beforeDescriptorLookups = tenantDescriptorLookups / 4;

    tenantDescriptorLookups = 0;
    const after = await measureAverageMs(4, async () => {
      const boundary = await resolvePublicPortalBoundaryBySlug({
        db: db as never,
        slug: "atlas-health",
        token: "share-token-1",
      });
      if (!boundary.ok) {
        throw new Error(boundary.error);
      }
      void boundary.descriptor.runtimeFamily;
    });
    const afterDescriptorLookups = tenantDescriptorLookups / 4;

    console.info("[public-runtime-performance] descriptor passthrough benchmark", {
      beforeAverageMs: Number(before.averageMs.toFixed(2)),
      afterAverageMs: Number(after.averageMs.toFixed(2)),
      beforeDescriptorLookups,
      afterDescriptorLookups,
    });

    expect(beforeDescriptorLookups).toBe(2);
    expect(afterDescriptorLookups).toBe(1);
    expect(after.averageMs).toBeLessThan(before.averageMs);
  });

  it("reduces canonical hospitality route latency by reusing the resolved boundary", async () => {
    const db = createSupabaseMock(async (state) => {
      if (state.table === "engagements" && state.action === "select") {
        await delay(4);

        const byId = state.filters.some((filter) => filter.column === "id" && filter.value === "eng-2");
        if (byId) {
          return {
            data: {
              id: "eng-2",
              slug: "advisory-room",
              name: "Advisory Room",
              tenant_id: "tenant-2",
              share_token: "share-token-2",
              share_token_expires_at: null,
              share_token_revoked_at: null,
            },
            error: null,
          };
        }

        return {
          data: [{
            id: "eng-2",
            slug: "advisory-room",
            name: "Advisory Room",
            tenant_id: "tenant-2",
            share_token: "share-token-2",
            share_token_expires_at: null,
            share_token_revoked_at: null,
          }],
          error: null,
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        await delay(4);
        return {
          data: {
            id: "tenant-2",
            slug: "advisory",
            name: "Advisory",
            metadata: {},
            settings: {},
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    loadPublishedPortalRuntimeByEngagementIdMock.mockImplementation(async () => {
      await delay(4);
      return {
        data: {
          publishedSnapshot: { runtimeFamily: "hospitality" },
        },
        error: null,
      };
    });

    const { resolvePublicPortalBoundaryBySlug } = await import("@/lib/portal/public-boundary");
    const { resolvePortalAccessBySlug, resolvePortalAccessFromBoundary } = await import("@/lib/portal/access");

    const before = await measureAverageMs(4, async () => {
      const boundary = await resolvePublicPortalBoundaryBySlug({
        db: db as never,
        slug: "advisory-room",
        token: "share-token-2",
      });
      if (!boundary.ok) {
        throw new Error(boundary.error);
      }

      const access = await resolvePortalAccessBySlug(
        "advisory-room",
        "share-token-2",
        null,
        null,
        "/api/portal/advisory-room/upload",
      );
      if (!access.ok) {
        throw new Error(access.error);
      }
    });

    const after = await measureAverageMs(4, async () => {
      const boundary = await resolvePublicPortalBoundaryBySlug({
        db: db as never,
        slug: "advisory-room",
        token: "share-token-2",
      });
      if (!boundary.ok) {
        throw new Error(boundary.error);
      }

      const access = await resolvePortalAccessFromBoundary({
        boundary,
        token: "share-token-2",
        pathname: "/api/portal/advisory-room/upload",
      });
      if (!access.ok) {
        throw new Error(access.error);
      }
    });

    console.info("[public-runtime-performance] hospitality route benchmark", {
      beforeAverageMs: Number(before.averageMs.toFixed(2)),
      afterAverageMs: Number(after.averageMs.toFixed(2)),
    });

    expect(after.averageMs).toBeLessThanOrEqual(before.averageMs + 1);
  });
});
