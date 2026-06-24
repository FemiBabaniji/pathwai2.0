import { describe, expect, it, beforeEach, vi } from "vitest";

import { buildHospitalityPortalState } from "@/lib/hospitality/automation-room";
import { buildFleetControllerGate } from "@/lib/hospitality/fleet-workspace/controller-guards";
import { buildLoadedHospitalityTemplate } from "@/lib/hospitality/repositories/template-repository";
import { buildFleetSurfacePolicy } from "./fleet-workspace/fixtures";

const {
  loadFleetOverridesMock,
  buildFleetSurfacePolicyFromOverridesMock,
  buildLiveHospitalityControllerPacketMock,
} = vi.hoisted(() => ({
  loadFleetOverridesMock: vi.fn(),
  buildFleetSurfacePolicyFromOverridesMock: vi.fn(),
  buildLiveHospitalityControllerPacketMock: vi.fn(),
}));

vi.mock("@/lib/hospitality/fleet-storage/reader", () => ({
  loadFleetOverrides: loadFleetOverridesMock,
}));

vi.mock("@/lib/hospitality/fleet-storage/surface-policy", async () => {
  const actual = await vi.importActual<typeof import("@/lib/hospitality/fleet-storage/surface-policy")>(
    "@/lib/hospitality/fleet-storage/surface-policy",
  );

  return {
    ...actual,
    buildFleetSurfacePolicyFromOverrides: buildFleetSurfacePolicyFromOverridesMock,
  };
});

vi.mock("@/lib/hospitality/controller-packet/build-live-controller-packet", async () => {
  const actual = await vi.importActual<typeof import("@/lib/hospitality/controller-packet/build-live-controller-packet")>(
    "@/lib/hospitality/controller-packet/build-live-controller-packet",
  );

  buildLiveHospitalityControllerPacketMock.mockImplementation(actual.buildLiveHospitalityControllerPacket);

  return {
    ...actual,
    buildLiveHospitalityControllerPacket: buildLiveHospitalityControllerPacketMock,
  };
});

function buildDb(rows: Record<string, Record<string, unknown> | null>) {
  return {
    from(table: string) {
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        maybeSingle: async () => ({
          data: rows[table] ?? null,
          error: null,
        }),
      };
    },
  };
}

describe("control-room operator actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    loadFleetOverridesMock.mockResolvedValue([]);
    buildFleetSurfacePolicyFromOverridesMock.mockReturnValue(buildFleetSurfacePolicy({
      gateRequirements: {
        inquiry: {
          gates: [buildFleetControllerGate("photos_uploaded")],
        },
      },
    }));
  });

  it("blocks stage overrides through the live operator action path and reuses the canonical packet snapshot", async () => {
    const template = buildLoadedHospitalityTemplate({
      templateSlug: "owner",
      templateRef: "hospitality-owner-v1",
    });
    if (!template) {
      throw new Error("Expected owner template");
    }

    const { buildLiveHospitalityControllerPacket } = await vi.importActual<
      typeof import("@/lib/hospitality/controller-packet/build-live-controller-packet")
    >("@/lib/hospitality/controller-packet/build-live-controller-packet");
    const { applyOperatorAction, ControllerStageAdvanceBlockedError } = await import("@/lib/control-room/operator-actions");

    const portalState = buildHospitalityPortalState({
      template,
      roomName: "Harborview Loft owner room",
      currentPhase: "discovery",
      ownerName: "Sarah Kim",
      seedData: {
        owner_name: "Ava Grant",
        property_address: "21 King St W, Toronto",
        target_yield: "$8,500/mo",
      },
      publishedBy: {
        id: "user-1",
        email: "sarah@example.com",
        name: "Sarah Kim",
      },
    }) as Record<string, unknown>;

    const controllerPacket = buildLiveHospitalityControllerPacket({
      stageKey: "inquiry",
      stageLabel: "Inquiry",
      renderBucket: "discovery",
      portalState,
      record: {
        qualificationStatus: "in_review",
        readinessStatus: "not_ready",
        blockedReason: "Waiting on photos",
        assignedOperatorId: "user-1",
        signatureState: "not_sent",
        updatedAt: "2026-04-29T02:30:00.000Z",
      },
    });

    portalState.hospitalityLifecycle = {
      ...((portalState.hospitalityLifecycle as Record<string, unknown> | null) ?? {}),
      packet: controllerPacket,
    };

    const db = buildDb({
      lifecycle_records: {
        id: "record-1",
        tenant_id: "tenant-1",
        engagement_id: "eng-1",
        current_stage_key: "inquiry",
        qualification_status: "in_review",
        readiness_status: "not_ready",
        blocked_reason: "Waiting on photos",
        assigned_operator_id: "user-1",
        state_json: {},
        updated_at: "2026-04-29T02:30:00.000Z",
      },
      engagements: {
        id: "eng-1",
        fleet_id: "fleet-owners",
        client_id: "client-1",
        name: "Owner Alpha",
        portal_state: portalState,
        updated_at: "2026-04-29T02:30:00.000Z",
      },
      fleets: {
        slug: "owners",
      },
    }) as never;

    let error: unknown = null;
    try {
      await applyOperatorAction({
        db,
        recordId: "record-1",
        action: "stage_override",
        payload: {
          toStage: "revenue_fit",
        },
        actorId: "user-1",
      });
    } catch (nextError) {
      error = nextError;
    }

    expect(error).toBeInstanceOf(ControllerStageAdvanceBlockedError);
    expect(error).toMatchObject({
      stageKey: "inquiry",
      reasons: [expect.stringContaining("photo")],
    });
    expect(buildLiveHospitalityControllerPacketMock).not.toHaveBeenCalled();
  });
});
