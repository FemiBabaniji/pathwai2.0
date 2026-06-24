import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildEngagementRow,
  buildImmigrationWorkspacePublishedSnapshot,
  buildTenantIndexFixture,
  createTenantIndexDb,
} from "./tenant-portfolio-index.fixtures";

const { loadImmigrationWorkspacePublicSnapshotMock } = vi.hoisted(() => ({
  loadImmigrationWorkspacePublicSnapshotMock: vi.fn(),
}));

vi.mock("@/lib/immigration/workspace/service", () => ({
  loadImmigrationWorkspacePublicSnapshot: loadImmigrationWorkspacePublicSnapshotMock,
}));

describe("tenant portfolio index lightweight directory fallback", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("skips slow runtime backfill when the directory loader requests the lightweight published fallback", async () => {
    const db = createTenantIndexDb(buildTenantIndexFixture({
      projection: null,
      engagements: [
        buildEngagementRow({
          id: "portal-immigration-1",
          slug: "priya-singh-immigration-workspace",
          name: "Priya Singh Immigration Workspace",
          updatedAt: "2026-05-05T12:00:00.000Z",
          portalState: {},
          publishedRuntimeFamily: "immigration",
          publishedRuntimeJson: { invalid: true },
        }),
      ],
    }));

    const { loadTenantPortfolioIndex } = await import("@/lib/accelerator/tenant-controller");
    const index = await loadTenantPortfolioIndex({
      db: db as never,
      tenantSlug: "bfn-uoft",
      requireRawDataPack: false,
      skipSlowRuntimeBackfill: true,
    });

    expect(loadImmigrationWorkspacePublicSnapshotMock).not.toHaveBeenCalled();
    expect(index?.recordCount).toBe(0);
  });

  it("preserves the legacy backfill behavior when lightweight fallback is not requested", async () => {
    loadImmigrationWorkspacePublicSnapshotMock.mockResolvedValue(
      buildImmigrationWorkspacePublishedSnapshot(),
    );

    const db = createTenantIndexDb(buildTenantIndexFixture({
      projection: null,
      engagements: [
        buildEngagementRow({
          id: "portal-immigration-1",
          slug: "priya-singh-immigration-workspace",
          name: "Priya Singh Immigration Workspace",
          updatedAt: "2026-05-05T12:00:00.000Z",
          portalState: {},
          publishedRuntimeFamily: "immigration",
          publishedRuntimeJson: { invalid: true },
        }),
      ],
    }));

    const { loadTenantPortfolioIndex } = await import("@/lib/accelerator/tenant-controller");
    const index = await loadTenantPortfolioIndex({
      db: db as never,
      tenantSlug: "bfn-uoft",
      requireRawDataPack: false,
    });

    expect(loadImmigrationWorkspacePublicSnapshotMock).toHaveBeenCalledWith({
      db: db,
      portalId: "portal-immigration-1",
    });
    expect(index?.recordCount).toBe(1);
    expect(index?.records[0]?.portalSlug).toBe("priya-singh-immigration-workspace");
  });
});
