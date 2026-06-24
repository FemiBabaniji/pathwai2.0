import { describe, expect, it } from "vitest";
import { buildHospitalityControllerEvent } from "@/lib/hospitality/controller-events/build-controller-event";

describe("hospitality controller events", () => {
  it("classifies client uploads as client interactions with client-visible impact", () => {
    const event = buildHospitalityControllerEvent({
      engagementId: "eng-1",
      eventCode: "client_file_uploaded",
      eventScope: "customer",
      payload: {
        inputKind: "file_upload",
        fileName: "property-photo.jpg",
      },
      createdAt: "2026-04-29T04:00:00.000Z",
    });

    expect(event.type).toBe("CLIENT_INTERACTION");
    expect(event.actor.type).toBe("client");
    expect(event.visibilityImpact).toBe("client_visible");
    expect(event.requiresApproval).toBe(false);
    expect(event.summary).toBe("Client uploaded property-photo.jpg.");
  });

  it("classifies operator package updates as field edits with internal visibility", () => {
    const event = buildHospitalityControllerEvent({
      engagementId: "eng-1",
      eventCode: "operator_document_groups_updated",
      eventScope: "operator",
      actorType: "user",
      payload: {
        groupCount: 3,
      },
      createdAt: "2026-04-29T04:05:00.000Z",
    });

    expect(event.type).toBe("FIELD_EDITED");
    expect(event.actor.type).toBe("operator");
    expect(event.visibilityImpact).toBe("internal_only");
    expect(event.summary).toBe("Operator updated 3 document packages.");
  });

  it("classifies proposal analysis refresh as approval-requiring AI enrichment input", () => {
    const event = buildHospitalityControllerEvent({
      engagementId: "eng-1",
      eventCode: "operator_proposal_analysis_refreshed",
      eventScope: "operator",
      actorType: "user",
      payload: {
        analysisMode: "ai_enriched",
      },
      createdAt: "2026-04-29T04:08:00.000Z",
    });

    expect(event.type).toBe("AI_ENRICHMENT_PROPOSED");
    expect(event.requiresApproval).toBe(true);
    expect(event.visibilityImpact).toBe("internal_only");
  });

  it("summarizes controller-driven stage advancement as a system event", () => {
    const event = buildHospitalityControllerEvent({
      engagementId: "eng-1",
      eventCode: "controller_stage_advanced",
      eventScope: "system",
      actorType: "system",
      payload: {
        nextStageKey: "management_agreement",
        nextStageLabel: "Management agreement",
      },
      createdAt: "2026-04-29T04:10:00.000Z",
    });

    expect(event.type).toBe("FIELD_EDITED");
    expect(event.actor.type).toBe("system");
    expect(event.visibilityImpact).toBe("none");
    expect(event.summary).toBe("Controller advanced the engagement to Management agreement.");
  });
});
