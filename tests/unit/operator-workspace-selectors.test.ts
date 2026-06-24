import { describe, expect, it } from "vitest";
import { derivePortalControlsState } from "@/lib/hospitality/operator-workspace/selectors";

describe("operator workspace selectors", () => {
  it("derives persisted packages plus the unpackaged inbox from live files", () => {
    const state = derivePortalControlsState({
      portalState: {
        hospitalityLifecycle: {
          record: {
            stage: "revenue_fit",
            qualificationStatus: "in_review",
            blockedReason: "Need proposal review",
            nextAction: {
              label: "Review proposal",
            },
          },
        },
      },
      billingValue: 84000,
      billingCurrency: "USD",
      caseFile: {
        record: {
          id: "record-1",
          engagementId: "eng-1",
          tenantId: "tenant-1",
          lifecycleDefinitionVersionId: "definition-version-1",
          recordType: "owner_property",
          subjectId: "subject-1",
          ownerContactId: "contact-1",
          sourceIntakePacketId: "packet-1",
          stage: "revenue_fit",
          stageLabel: "Proposal",
          qualificationStatus: "in_review",
          readinessStatus: "ready_with_inputs",
          priorityScore: 80,
          blockedReason: "Need proposal review",
          blockers: [],
          nextAction: {
            type: "review",
            label: "Review proposal",
            description: "Check draft package",
            eventTrigger: null,
          },
          assignedOperatorId: null,
          documents: [],
          bookingState: null,
          signatureState: null,
          createdAt: "2026-04-26T00:00:00.000Z",
          updatedAt: "2026-04-26T00:00:00.000Z",
          stateJson: {
            documentGroups: [
              {
                id: "group-1",
                label: "Proposal",
                stageLabel: "Proposal",
                documentIds: ["file:file-1"],
              },
            ],
          },
          shortId: "HB-1001",
        },
        engagement: {
          id: "eng-1",
          tenantId: "tenant-1",
          slug: "portal-slug",
          name: "Smoke Test Owner",
          ownerName: "HB team",
          ownerEmail: null,
          updatedAt: "2026-04-26T00:00:00.000Z",
        },
        qualifications: {
          program: null,
          domains: [],
          gateState: "ready",
          pendingProposalCount: 1,
        },
        timeline: [],
        notes: [],
        snapshot: {},
        viewerRole: "operator",
        asOf: null,
        replay: {
          active: false,
          snapshotVersionId: null,
          snapshotTimestamp: null,
        },
        counts: {
          pendingProposals: 1,
          stuckBlockers: 0,
          notes: 2,
        },
      },
      stageLabel: "Proposal",
      roomChoices: [{ key: "deliverables", label: "Deliverables", visibility: "client_edit" }],
      roomDocuments: [
        {
          id: "file-1",
          roomKey: "deliverables",
          roomLabel: "Deliverables",
          title: "Proposal.pdf",
          caption: null,
          createdAt: "2026-04-26T00:00:00.000Z",
          storagePath: "files/proposal.pdf",
          mimeType: "application/pdf",
          fileName: "Proposal.pdf",
          fileSize: 1024,
          fileUrl: "https://example.com/proposal.pdf",
        },
        {
          id: "file-2",
          roomKey: "deliverables",
          roomLabel: "Deliverables",
          title: "Scope.docx",
          caption: null,
          createdAt: "2026-04-26T00:01:00.000Z",
          storagePath: "files/scope.docx",
          mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          fileName: "Scope.docx",
          fileSize: 2048,
          fileUrl: "https://example.com/scope.docx",
        },
      ],
      documentRuns: [],
      uploadRoomKey: "",
      selectedDocumentGroupId: "",
      documentSearch: "",
    });

    expect(state.persistedDocumentGroups).toHaveLength(1);
    expect(state.documentGroupsWithInbox.map((group) => group.label)).toEqual(["Unpackaged", "Proposal"]);
    expect(state.packagedDocumentCount).toBe(1);
    expect(state.unpackagedDocumentCount).toBe(1);
    expect(state.selectedDocumentGroup?.label).toBe("Unpackaged");
    expect(state.selectedDocumentGroupItems).toHaveLength(1);
    expect(state.selectedDocumentGroupItems[0]?.id).toBe("file:file-2");
  });
});
