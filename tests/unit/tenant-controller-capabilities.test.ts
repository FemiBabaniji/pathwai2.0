import { describe, expect, it } from "vitest";
import { buildDefaultAcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import {
  buildTenantCohortInsights,
  buildTenantControllerRecommendations,
  collectLowSignalTenantPortfolioIndexRecords,
} from "@/lib/accelerator/tenant-controller";
import { buildMultiFounderTenantIndexFixture } from "./tenant-controller-capabilities.fixtures";

describe("tenant controller capabilities", () => {
  it("builds deterministic cohort insights for need clusters, expertise clusters, and low-signal records", () => {
    const index = buildMultiFounderTenantIndexFixture();

    const insights = buildTenantCohortInsights({
      index,
    });

    expect(insights.map((insight) => insight.title)).toEqual([
      "Common need cluster: Fundraising",
      "Low-signal founder profiles need enrichment",
      "Expertise cluster: Product Strategy",
    ]);
    expect(insights[0]).toMatchObject({
      capability: "cohort_gap_analysis",
      priority: "high",
      relatedPortalIds: [
        "portal-atlas",
        "portal-beacon",
        "portal-sparrow",
      ],
    });
    expect(insights[2]).toMatchObject({
      capability: "cohort_gap_analysis",
      relatedPortalIds: [
        "portal-atlas",
        "portal-beacon",
        "portal-north",
        "portal-orbit",
      ],
    });
  });

  it("surfaces low-signal records explicitly so recommendations can stay explainable", () => {
    const index = buildMultiFounderTenantIndexFixture();

    const sparseRecords = collectLowSignalTenantPortfolioIndexRecords(index);

    expect(sparseRecords.map((record) => record.portalId)).toEqual([
      "portal-sparrow",
    ]);
  });

  it("builds explainable controller recommendations without direct portal mutation", () => {
    const index = buildMultiFounderTenantIndexFixture();

    const recommendations = buildTenantControllerRecommendations({
      index,
    });

    expect(recommendations.map((recommendation) => recommendation.action)).toEqual([
      "Plan a cohort resource for Fundraising",
      "Propose a founder intro between Atlas Health and Beacon Care",
      "Ask Sparrow Labs to complete networking profile signals",
    ]);
    expect(recommendations.every((recommendation) => recommendation.writePolicy === "propose_only")).toBe(true);
    expect(recommendations[1]).toMatchObject({
      capability: "founder_matching",
      relatedPortalIds: ["portal-atlas", "portal-beacon"],
    });
    expect(recommendations[2]).toMatchObject({
      capability: "operator_alerts",
      relatedPortalIds: ["portal-sparrow"],
      targetWidgetId: "open_to",
    });
  });

  it("stops generating sparse-profile founder nudges when that program setting is off", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const defaults = buildDefaultAcceleratorAdminSettings(index.tenant.name);
    const recommendations = buildTenantControllerRecommendations({
      index,
      settings: {
        ...defaults,
        completionThreshold: 50,
        promptSparseProfiles: false,
        profileRequirements: {
          founderIdentity: "optional",
          founderSnapshot: "optional",
          ventureSummary: "optional",
          documents: "optional",
          links: "optional",
          tractionMetrics: "optional",
        },
      },
    });

    expect(recommendations.some((recommendation) => recommendation.capability === "operator_alerts")).toBe(false);
  });
});
