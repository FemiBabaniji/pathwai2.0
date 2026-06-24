import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getWorkspaceBillingSnapshot,
  getWorkspaceUsage,
  isWorkspaceUsageExemptSource,
} from "@/lib/billing/workspace-limits";
import { createSupabaseMock } from "../helpers/supabase";

const {
  getWorkspaceAdminClientMock,
  loadBillingSnapshotByTenantIdMock,
  loadBillingSnapshotForWorkspaceOwnerMock,
} = vi.hoisted(() => ({
  getWorkspaceAdminClientMock: vi.fn(),
  loadBillingSnapshotByTenantIdMock: vi.fn(),
  loadBillingSnapshotForWorkspaceOwnerMock: vi.fn(),
}));

vi.mock("@/lib/workspace-membership", () => ({
  getWorkspaceAdminClient: getWorkspaceAdminClientMock,
}));

vi.mock("@/lib/billing/subscriptions", () => ({
  loadBillingSnapshotByTenantId: loadBillingSnapshotByTenantIdMock,
  loadBillingSnapshotForWorkspaceOwner: loadBillingSnapshotForWorkspaceOwnerMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  asAdminDb: (value: unknown) => value,
}));

describe("workspace billing limits", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getWorkspaceAdminClientMock.mockResolvedValue(null);
    loadBillingSnapshotByTenantIdMock.mockResolvedValue({
      status: "active",
      planCode: "starter",
      accessSuspendedAt: null,
    });
    loadBillingSnapshotForWorkspaceOwnerMock.mockResolvedValue({
      status: "inactive",
      planCode: "starter",
      accessSuspendedAt: null,
    });
  });

  it("uses the known tenant id when resolving billing snapshot for limit checks", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "workspace_settings" && state.action === "select") {
        return {
          data: { source_setup_engagement_id: null },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const result = await getWorkspaceBillingSnapshot(db as never, "owner-1", "tenant-1");

    expect(loadBillingSnapshotByTenantIdMock).toHaveBeenCalledWith(db, "tenant-1");
    expect(loadBillingSnapshotForWorkspaceOwnerMock).not.toHaveBeenCalled();
    expect(result.effectivePlan).toBe("starter");
    expect(result.billingStatus).toBe("active");
  });

  it("classifies hospitality owner lead sources as exempt from workspace active-engagement limits", () => {
    expect(isWorkspaceUsageExemptSource("workspace_onboarding")).toBe(true);
    expect(isWorkspaceUsageExemptSource("coarray_owner_intake")).toBe(true);
    expect(isWorkspaceUsageExemptSource("hospitality_owner_seed")).toBe(true);
    expect(isWorkspaceUsageExemptSource("tally:owner-form:submission-1")).toBe(true);
    expect(isWorkspaceUsageExemptSource("manual_workspace")).toBe(false);
    expect(isWorkspaceUsageExemptSource(null)).toBe(false);
  });

  it("ignores exempt hospitality leads when computing workspace usage", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            { id: "lead-1", phase: "intake", source: "coarray_owner_intake" },
            { id: "lead-2", phase: "proposal", source: "hospitality_owner_seed" },
            { id: "eng-1", phase: "proposal", source: "manual_workspace" },
            { id: "eng-2", phase: "archived", source: null },
          ],
          error: null,
        };
      }

      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: null,
          error: null,
          count: 1,
        };
      }

      if (state.table === "workspace_members" && state.action === "select") {
        return {
          data: null,
          error: null,
          count: 2,
        };
      }

      return { data: null, error: null };
    });

    const usage = await getWorkspaceUsage(db as never, "owner-1");

    expect(usage).toEqual({
      activeEngagements: 1,
      connectedSources: 1,
      teammates: 2,
    });
  });
});
