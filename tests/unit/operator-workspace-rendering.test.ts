import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { OperatorWorkspace } from "@/components/dashboard/hospitality/OperatorWorkspace";

describe("operator workspace rendering", () => {
  it("renders live case-file state instead of the placeholder branch", () => {
    const html = renderToStaticMarkup(
      createElement(OperatorWorkspace, {
        engagementId: "eng-1",
        stageLabel: "Proposal",
        portalState: {
          hospitalityLifecycle: {
            record: {
              stage: "revenue_fit",
              qualificationStatus: "in_review",
              blockedReason: "Need proposal review",
              nextAction: {
                label: "Review proposal",
                description: "Check package before sending",
              },
            },
          },
        },
        billingValue: 81000,
        billingCurrency: "USD",
        controlsHref: "/dashboard/portal-preview/eng-1?mode=controls",
        initialBundle: {
          references: [],
          documentRuns: [
            {
              id: "run-1",
              status: "queued",
              output_kind: "proposal",
              provider_kind: "native",
              created_at: "2026-04-26T00:00:00.000Z",
            },
          ],
          documentGroups: [
            {
              id: "group-1",
              label: "Proposal package",
              stageLabel: "Proposal",
              documentIds: ["file:file-1"],
            },
          ],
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
          ],
          roomChoices: [
            {
              key: "deliverables",
              label: "Deliverables",
              visibility: "client_edit",
            },
          ],
          whatsappListener: null,
          workspaceWhatsappChannel: null,
          whatsappMessages: [],
        },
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
              description: "Check package before sending",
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
                  label: "Proposal package",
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
            pendingProposalCount: 2,
          },
          timeline: [
            {
              id: "timeline-1",
              eventId: "event-1",
              category: "system",
              tone: "stage",
              title: "Moved to proposal",
              detail: "Lifecycle projection advanced the record",
              badge: null,
              actorLabel: null,
              occurredAt: "2026-04-26T00:00:00.000Z",
              scope: "system",
              stageFrom: "inquiry",
              stageTo: "revenue_fit",
              operatorOnly: false,
              payload: {},
            },
          ],
          notes: [
            {
              id: "note-1",
              eventId: "note-event-1",
              category: "operator",
              tone: "neutral",
              title: "Internal note",
              detail: "Call owner after package review",
              badge: null,
              actorLabel: null,
              occurredAt: "2026-04-26T00:00:00.000Z",
              scope: "operator",
              stageFrom: null,
              stageTo: null,
              operatorOnly: true,
              payload: {},
            },
          ],
          snapshot: {},
          viewerRole: "operator",
          asOf: null,
          replay: {
            active: false,
            snapshotVersionId: null,
            snapshotTimestamp: null,
          },
          counts: {
            pendingProposals: 2,
            stuckBlockers: 1,
            notes: 1,
          },
        },
      }),
    );

    expect(html).toContain("Live operator workspace");
    expect(html).toContain("Smoke Test Owner");
    expect(html).toContain("Review proposal");
    expect(html).toContain("Controls");
    expect(html).toContain("No persisted proposal-analysis packet yet");
    expect(html).toContain("Current operator posture");
    expect(html).toContain("Same live record as the client workspace");
    expect(html).not.toContain("Dedicated operator workspace lands next");
  });
});
