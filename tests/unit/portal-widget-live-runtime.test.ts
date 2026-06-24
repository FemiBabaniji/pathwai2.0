import { describe, expect, it } from "vitest";

import { buildHospitalityPortalState } from "@/lib/hospitality/automation-room";
import { evaluateHospitalityStageController } from "@/lib/hospitality/controller/evaluate-stage-controller";
import { buildLiveHospitalityControllerPacket } from "@/lib/hospitality/controller-packet/build-live-controller-packet";
import { readStageControllerGatesFromPolicy } from "@/lib/hospitality/fleet-workspace/controller-gate-config";
import { buildFleetControllerGate } from "@/lib/hospitality/fleet-workspace/controller-guards";
import { buildLivePortalWidgetRuntimeSnapshot } from "@/lib/hospitality/portal-widget-runtime";
import { buildLoadedHospitalityTemplate } from "@/lib/hospitality/repositories/template-repository";
import { buildFleetSurfacePolicy } from "./fleet-workspace/fixtures";

describe("live portal widget runtime", () => {
  it("re-evaluates the documents widget from live stage package evidence", () => {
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
        client_name: "Ava Grant",
        owner_email: "ava@example.com",
        property_address: "21 King St W, Toronto",
        unit_size: "2 bed / 2 bath",
        furnishings: "Fully furnished",
        target_yield: "$8,500/mo",
      },
      publishedBy: {
        id: "user-1",
        email: "sarah@example.com",
        name: "Sarah Kim",
      },
    });
    const policy = buildFleetSurfacePolicy({
      gateRequirements: {
        inquiry: {
          gates: [
            buildFleetControllerGate("documents_uploaded"),
            buildFleetControllerGate("photos_uploaded"),
          ],
        },
      },
    });
    const stageGates = readStageControllerGatesFromPolicy({
      policy,
      stageKey: "inquiry",
      stageKind: "intake",
    }).controllerGates;
    const blockingPacket = buildLiveHospitalityControllerPacket({
      stageKey: "inquiry",
      stageLabel: "Inquiry",
      renderBucket: "discovery",
      portalState: baseState as Record<string, unknown>,
      record: {
        qualificationStatus: "in_review",
        readinessStatus: "not_ready",
        blockedReason: "Waiting on package",
        assignedOperatorId: "user-1",
        signatureState: "not_sent",
        updatedAt: "2026-04-29T01:00:00.000Z",
      },
    });
    const blockingDecision = evaluateHospitalityStageController({
      packet: blockingPacket,
      stageKey: "inquiry",
      stageLabel: "Inquiry",
      stageKind: "intake",
      gates: stageGates,
    });

    const blockingRuntime = buildLivePortalWidgetRuntimeSnapshot({
      controllerDecision: blockingDecision,
      listenerConfig: template.draft.listenerConfig,
    });

    expect(blockingRuntime.widgetsById["owner-documents"].runtimeStatus).toBe("attention");
    expect(blockingRuntime.widgetsById["owner-documents"].blockingGuardCount).toBe(2);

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
                id: "file:doc-1",
                title: "Owner brief.pdf",
                sourceKind: "file" as const,
                formatLabel: "PDF",
                statusLabel: "Attached",
                summary: "Owner brief",
                updatedLabel: "Apr 29, 2026",
                sourceLabel: "Deliverables",
                previewUrl: null,
                thumbnailUrl: null,
              },
              {
                id: "file:doc-2",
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
    const readyPacket = buildLiveHospitalityControllerPacket({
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
    });
    const readyDecision = evaluateHospitalityStageController({
      packet: readyPacket,
      stageKey: "inquiry",
      stageLabel: "Inquiry",
      stageKind: "intake",
      gates: stageGates,
    });

    const readyRuntime = buildLivePortalWidgetRuntimeSnapshot({
      controllerDecision: readyDecision,
      listenerConfig: template.draft.listenerConfig,
    });

    expect(readyRuntime.widgetsById["owner-documents"].runtimeStatus).toBe("ready");
    expect(readyRuntime.widgetsById["owner-documents"].blockingGuardCount).toBe(0);
  });
});
