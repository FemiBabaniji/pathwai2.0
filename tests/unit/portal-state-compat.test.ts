import { describe, expect, it } from "vitest";
import {
  normalizePersistedPortalState,
  readHospitalityPublishedRoom,
} from "@/lib/portal-state";
import type { Engagement } from "@/lib/dashboard/portal-models";

const engagement: Engagement = {
  id: "eng-1",
  title: "ACME Engagement",
  client: "ACME",
  service: "Client Delivery",
  advisor: "Lead consultant",
  intakeSummary: "",
  narrative: "",
  status: "Draft",
  updated: "Updated recently",
  portalStage: "discovery",
  paymentState: "not_requested",
  renderPills: [],
  latestChanges: [],
  reviewState: "Queue clear",
  publishState: "Portal state available",
  evidenceItems: [],
};

describe("portal state contract", () => {
  it("keeps the core hospitality parser on the current draft/stageConfigs contract", () => {
    const legacyPortalState = {
      currentStage: "discovery",
      paymentState: "not_requested",
      widgets: [{
        id: "eng-1-welcome",
        type: "welcome",
        title: "Welcome",
        mode: "manual",
        width: "full",
        visibleInStages: ["discovery"],
        draftPayload: { body: "Old copy" },
        publishedPayload: { body: "Old copy" },
        visible: true,
      }],
    };

    const normalized = normalizePersistedPortalState(legacyPortalState, engagement);
    expect(normalized.draft.stageConfigs.discovery.sections.flatMap((section) => section.widgets)).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "welcome",
          draftPayload: { body: "Old copy" },
        }),
      ]),
    );
    expect(normalized.draft.currentStage).toBe("discovery");
    expect(readHospitalityPublishedRoom({
      publishedAt: "2026-04-01T12:00:00.000Z",
      revenueRoom: { currentStage: "legacy-only" },
    })).toBeNull();
  });
});
