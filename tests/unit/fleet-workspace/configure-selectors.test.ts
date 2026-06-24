import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildFleetConfigureLifecycleModel,
  getUndoState,
  normalizeFleetConfigureDraft,
  serializeFleetConfigureDraft,
} from "@/lib/hospitality/fleet-workspace/configure-lifecycle";
import {
  buildFleetAuditEvent,
  buildFleetSurfacePolicy,
  buildFleetWorkspaceSeed,
} from "./fixtures";

describe("fleet configure lifecycle selectors", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-26T13:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("normalizes the persisted fleet surface policy into stage editor state", () => {
    const seed = buildFleetWorkspaceSeed();
    const draft = normalizeFleetConfigureDraft({
      seed,
      policy: buildFleetSurfacePolicy({
        stageOrder: ["revenue_fit", "inquiry", "management_agreement", "unit_onboarding", "active_management"],
        stageLabels: {
          inquiry: "Warm intake",
        },
        stageGateProofs: {
          inquiry: "Owner information form and property photos are complete.",
        },
        stageGuidance: {
          revenue_fit: "Show the revenue proof before commercial terms move forward.",
        },
        documentLibrary: {
          inquiry: [
            { type: "property_summary", order: 0, firstShown: true },
            { type: "owner_brief", order: 1, firstShown: false },
          ],
        },
      gateRequirements: {
        inquiry: {
          docs: ["property_summary"],
          gates: [
            {
              id: "assigned_operator",
              required: true,
              condition: {
                operator: "exists",
              },
            },
          ],
        },
      },
        nextSteps: {
          inquiry: {
            operator: ["Call the owner"],
            customer: ["Upload the property summary"],
          },
        },
        qualificationAi: {
          enabled: true,
          maxEvidenceItems: 5,
          instructions: "Treat uploaded bylaws as stronger evidence than loose notes.",
        },
      }),
    });

    expect(draft.stagesByKey.inquiry.label).toBe("Warm intake");
    expect(draft.stageOrder[0]).toBe("revenue_fit");
    expect(draft.stagesByKey.inquiry.gateProof).toBe("Owner information form and property photos are complete.");
    expect(draft.stagesByKey.revenue_fit.guidance).toContain("revenue proof");
    expect(draft.stagesByKey.inquiry.documentLibrary.map((item) => item.type)).toEqual([
      "property_summary",
      "owner_brief",
    ]);
    expect(draft.stagesByKey.inquiry.documentLibrary[0]?.required).toBe(true);
    expect(draft.stagesByKey.inquiry.requiredFieldKeys).toEqual(["assigned_operator"]);
    expect(draft.stagesByKey.inquiry.nextSteps.operator).toEqual(["Call the owner"]);
    expect(draft.stagesByKey.inquiry.nextSteps.customer).toEqual(["Upload the property summary"]);
    expect(draft.qualificationAiSettings).toMatchObject({
      enabled: true,
      maxEvidenceItems: 5,
      instructions: "Treat uploaded bylaws as stronger evidence than loose notes.",
      controllerPersona: "",
      analysisEnabled: true,
      analysisMode: "ai_enriched",
      analysisRequiresQualifiedStatus: false,
      analysisMinConfidencePercent: 70,
      analysisInstructions: "",
    });
    expect(draft.commercialDocumentSettings).toMatchObject({
      enabled: false,
      proposalTemplateKey: "",
      agreementTemplateKey: "",
      offerMode: "negotiable",
      managementFeePercent: 18,
      minimumMonthlyFeeMajor: 1500,
      currency: "CAD",
      payoutCadence: "monthly",
      maxNegotiatedDiscountPercent: 10,
      includePricingAppendix: true,
      includeNegotiationMemo: true,
      offerTerms: "",
      negotiationGuidance: "",
    });
  });

  it("serializes only the configured fleet overrides back into the surface policy object", () => {
    const seed = buildFleetWorkspaceSeed();
    const draft = normalizeFleetConfigureDraft({
      seed,
      policy: buildFleetSurfacePolicy(),
    });

    draft.stagesByKey.inquiry = {
      ...draft.stagesByKey.inquiry,
      label: "Warm intake",
      gateProof: "Owner information form and property photos are complete.",
      requiredFieldKeys: ["signature_signed"],
      documentLibrary: draft.stagesByKey.inquiry.documentLibrary.map((item) => (
        item.type === "property_summary"
          ? {
              ...item,
              label: "Offer configuration summary",
              source: "generated",
              templateKey: "thb-proposal-v2",
              instructions: "Sound like a decisive lifecycle controller.",
              summary: "Commercial posture derived from the configured fleet offer policy.",
              body: "Offer configuration summary\n\nUse the configured offer posture and owner context.",
            }
          : item
      )),
      nextSteps: {
        operator: ["Confirm the agreement pack"],
        customer: [],
      },
    };
    draft.qualificationAiSettings = {
      enabled: true,
      maxEvidenceItems: 4,
      instructions: "Prefer documentary evidence over assumptions.",
      controllerPersona: "Act like a decisive lifecycle controller that keeps the client portal focused and action-oriented.",
      analysisEnabled: true,
      analysisMode: "ai_enriched",
      analysisRequiresQualifiedStatus: false,
      analysisMinConfidencePercent: 70,
      analysisInstructions: "",
    };
    draft.commercialDocumentSettings = {
      enabled: true,
      proposalTemplateKey: "thb-proposal-v2",
      agreementTemplateKey: "thb-agreement-v2",
      offerMode: "approval_required",
      managementFeePercent: 17.5,
      minimumMonthlyFeeMajor: 2200,
      currency: "USD",
      payoutCadence: "quarterly",
      maxNegotiatedDiscountPercent: 6,
      includePricingAppendix: true,
      includeNegotiationMemo: true,
      offerTerms: "Rate card expires after 14 days.",
      negotiationGuidance: "Escalate any request to change payout cadence.",
      paymentCollectionEnabled: true,
      paymentCollectionAmountMajor: 3200,
      paymentCollectionCurrency: "USD",
      paymentCollectionLabel: "Open secure payment",
      paymentCollectionDescription: "Collect the onboarding retainer before delivery starts.",
    };
    draft.stageOrder = ["revenue_fit", "inquiry", "management_agreement", "unit_onboarding", "active_management"];

    expect(serializeFleetConfigureDraft(draft)).toMatchObject({
      stageOrder: ["revenue_fit", "inquiry", "management_agreement", "unit_onboarding", "active_management"],
      stageGateProofs: {
        inquiry: "Owner information form and property photos are complete.",
      },
      qualificationAi: {
        enabled: true,
        maxEvidenceItems: 4,
        instructions: "Prefer documentary evidence over assumptions.",
        controllerPersona: "Act like a decisive lifecycle controller that keeps the client portal focused and action-oriented.",
        analysisEnabled: true,
        analysisMode: "ai_enriched",
        analysisRequiresQualifiedStatus: false,
        analysisMinConfidencePercent: 70,
        analysisInstructions: "",
      },
      documentLibrary: {
        inquiry: expect.arrayContaining([
          expect.objectContaining({
            type: "property_summary",
            label: "Offer configuration summary",
            source: "generated",
            templateKey: "thb-proposal-v2",
            instructions: "Sound like a decisive lifecycle controller.",
            summary: "Commercial posture derived from the configured fleet offer policy.",
            body: "Offer configuration summary\n\nUse the configured offer posture and owner context.",
          }),
        ]),
      },
      commercialDocuments: {
        enabled: true,
        proposalTemplateKey: "thb-proposal-v2",
        agreementTemplateKey: "thb-agreement-v2",
        offerMode: "approval_required",
        managementFeePercent: 17.5,
        minimumMonthlyFeeMajor: 2200,
        currency: "USD",
        payoutCadence: "quarterly",
        maxNegotiatedDiscountPercent: 6,
        includePricingAppendix: true,
        includeNegotiationMemo: true,
        offerTerms: "Rate card expires after 14 days.",
        negotiationGuidance: "Escalate any request to change payout cadence.",
        paymentCollectionEnabled: true,
        paymentCollectionAmountMajor: 3200,
        paymentCollectionCurrency: "USD",
        paymentCollectionLabel: "Open secure payment",
        paymentCollectionDescription: "Collect the onboarding retainer before delivery starts.",
      },
      stageLabels: {
        inquiry: "Warm intake",
      },
      gateRequirements: {
        inquiry: {
          docs: [],
          gates: expect.arrayContaining([
            expect.objectContaining({
              id: "signature_signed",
              required: true,
              condition: {
                operator: "completed",
              },
            }),
          ]),
        },
      },
      nextSteps: {
        inquiry: {
          operator: ["Confirm the agreement pack"],
          customer: [],
        },
      },
    });
  });

  it("updates the impact preview when field requirements tighten a stage gate", () => {
    const seed = buildFleetWorkspaceSeed();
    seed.records[0] = {
      ...seed.records[0],
      updatedAt: "2026-04-26T12:30:00.000Z",
    };
    seed.events[0] = {
      ...seed.events[0],
      createdAt: "2026-04-26T12:30:00.000Z",
    };
    const published = normalizeFleetConfigureDraft({
      seed,
      policy: buildFleetSurfacePolicy(),
    });
    const draft = normalizeFleetConfigureDraft({
      seed,
      policy: buildFleetSurfacePolicy(),
    });

    draft.stagesByKey.inquiry = {
      ...draft.stagesByKey.inquiry,
      requiredFieldKeys: ["signature_signed"],
    };

    const model = buildFleetConfigureLifecycleModel({
      seed,
      published,
      draft,
      selectedStageKey: "inquiry",
      audit: [],
      previewHref: "/dashboard/portal-preview/eng-owner-1",
    });

    expect(model.impactMetrics.find((metric) => metric.label === "Can advance")?.currentValue).toBe("1");
    expect(model.impactMetrics.find((metric) => metric.label === "Can advance")?.draftValue).toBe("0");
    expect(model.impactMetrics.find((metric) => metric.label === "Blocked from advancing")?.currentValue).toBe("1");
    expect(model.impactMetrics.find((metric) => metric.label === "Blocked from advancing")?.draftValue).toBe("2");
  });

  it("reorders lifecycle stage items when the draft stage order changes", () => {
    const seed = buildFleetWorkspaceSeed();
    const published = normalizeFleetConfigureDraft({
      seed,
      policy: buildFleetSurfacePolicy(),
    });
    const draft = normalizeFleetConfigureDraft({
      seed,
      policy: buildFleetSurfacePolicy({
        stageOrder: ["revenue_fit", "inquiry", "management_agreement", "unit_onboarding", "active_management"],
      }),
    });

    const model = buildFleetConfigureLifecycleModel({
      seed,
      published,
      draft,
      selectedStageKey: "revenue_fit",
      audit: [],
      previewHref: "/dashboard/portal-preview/eng-owner-1",
    });

    expect(model.stageItems.slice(0, 2).map((item) => item.key)).toEqual(["revenue_fit", "inquiry"]);
    expect(model.stageItems[0]?.dirty).toBe(true);
  });

  it("summarizes recent audit entries and exposes the latest undo state", () => {
    const seed = buildFleetWorkspaceSeed();
    const published = normalizeFleetConfigureDraft({
      seed,
      policy: buildFleetSurfacePolicy(),
    });
    const audit = [
      buildFleetAuditEvent({
        diffs: [
          {
            ownershipKey: "field.fleet.stage_labels",
            before: null,
            after: {
              inquiry: "Warm intake",
            },
            clear: false,
          },
          {
            ownershipKey: "field.fleet.gate_requirements",
            before: null,
            after: {
              inquiry: {
                fields: ["assigned_operator"],
              },
            },
            clear: false,
          },
        ],
      }),
    ];

    const model = buildFleetConfigureLifecycleModel({
      seed,
      published,
      draft: normalizeFleetConfigureDraft({
        seed,
        policy: buildFleetSurfacePolicy({
          stageLabels: {
            inquiry: "Warm intake",
          },
        }),
      }),
      selectedStageKey: "inquiry",
      audit,
      previewHref: "/dashboard/portal-preview/eng-owner-1",
    });

    expect(model.activityItems[0]?.summary).toContain("Inquiry: stage label");
    expect(model.activityItems[0]?.changes).toEqual(
      expect.arrayContaining(["Inquiry: gate requirements"]),
    );

    expect(getUndoState({ audit })).toMatchObject({
      eventId: "audit-1",
      beforePolicy: {},
    });
  });

  it("includes commercial document policy changes in the draft summary and audit trail", () => {
    const seed = buildFleetWorkspaceSeed();
    const published = normalizeFleetConfigureDraft({
      seed,
      policy: buildFleetSurfacePolicy(),
    });
    const draft = normalizeFleetConfigureDraft({
      seed,
      policy: buildFleetSurfacePolicy(),
    });

    draft.commercialDocumentSettings = {
      ...draft.commercialDocumentSettings,
      enabled: true,
      offerMode: "fixed",
      managementFeePercent: 16,
      minimumMonthlyFeeMajor: 2100,
      proposalTemplateKey: "thb-proposal-fixed",
    };

    const model = buildFleetConfigureLifecycleModel({
      seed,
      published,
      draft,
      selectedStageKey: "inquiry",
      audit: [
        buildFleetAuditEvent({
          diffs: [
            {
              ownershipKey: "field.fleet.commercial_documents",
              before: null,
              after: {
                enabled: true,
                offerMode: "fixed",
                managementFeePercent: 16,
                minimumMonthlyFeeMajor: 2100,
              },
              clear: false,
            },
          ],
        }),
      ],
      previewHref: "/dashboard/portal-preview/eng-owner-1",
    });

    expect(model.policySummary.find((item) => item.label === "Commercial docs")?.value).toContain("Fixed");
    expect(model.impactNote).toContain("fixed offer");
    expect(model.activityItems[0]?.changes).toContain("Policy: commercial documents");
  });
});
