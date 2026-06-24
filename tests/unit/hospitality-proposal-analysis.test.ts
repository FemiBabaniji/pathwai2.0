import { describe, expect, it } from "vitest";
import { buildHeuristicProposalAnalysisPacket } from "@/lib/hospitality/live-workflow/proposal-analysis";

function buildPortalState() {
  return {
    hospitalityTemplate: {
      seedData: {
        owner_name: "Ava Grant",
        property_address: "21 King St W, Toronto",
        unit_size: "2 bed / 2 bath",
        furnishings: "Fully furnished",
        target_yield: "$8,500/mo",
        primary_market: "Toronto",
        current_listing_link: "https://example.com/listing",
      },
      intakeContext: {
        enrichments: {
          n8n: [
            {
              id: "enrichment-1",
              workflowKey: "market_scan",
              sourceLabel: "Market scan",
              status: "completed",
              summary: "Comparable downtown units are performing strongly.",
              completedAt: "2026-04-28T00:00:00.000Z",
              output: {
                estimatedAnnualRevenue: "$90,000 - $99,000",
                avgNightlyRate: 440,
                occupancyAnnual: 62,
                property_fit: "Strong fit for short-term rental",
              },
            },
          ],
        },
      },
      blockTree: {
        shell: {
          regions: {
            contextBandLeft: [
              {
                kind: "owner_property_snapshot",
                imageItems: [{ id: "image-1" }, { id: "image-2" }, { id: "image-3" }, { id: "image-4" }],
                maxImages: 10,
              },
            ],
          },
        },
      },
    },
    hospitalityDataPack: {
      evidence: [{ id: "evidence-1" }],
    },
    hospitalityLifecycle: {
      record: {
        qualificationStatus: "in_review",
        readinessStatus: "unknown",
      },
      recordState: {},
    },
  } as Record<string, unknown>;
}

describe("hospitality proposal analysis", () => {
  it("allows proposal analysis to run from intake when fleet config does not require qualification", () => {
    const packet = buildHeuristicProposalAnalysisPacket({
      engagementName: "Smoke Test Owner",
      portalState: buildPortalState(),
      settings: {
        enabled: true,
        mode: "heuristic_only",
        requiresQualifiedStatus: false,
        minConfidencePercent: 60,
        instructions: "",
      },
      refreshedAt: "2026-04-28T00:00:00.000Z",
    });

    expect(packet.status).toBe("ready");
    expect(packet.proposalReadiness.ready).toBe(true);
    expect(packet.proposalReadiness.blockers).not.toContain("Qualification is not approved yet");
    expect(packet.fitAssessment.find((item) => item.id === "qualification-posture")?.status).toBe("strong");
    expect(packet.marketIntelligence.mode).toBe("connector_backed");
    expect(packet.marketIntelligence.connectorsConfigured).toBe(1);
    expect(packet.marketIntelligence.connectorsReady).toBe(1);
    expect(packet.marketIntelligence.signals.some((signal) => signal.connectorBacked)).toBe(true);
  });

  it("blocks proposal readiness when the fleet requires a qualified record first", () => {
    const packet = buildHeuristicProposalAnalysisPacket({
      engagementName: "Smoke Test Owner",
      portalState: buildPortalState(),
      settings: {
        enabled: true,
        mode: "heuristic_only",
        requiresQualifiedStatus: true,
        minConfidencePercent: 60,
        instructions: "",
      },
      refreshedAt: "2026-04-28T00:00:00.000Z",
    });

    expect(packet.status).toBe("blocked");
    expect(packet.proposalReadiness.ready).toBe(false);
    expect(packet.proposalReadiness.blockers).toContain("Qualification is not approved yet");
    expect(packet.missingEvidence.find((item) => item.id === "qualification-clearance")?.status).toBe("review_needed");
  });

  it("records heuristic-only market intelligence when connector coverage is missing", () => {
    const portalState = buildPortalState();
    (
      (
        (portalState.hospitalityTemplate as { intakeContext: { enrichments: { n8n: unknown[] } } }).intakeContext
      ).enrichments
    ).n8n = [];

    const packet = buildHeuristicProposalAnalysisPacket({
      engagementName: "Smoke Test Owner",
      portalState,
      settings: {
        enabled: true,
        mode: "heuristic_only",
        requiresQualifiedStatus: false,
        minConfidencePercent: 60,
        instructions: "",
      },
      refreshedAt: "2026-04-28T00:00:00.000Z",
    });

    expect(packet.marketIntelligence.mode).toBe("heuristic_only");
    expect(packet.marketIntelligence.connectorsConfigured).toBe(0);
    expect(packet.marketIntelligence.connectorsReady).toBe(0);
    expect(packet.marketIntelligence.summary).toContain("No connector-backed market enrichments are configured yet");
  });
});
