import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { PortalControlsPanel } from "@/components/dashboard/portal-controls/PortalControlsPanel";

describe("portal controls panel", () => {
  it("renders the live documents and operator upload surface for lifecycle case files", () => {
    const props = {
      engagementId: "eng-1",
      stageLabel: "Action needed",
      selectedTab: "outputs",
      portalState: {
        revenueRoom: {
          currentStage: "discovery",
          stageConfigs: {
            discovery: {
              widgets: [
                {
                  kind: "action_registry",
                  actionItems: [
                    {
                      id: "action-1",
                      mode: "upload_file",
                      type: "files",
                      title: "Upload documents",
                      cta: "Upload documents",
                      targetRoomKey: "documents",
                      requestDescription: "Upload the requested compliance documents",
                    },
                  ],
                },
              ],
            },
          },
        },
        hospitalityLifecycle: {
          record: {
            stage: "action_needed",
            documents: [
              {
                kind: "agreement",
                label: "Master services agreement",
                status: "generated",
                updatedAt: "2026-04-25T10:00:00.000Z",
              },
            ],
          },
        },
      },
      caseFile: {
        record: {
          id: "record-1",
          engagementId: "eng-1",
          tenantId: "tenant-1",
          lifecycleDefinitionVersionId: "definition-version-1",
          stage: "action_needed",
          stageLabel: "Action needed",
          qualificationStatus: "in_review",
          readinessStatus: "not_ready",
          priorityScore: 75,
          blockedReason: "Upload compliance documents",
          blockers: [],
          nextAction: {
            type: "upload",
            label: "Upload compliance documents",
            description: "Need compliance package",
            eventTrigger: null,
          },
          assignedOperatorId: null,
          documents: [],
          bookingState: null,
          signatureState: null,
          createdAt: "2026-04-25T10:00:00.000Z",
          updatedAt: "2026-04-25T10:00:00.000Z",
          stateJson: {},
          shortId: "HB-123456",
        },
        engagement: {
          id: "eng-1",
          tenantId: "tenant-1",
          slug: "portal-slug",
          name: "Maria Reyes",
          ownerName: "Sarah K",
          ownerEmail: null,
          updatedAt: "2026-04-25T10:00:00.000Z",
        },
        qualifications: {
          program: null,
          domains: [],
          gateState: "blocked:legal_viability",
          pendingProposalCount: 0,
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
          pendingProposals: 0,
          stuckBlockers: 0,
          notes: 0,
        },
      },
    } as unknown as Parameters<typeof PortalControlsPanel>[0];

    const html = renderToStaticMarkup(createElement(PortalControlsPanel, props));

    expect(html).toContain("Portal packages");
    expect(html).toContain("Add group");
    expect(html).toContain("Add document");
    expect(html).toContain("No packages yet");
    expect(html).toContain("Current stage: Action needed");
    expect(html).not.toContain("Published portal documents");
    expect(html).not.toContain("Portal checklist");
    expect(html).not.toContain("Operator documents");
  });
});
