import { describe, expect, it } from "vitest";
import { buildHospitalityControllerEvent } from "@/lib/hospitality/controller-events/build-controller-event";
import { applyHospitalityLifecycleEventToPacket } from "@/lib/hospitality/controller-listeners/apply-event-to-packet";
import { applyHospitalityControllerEventToListenerState } from "@/lib/hospitality/controller-listeners/normalizers";
import { buildLiveHospitalityControllerPacket } from "@/lib/hospitality/controller-packet/build-live-controller-packet";

describe("hospitality controller listeners", () => {
  it("normalizes client uploads into listener-backed packet evidence", () => {
    const packet = buildLiveHospitalityControllerPacket({
      stageKey: "inquiry",
      stageLabel: "Inquiry",
      portalState: {
        hospitalityTemplate: {
          slug: "owner",
          seedData: {
            owner_name: "Fife Owner",
          },
        },
        hospitalityLifecycle: {},
      },
      record: {
        qualificationStatus: "in_review",
        readinessStatus: "not_ready",
        blockedReason: null,
        assignedOperatorId: null,
        signatureState: null,
        updatedAt: "2026-04-29T02:30:00.000Z",
      },
    });

    const nextPacket = applyHospitalityLifecycleEventToPacket({
      packet,
      event: buildHospitalityControllerEvent({
        engagementId: "eng-1",
        eventCode: "client_file_uploaded",
        eventScope: "customer",
        createdAt: "2026-04-29T02:31:00.000Z",
        payload: {
          inputKind: "file_upload",
          roomKey: "documents",
          blockId: "block-1",
          fileName: "property-photo.jpg",
          actionType: "image",
        },
      }),
    });

    expect(nextPacket.listeners.totalObservedEvents).toBe(1);
    expect(nextPacket.listeners.uploadEvents).toBe(1);
    expect(nextPacket.listeners.lastEventCode).toBe("client_file_uploaded");
    expect(nextPacket.listeners.latestEvent?.controllerEventType).toBe("CLIENT_INTERACTION");
    expect(nextPacket.listeners.latestUpload?.summary).toBe("Client uploaded property-photo.jpg.");
    expect(nextPacket.listeners.latestUpload?.roomKey).toBe("documents");
  });

  it("preserves previous listener state and accumulates signature progress", () => {
    const listeners = applyHospitalityControllerEventToListenerState({
      event: buildHospitalityControllerEvent({
        engagementId: "eng-1",
        eventCode: "agreement_sent",
        eventScope: "operator",
        actorType: "user",
        createdAt: "2026-04-29T03:00:00.000Z",
        payload: {
          inputKind: "signature",
          status: "sent",
        },
      }),
    });

    const next = applyHospitalityControllerEventToListenerState({
      previous: listeners,
      event: buildHospitalityControllerEvent({
        engagementId: "eng-1",
        eventCode: "agreement_signed",
        eventScope: "customer",
        createdAt: "2026-04-29T03:05:00.000Z",
        payload: {
          inputKind: "signature",
          status: "signed",
          agreementId: "env-123",
        },
      }),
    });

    expect(next.totalObservedEvents).toBe(2);
    expect(next.signatureEvents).toBe(2);
    expect(next.lastEventCode).toBe("agreement_signed");
    expect(next.latestSignature?.status).toBe("signed");
    expect(next.latestSignature?.summary).toBe("Agreement is fully signed.");
    expect(next.lastActivityAt).toBe("2026-04-29T03:05:00.000Z");
  });

  it("tracks operator package updates separately from customer events", () => {
    const next = applyHospitalityControllerEventToListenerState({
      event: buildHospitalityControllerEvent({
        engagementId: "eng-1",
        eventCode: "operator_document_groups_updated",
        eventScope: "operator",
        actorType: "user",
        createdAt: "2026-04-29T03:10:00.000Z",
        payload: {
          groupCount: 2,
        },
      }),
    });

    expect(next.operatorPackageEvents).toBe(1);
    expect(next.latestOperatorPackageUpdate?.summary).toBe("Operator updated 2 document packages.");
    expect(next.latestOperatorPackageUpdate?.controllerEventType).toBe("FIELD_EDITED");
    expect(next.contextEvents).toBe(0);
    expect(next.uploadEvents).toBe(0);
  });
});
