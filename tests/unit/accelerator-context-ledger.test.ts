import { describe, expect, it } from "vitest";
import { buildBfnSamplePortalDataPack, buildBfnSamplePortalTemplate } from "@/lib/accelerator/demo/bfn-sample-portal";
import { buildAcceleratorDataPack } from "@/lib/accelerator/packet/build-packet";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio";
import {
  buildAcceleratorPortfolioLedgerContext,
  buildAcceleratorPortfolioPacketContext,
} from "@/lib/accelerator/assistant/portfolio-assistant";

const PORTFOLIO_STATE = {
  provenance: {},
  latestActivity: [],
  contextSubmissions: [
    {
      id: "submission-2",
      portalId: "portal-1",
      actorId: "founder-1",
      actorType: "founder",
      kind: "context",
      widgetId: "venture_summary",
      text: "Keep this in AI reasoning only. Warm intros should focus on hospital buyers and pilot-friendly operators.",
      fileRef: null,
      metadata: {
        visibilityScope: "ai_only",
      },
      createdAt: "2026-05-08T09:30:00.000Z",
    },
    {
      id: "submission-1",
      portalId: "portal-1",
      actorId: "founder-1",
      actorType: "founder",
      kind: "update",
      widgetId: "open_to",
      text: "We signed two pilot clinics and want warm intros to operators who have scaled clinic partnerships.",
      fileRef: null,
      metadata: {
        visibilityScope: "publishable_to_portal",
      },
      createdAt: "2026-05-07T15:00:00.000Z",
    },
    {
      id: "submission-0",
      portalId: "portal-1",
      actorId: "operator-1",
      actorType: "operator",
      kind: "context",
      widgetId: "venture_summary",
      text: "Operator-only note that should not appear in the founder ledger.",
      fileRef: null,
      metadata: {
        visibilityScope: "private_to_pathwai",
      },
      createdAt: "2026-05-06T12:00:00.000Z",
    },
  ],
  proposals: [
    {
      id: "proposal-2",
      portalId: "portal-1",
      widgetIds: ["venture_summary"],
      sourceSubmissionId: "submission-2",
      summary: "Internal founder context captured.",
      inputKind: "context",
      changes: [
        {
          draftKey: "ventureMarket",
          canonicalPath: "venture.market",
          widgetId: "venture_summary",
          previousValue: "General health services",
          proposedValue: "Hospital buyers and pilot-friendly operators",
        },
      ],
      status: "proposed",
      metadata: {
        visibilityScope: "ai_only",
      },
      createdAt: "2026-05-08T09:30:00.000Z",
      confirmedAt: null,
    },
    {
      id: "proposal-1",
      portalId: "portal-1",
      widgetIds: ["open_to"],
      sourceSubmissionId: "submission-1",
      summary: "Open to proposal ready for review.",
      inputKind: "update",
      changes: [
        {
          draftKey: "openToSupport",
          canonicalPath: "networking.open_to",
          widgetId: "open_to",
          previousValue: "Mentorship",
          proposedValue: "Mentorship, clinic operator intros",
        },
      ],
      status: "confirmed",
      metadata: {
        visibilityScope: "publishable_to_portal",
      },
      createdAt: "2026-05-07T15:00:00.000Z",
      confirmedAt: "2026-05-07T15:05:00.000Z",
    },
  ],
  matchFeedback: [],
  documentProcessing: {},
} satisfies PortfolioStoredState;

describe("accelerator context ledger", () => {
  it("builds a founder-only context ledger from persisted portfolio submissions", () => {
    const dataPack = buildAcceleratorDataPack({
      template: buildBfnSamplePortalTemplate(),
      engagement: {
        name: "Sora Health",
        phase: "mvp",
      },
      existingDataPack: buildBfnSamplePortalDataPack(),
      portfolioState: PORTFOLIO_STATE,
    });

    expect(dataPack.contextLedger).toHaveLength(2);
    expect(dataPack.contextLedger?.[0]).toMatchObject({
      submissionId: "submission-1",
      proposalId: "proposal-1",
      kind: "update",
      visibilityScope: "publishable_to_portal",
      proposalStatus: "confirmed",
      proposalSummary: "Open to proposal ready for review.",
      proposedFields: ["Open to"],
    });
    expect(dataPack.contextLedger?.[1]).toMatchObject({
      submissionId: "submission-2",
      proposalId: "proposal-2",
      kind: "context",
      visibilityScope: "ai_only",
      proposalStatus: "proposed",
      proposalSummary: "Internal founder context captured.",
      proposedFields: ["Market"],
    });
  });

  it("includes founder add-content ledger entries in the assistant packet context", () => {
    const dataPack = buildAcceleratorDataPack({
      template: buildBfnSamplePortalTemplate(),
      engagement: {
        name: "Sora Health",
        phase: "mvp",
      },
      existingDataPack: buildBfnSamplePortalDataPack(),
      portfolioState: PORTFOLIO_STATE,
    });

    const packetContext = buildAcceleratorPortfolioPacketContext(dataPack);

    expect(packetContext).toContain("[Founder Context Ledger]");
    expect(packetContext).toContain("Context · AI only · Saved");
    expect(packetContext).toContain("Update · Publishable to portal · Confirmed");
    expect(packetContext).toContain("Internal founder context captured.");
    expect(packetContext).toContain("We signed two pilot clinics and want warm intros");
    expect(packetContext).toContain("Treat `AI only` and `Private to Pathwai` items as internal reasoning context");
  });

  it("builds a standalone ledger context for the tenant-scoped assistant contract", () => {
    const dataPack = buildAcceleratorDataPack({
      template: buildBfnSamplePortalTemplate(),
      engagement: {
        name: "Sora Health",
        phase: "mvp",
      },
      existingDataPack: buildBfnSamplePortalDataPack(),
      portfolioState: PORTFOLIO_STATE,
    });

    const ledgerContext = buildAcceleratorPortfolioLedgerContext(dataPack);

    expect(ledgerContext).toContain("Context · AI only · Saved");
    expect(ledgerContext).toContain("Update · Publishable to portal · Confirmed");
    expect(ledgerContext).toContain("Internal founder context captured.");
  });

  it("includes operator override conflict markers in the assistant packet context", () => {
    const dataPack = buildAcceleratorDataPack({
      template: buildBfnSamplePortalTemplate(),
      engagement: {
        name: "Sora Health",
        phase: "mvp",
      },
      existingDataPack: buildBfnSamplePortalDataPack(),
      portfolioState: {
        ...PORTFOLIO_STATE,
        provenance: {
          "venture.businessModel": {
            source: "ai_enrichment",
            updatedAt: "2026-05-09T13:00:00.000Z",
            conflictFlag: "operator_override",
            conflictUpdatedAt: "2026-05-09T13:00:00.000Z",
          },
        },
      },
    });

    const packetContext = buildAcceleratorPortfolioPacketContext(dataPack);

    expect(packetContext).toContain("[Conflict Markers]");
    expect(packetContext).toContain("Status: Operator override");
    expect(packetContext).toContain("Business model");
    expect(packetContext).toContain("Current source: AI enrichment");
  });
});
