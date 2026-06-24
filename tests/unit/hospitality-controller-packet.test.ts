import { describe, expect, it } from "vitest";
import { buildLiveHospitalityControllerPacket } from "@/lib/hospitality/controller-packet/build-live-controller-packet";

describe("buildLiveHospitalityControllerPacket", () => {
  it("builds a canonical hospitality packet from live portal and lifecycle evidence", () => {
    const packet = buildLiveHospitalityControllerPacket({
      stageKey: "inquiry",
      stageLabel: "Inquiry",
      renderBucket: "discovery",
      portalState: {
        hospitalityTemplate: {
          slug: "owner",
          seedData: {
            owner_name: "Fife Owner",
            property_address: "1290 Ocean Ave",
            property_summary: "Two-bedroom condo under review",
            unit_size_label: "2BR",
          },
        },
        hospitalityLifecycle: {
          portalPackages: [
            {
              id: "package-inquiry",
              label: "Inquiry library",
              stageLabel: "Inquiry",
              purpose: "Owner-facing files",
              documents: [
                {
                  id: "file:doc-1",
                  title: "Owner information form.pdf",
                  formatLabel: "PDF",
                  sourceKind: "file",
                  statusLabel: "Attached",
                  sourceLabel: "Deliverables",
                },
                {
                  id: "file:doc-2",
                  title: "Property front.jpg",
                  formatLabel: "JPG",
                  sourceKind: "file",
                  statusLabel: "Attached",
                  sourceLabel: "Deliverables",
                },
              ],
            },
          ],
          recordState: {
            paymentWorkflow: {
              status: "requested",
              amountLabel: "CAD 1,500",
              currency: "CAD",
            },
          },
        },
        hospitalityDataPack: {
          corporate: {
            proposal: {
              agreementEnvelopeId: "env-123",
              agreementProvider: "dropbox-sign",
            },
          },
        },
      },
      record: {
        qualificationStatus: "in_review",
        readinessStatus: "not_ready",
        blockedReason: "Property photos missing",
        assignedOperatorId: "operator-1",
        bookingState: "held",
        signatureState: "sent",
        updatedAt: "2026-04-29T01:00:00.000Z",
      },
      engagementUpdatedAt: "2026-04-29T00:30:00.000Z",
    });

    expect(packet.schema).toBe("hospitality_controller_packet_v1");
    expect(packet.runtime).toBe("hospitality");
    expect(packet.stage.currentKey).toBe("inquiry");
    expect(packet.profile.ownerName).toBe("Fife Owner");
    expect(packet.profile.propertyDetailCount).toBe(3);
    expect(packet.assignment.assignedOperatorId).toBe("operator-1");
    expect(packet.documents.currentStage.documentCount).toBe(2);
    expect(packet.documents.currentStage.photoCount).toBe(1);
    expect(packet.signature.state).toBe("sent");
    expect(packet.signature.agreementId).toBe("env-123");
    expect(packet.payment.status).toBe("requested");
    expect(packet.lifecycle.blockedReason).toBe("Property photos missing");
  });

  it("falls back to live room files when no stage package has been created yet", () => {
    const packet = buildLiveHospitalityControllerPacket({
      stageKey: "inquiry",
      stageLabel: "Inquiry",
      portalState: {
        hospitalityTemplate: {
          slug: "owner",
          seedData: {
            client_name: "Ocean Owner",
          },
        },
        hospitalityLifecycle: {},
      },
      rooms: [
        {
          id: "room-1",
          key: "deliverables",
          visibility: "client_view",
          blocks: [
            {
              id: "block-1",
              blockType: "file",
              caption: "Owner intake form.pdf",
              metadata: {
                fileName: "owner-intake-form.pdf",
                mimeType: "application/pdf",
              },
            },
            {
              id: "block-2",
              blockType: "file",
              caption: "Front elevation.png",
              metadata: {
                fileName: "front-elevation.png",
                mimeType: "image/png",
              },
            },
          ],
        },
      ],
      record: {
        qualificationStatus: "in_review",
        readinessStatus: "ready_with_inputs",
        blockedReason: null,
        assignedOperatorId: null,
        signatureState: null,
        updatedAt: "2026-04-29T02:00:00.000Z",
      },
    });

    expect(packet.documents.currentStage.documentCount).toBe(2);
    expect(packet.documents.currentStage.photoCount).toBe(1);
    expect(packet.documents.currentStage.source).toBe("engagement room file blocks");
  });
});
