import { describe, expect, it } from "vitest";
import { buildHospitalityContextLoaders } from "@/lib/hospitality/context-loaders";
import { getHospitalityTemplate } from "@/lib/hospitality/templates";

describe("hospitality context loaders", () => {
  it("maps meeting, signature, and account listeners into explicit loader contracts", () => {
    const template = getHospitalityTemplate("corporate");
    if (!template) {
      throw new Error("Corporate template not found");
    }

    const loaders = buildHospitalityContextLoaders({
      stages: template.stages,
      intakeFields: template.intakeFields,
      documents: template.documents,
      enrichmentSources: template.enrichmentSources,
      portfolioPreview: template.portfolioPreview,
      listenerConfig: template.listenerConfig,
      automationConfig: template.automationConfig,
    });

    expect(loaders).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: "corporate-intake-form",
        sourceKind: "intake_form",
        runtime: "intake_seed",
        sourceTable: "seed_data",
        status: "active",
      }),
      expect.objectContaining({
        id: "corporate-scoping-transcript",
        sourceKind: "meeting_transcript",
        runtime: "canonical_observation",
        sourceTable: "raw_observations",
        status: "active",
      }),
      expect.objectContaining({
        id: "corporate-signature-status",
        sourceKind: "signature_status",
        runtime: "status_loader",
        sourceTable: "engagement_events",
        backendOwned: true,
        status: "configured",
      }),
      expect.objectContaining({
        id: "corporate-account-activity",
        sourceKind: "account_activity",
        runtime: "activity_loader",
        sourceTable: "engagement_events",
        status: "configured",
      }),
    ]));
  });
});
