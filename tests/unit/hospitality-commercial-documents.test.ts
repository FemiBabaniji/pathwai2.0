import { describe, expect, it } from "vitest";
import { buildCommercialDocumentPlan } from "@/lib/hospitality/commercial-documents";
import { DEFAULT_FLEET_WORKSPACE_COMMERCIAL_DOCUMENT_SETTINGS } from "@/lib/hospitality/fleet-workspace/policy-settings";

describe("hospitality commercial document planning", () => {
  const basePortalState = {
    hospitalityTemplate: {
      seedData: {
        owner_name: "Maria Ortega",
        property_address: "12 Harbour Street, Toronto",
        unit_size: "2BR / 2BA suite",
        target_yield: "8% annual target",
        setup_requirements: "Photography, keypad install, and permit review",
        pricing_terms: "18% management fee with a 12 month term",
        agreement_summary: "Initial 12 month management term with renewal option",
      },
    },
    hospitalityDataPack: {
      ownerName: "Maria Ortega",
      corporate: {
        proposal: {
          pricingTotal: "CAD 92,000 to CAD 106,000 estimated annual gross revenue",
          pricingTerms: "18% management fee with a CAD 1,900 monthly floor",
          agreementSummary: "One-year initial term with monthly owner reporting",
        },
      },
      evidence: [
        { label: "Fit recommendation", value: "Strong fit for executive stays and family bookings." },
        { label: "Estimated annual revenue", value: "CAD 92,000 to CAD 106,000" },
        { label: "Setup requirements", value: "Keypad installation and fresh photography before launch." },
      ],
    },
    hospitalityLifecycle: {
      record: {
        stage: "proposal",
        blockedReason: null,
      },
    },
  } satisfies Record<string, unknown>;

  it("builds negotiable proposal support documents from the fleet policy and live packet", () => {
    const settings = {
      ...DEFAULT_FLEET_WORKSPACE_COMMERCIAL_DOCUMENT_SETTINGS,
      enabled: true,
      proposalTemplateKey: "thb-proposal-v2",
      offerMode: "negotiable" as const,
      managementFeePercent: 17.5,
      minimumMonthlyFeeMajor: 1900,
      maxNegotiatedDiscountPercent: 7.5,
      offerTerms: "Launch support is included for the first 60 days.",
      negotiationGuidance: "Escalate any request to change payout cadence or fee floor.",
    };

    const plan = buildCommercialDocumentPlan({
      outputKind: "proposal",
      settings,
      portalState: basePortalState,
      engagementName: "Santiago Harbour Residence",
      operatorInstructions: "Emphasize owner visibility and operational readiness.",
      explicitTemplateKey: null,
    });

    expect(plan.resolvedTemplateKey).toBe("thb-proposal-v2");
    expect(plan.referenceDocuments.map((document) => document.key)).toEqual([
      "offer_configuration_summary",
      "pricing_appendix",
      "negotiation_guardrails",
    ]);
    expect(plan.mergedInstructions).toContain("Adapt this proposal to the live hospitality packet for Maria Ortega.");
    expect(plan.mergedInstructions).toContain("Owner target yield: 8% annual target");
    expect(plan.mergedInstructions).toContain("Revenue range in packet: CAD 92,000 to CAD 106,000 estimated annual gross revenue");
    expect(plan.mergedInstructions).toContain(
      "Operator or controller persona instructions: Emphasize owner visibility and operational readiness.",
    );
    expect(plan.offerSnapshot).toMatchObject({
      customerName: "Maria Ortega",
      propertyAddress: "12 Harbour Street, Toronto",
      offerMode: "negotiable",
      managementFeePercent: 17.5,
      minimumMonthlyFeeMajor: 1900,
      currency: "CAD",
      payoutCadence: "monthly",
      maxNegotiatedDiscountPercent: 7.5,
    });
  });

  it("keeps fixed-offer agreements truthful when packet pricing data is missing", () => {
    const settings = {
      ...DEFAULT_FLEET_WORKSPACE_COMMERCIAL_DOCUMENT_SETTINGS,
      enabled: true,
      agreementTemplateKey: "thb-agreement-v3",
      offerMode: "fixed" as const,
      includePricingAppendix: false,
      includeNegotiationMemo: true,
      managementFeePercent: 16,
      minimumMonthlyFeeMajor: 2100,
    };

    const plan = buildCommercialDocumentPlan({
      outputKind: "contract",
      settings,
      portalState: {
        hospitalityTemplate: {
          seedData: {
            owner_name: "Clara Singh",
            property_address: "88 Wellington Avenue, Toronto",
          },
        },
        hospitalityDataPack: {
          evidence: [
            { label: "Property address", value: "88 Wellington Avenue, Toronto" },
          ],
        },
        hospitalityLifecycle: {
          record: {
            stage: "agreement",
            blockedReason: "Pricing model still under review",
          },
        },
      },
      engagementName: "Santiago Wellington Townhome",
      operatorInstructions: null,
      explicitTemplateKey: null,
    });

    expect(plan.resolvedTemplateKey).toBe("thb-agreement-v3");
    expect(plan.referenceDocuments).toHaveLength(1);
    expect(plan.referenceDocuments[0]?.key).toBe("commercial_schedule");
    expect(plan.mergedInstructions).toContain("Do not invent target yield if it is not present in the packet.");
    expect(plan.mergedInstructions).toContain("If revenue range is not present, say it is pending rather than inventing one.");
    expect(plan.mergedInstructions).toContain("This offer is fixed. Do not imply that pricing, fees, or cadence can move.");
  });

  it("lets an explicit template override the fleet default while keeping approval-gated negotiation rules", () => {
    const settings = {
      ...DEFAULT_FLEET_WORKSPACE_COMMERCIAL_DOCUMENT_SETTINGS,
      enabled: true,
      proposalTemplateKey: "thb-proposal-default",
      offerMode: "approval_required" as const,
      maxNegotiatedDiscountPercent: 4,
      includePricingAppendix: false,
      includeNegotiationMemo: true,
    };

    const plan = buildCommercialDocumentPlan({
      outputKind: "proposal",
      settings,
      portalState: basePortalState,
      engagementName: "Santiago Harbour Residence",
      operatorInstructions: "Keep pricing firm unless Santiago approves a change.",
      explicitTemplateKey: "thb-proposal-custom-owner",
    });

    expect(plan.resolvedTemplateKey).toBe("thb-proposal-custom-owner");
    expect(plan.mergedInstructions).toContain("This offer can move only with explicit approval.");
    expect(plan.referenceDocuments.map((document) => document.key)).toEqual([
      "offer_configuration_summary",
      "negotiation_guardrails",
    ]);
  });
});
