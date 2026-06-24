import { describe, expect, it } from "vitest";

import { buildHospitalityPortalState } from "@/lib/hospitality/automation-room";
import { evaluateHospitalityStageController } from "@/lib/hospitality/controller/evaluate-stage-controller";
import { buildLiveHospitalityControllerPacket } from "@/lib/hospitality/controller-packet/build-live-controller-packet";
import { buildFleetControllerGate } from "@/lib/hospitality/fleet-workspace/controller-guards";
import { buildLoadedHospitalityTemplate } from "@/lib/hospitality/repositories/template-repository";

describe("hospitality controller decision", () => {
  it("blocks when required photo evidence is missing and passes when it exists", () => {
    const template = buildLoadedHospitalityTemplate({
      templateSlug: "owner",
      templateRef: "hospitality-owner-v1",
    });
    if (!template) {
      throw new Error("Expected owner template");
    }

    const baseState = buildHospitalityPortalState({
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
    });

    const blockingDecision = evaluateHospitalityStageController({
      packet: buildLiveHospitalityControllerPacket({
        stageKey: "inquiry",
        stageLabel: "Inquiry",
        renderBucket: "discovery",
        portalState: baseState as Record<string, unknown>,
        record: {
          qualificationStatus: "in_review",
          readinessStatus: "not_ready",
          blockedReason: "Waiting on photos",
          assignedOperatorId: "user-1",
          signatureState: "not_sent",
          updatedAt: "2026-04-29T01:00:00.000Z",
        },
      }),
      stageKey: "inquiry",
      stageLabel: "Inquiry",
      stageKind: "intake",
      gates: [buildFleetControllerGate("photos_uploaded")],
    });

    expect(blockingDecision.ready).toBe(false);
    expect(blockingDecision.blockingCount).toBe(1);
    expect(blockingDecision.guards[0]?.status).toBe("blocking");

    const readyState = {
      ...baseState,
      hospitalityLifecycle: {
        ...(baseState.hospitalityLifecycle ?? {}),
        portalPackages: [
          {
            id: "pkg-inquiry",
            label: "Inquiry library",
            stageLabel: "Inquiry",
            purpose: "Inquiry package",
            documents: [
              {
                id: "file:photo-1",
                title: "living-room-photo.jpg",
                sourceKind: "file" as const,
                formatLabel: "JPG",
                statusLabel: "Attached",
                summary: "Property photo",
                updatedLabel: "Apr 29, 2026",
                sourceLabel: "Deliverables",
                previewUrl: "https://example.com/photo.jpg",
                thumbnailUrl: "https://example.com/photo-thumb.jpg",
              },
            ],
          },
        ],
      },
    };

    const readyDecision = evaluateHospitalityStageController({
      packet: buildLiveHospitalityControllerPacket({
        stageKey: "inquiry",
        stageLabel: "Inquiry",
        renderBucket: "discovery",
        portalState: readyState as Record<string, unknown>,
        record: {
          qualificationStatus: "in_review",
          readinessStatus: "not_ready",
          blockedReason: null,
          assignedOperatorId: "user-1",
          signatureState: "not_sent",
          updatedAt: "2026-04-29T01:00:00.000Z",
        },
      }),
      stageKey: "inquiry",
      stageLabel: "Inquiry",
      stageKind: "intake",
      gates: [buildFleetControllerGate("photos_uploaded")],
    });

    expect(readyDecision.ready).toBe(true);
    expect(readyDecision.blockingCount).toBe(0);
    expect(readyDecision.guards[0]?.status).toBe("passing");
  });

  it("keeps optional gates from blocking readiness", () => {
    const template = buildLoadedHospitalityTemplate({
      templateSlug: "owner",
      templateRef: "hospitality-owner-v1",
    });
    if (!template) {
      throw new Error("Expected owner template");
    }

    const state = buildHospitalityPortalState({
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
    });

    const decision = evaluateHospitalityStageController({
      packet: buildLiveHospitalityControllerPacket({
        stageKey: "inquiry",
        stageLabel: "Inquiry",
        renderBucket: "discovery",
        portalState: state as Record<string, unknown>,
        record: {
          qualificationStatus: "in_review",
          readinessStatus: "not_ready",
          blockedReason: null,
          assignedOperatorId: "user-1",
          signatureState: "not_sent",
          updatedAt: "2026-04-29T01:00:00.000Z",
        },
      }),
      stageKey: "inquiry",
      stageLabel: "Inquiry",
      stageKind: "intake",
      gates: [buildFleetControllerGate("photos_uploaded", { required: false })],
    });

    expect(decision.ready).toBe(true);
    expect(decision.blockingCount).toBe(0);
    expect(decision.optionalCount).toBe(1);
    expect(decision.guards[0]?.status).toBe("optional");
  });
});
