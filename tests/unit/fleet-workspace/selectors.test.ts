import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { buildFleetWorkspaceModel, buildBulkAdvancePlan, getFleetRoster } from "@/lib/hospitality/fleet-workspace/selectors";
import { buildFleetSurfacePolicy } from "./fixtures";
import { buildFleetWorkspaceSeed } from "./fixtures";

describe("fleet workspace selectors", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-26T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns engagements bound to the requested audience only", () => {
    const seed = buildFleetWorkspaceSeed();
    const rows = getFleetRoster({
      audience: "owners",
      viewerId: seed.viewerId,
      engagements: seed.engagements,
      records: seed.records,
      assessments: seed.assessments,
      events: seed.events,
    });

    expect(rows.map((row) => row.engagementName)).toEqual(["Owner Alpha", "Owner Beta"]);
  });

  it("groups rows in lifecycle stage order instead of hardcoded sort order", () => {
    const seed = buildFleetWorkspaceSeed();
    const model = buildFleetWorkspaceModel({
      seed,
      filters: {
        activeChips: [],
        search: "",
      },
    });

    expect(model.stageGroups.map((group) => group.label)).toEqual(["Inquiry", "Revenue fit"]);
  });

  it("uses configured lifecycle order and gate proof in the workspace model", () => {
    const seed = buildFleetWorkspaceSeed({
      policy: buildFleetSurfacePolicy({
        stageOrder: ["revenue_fit", "inquiry", "management_agreement", "unit_onboarding", "active_management"],
        stageLabels: {
          revenue_fit: "Revenue review",
        },
        stageGateProofs: {
          revenue_fit: "Revenue workbook and fee posture reviewed.",
        },
      }),
    });

    const model = buildFleetWorkspaceModel({
      seed,
      filters: {
        activeChips: [],
        search: "",
      },
    });

    expect(model.stageGroups.map((group) => group.label)).toEqual(["Revenue review", "Inquiry"]);
    expect(model.stageGroups[0]?.gateProof).toBe("Revenue workbook and fee posture reviewed.");
  });

  it("applies the stuck and gate-missing filters against live roster state", () => {
    const seed = buildFleetWorkspaceSeed();

    const stuckRows = getFleetRoster({
      audience: "owners",
      viewerId: seed.viewerId,
      engagements: seed.engagements,
      records: seed.records,
      assessments: seed.assessments,
      events: seed.events,
      filters: {
        activeChips: ["stuck"],
        search: "",
      },
    });

    const missingGateRows = getFleetRoster({
      audience: "owners",
      viewerId: seed.viewerId,
      engagements: seed.engagements,
      records: seed.records,
      assessments: seed.assessments,
      events: seed.events,
      filters: {
        activeChips: ["gate_missing"],
        search: "",
      },
    });

    expect(stuckRows.map((row) => row.engagementName)).toEqual(["Owner Beta"]);
    expect(missingGateRows.map((row) => row.engagementName)).toEqual(["Owner Beta"]);
  });

  it("derives blocking vs passing gate status from the live stage package", () => {
    const blockedSeed = buildFleetWorkspaceSeed({
      policy: buildFleetSurfacePolicy({
        gateRequirements: {
          inquiry: {
            gates: [
              {
                id: "photos_uploaded",
                required: true,
                condition: {
                  operator: "min_count",
                  value: 1,
                },
              },
            ],
          },
        },
      }),
    });

    const blockedRows = getFleetRoster({
      audience: "owners",
      viewerId: blockedSeed.viewerId,
      policy: blockedSeed.policy,
      engagements: blockedSeed.engagements,
      records: blockedSeed.records,
      assessments: blockedSeed.assessments,
      events: blockedSeed.events,
    });

    expect(blockedRows[0]?.gateStatus).toMatchObject({
      tone: "missing",
      label: "Blocking",
    });
    expect(blockedRows[0]?.gateStatus.detail).toContain("Only 0 photo asset");

    const passingSeed = buildFleetWorkspaceSeed({
      policy: blockedSeed.policy,
    });
    const inquiryEngagement = passingSeed.engagements[0];
    passingSeed.engagements[0] = {
      ...inquiryEngagement,
      portalState: {
        ...(inquiryEngagement?.portalState ?? {}),
        hospitalityLifecycle: {
          ...(((inquiryEngagement?.portalState as Record<string, unknown> | null)?.hospitalityLifecycle as Record<string, unknown> | null) ?? {}),
          portalPackages: [
            {
              id: "pkg-inquiry-1",
              label: "Inquiry library",
              stageLabel: "Inquiry",
              purpose: "Owner intake evidence",
              documents: [
                {
                  id: "file:photo-1",
                  title: "Property photo",
                  sourceKind: "file",
                  formatLabel: "image",
                  statusLabel: "Live",
                  previewUrl: "https://example.com/property-photo.jpg",
                  thumbnailUrl: "https://example.com/property-photo-thumb.jpg",
                },
              ],
            },
          ],
        },
      },
    };

    const passingRows = getFleetRoster({
      audience: "owners",
      viewerId: passingSeed.viewerId,
      policy: passingSeed.policy,
      engagements: passingSeed.engagements,
      records: passingSeed.records,
      assessments: passingSeed.assessments,
      events: passingSeed.events,
    });

    expect(passingRows[0]?.gateStatus).toMatchObject({
      tone: "met",
      label: "Gate met",
    });
  });

  it("keeps blocked rows out of the bulk advance plan", () => {
    const seed = buildFleetWorkspaceSeed();
    const rows = getFleetRoster({
      audience: "owners",
      viewerId: seed.viewerId,
      engagements: seed.engagements,
      records: seed.records,
      assessments: seed.assessments,
      events: seed.events,
    });

    const plan = buildBulkAdvancePlan(rows);

    expect(plan.actionable).toHaveLength(1);
    expect(plan.blockedByMissingGate.map((row) => row.engagementName)).toEqual(["Owner Beta"]);
    expect(plan.requiresConfirmation).toBe(false);
  });

  it("surfaces every required empty state branch", () => {
    const seed = buildFleetWorkspaceSeed();

    expect(buildFleetWorkspaceModel({
      seed,
      filters: { activeChips: [], search: "" },
      loading: true,
    }).emptyState).toBe("loading");

    expect(buildFleetWorkspaceModel({
      seed,
      filters: { activeChips: [], search: "" },
      accessDenied: true,
    }).emptyState).toBe("permission_denied");

    expect(buildFleetWorkspaceModel({
      seed: {
        ...seed,
        lifecycle: {
          ...seed.lifecycle,
          hasPublishedDefinition: false,
        },
      },
      filters: { activeChips: [], search: "" },
    }).emptyState).toBe("lifecycle_missing");

    expect(buildFleetWorkspaceModel({
      seed: {
        ...seed,
        engagements: [],
        records: [],
        assessments: [],
        events: [],
      },
      filters: { activeChips: [], search: "" },
    }).emptyState).toBe("fresh_fleet");

    expect(buildFleetWorkspaceModel({
      seed,
      filters: { activeChips: ["mine", "at_risk"], search: "zzz" },
    }).emptyState).toBe("filtered_empty");
  });
});
