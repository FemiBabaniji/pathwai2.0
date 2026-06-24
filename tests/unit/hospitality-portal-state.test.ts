import { describe, expect, it } from "vitest";
import { buildHospitalityPortalState } from "@/lib/hospitality/automation-room";
import {
  getHospitalityTemplate,
  type HospitalityTemplateDraft,
} from "@/lib/hospitality/templates";
import { DEFAULT_PORTAL_BRANDING } from "@/lib/portal-branding/types";

function buildLoadedCorporateTemplate(overrides?: Partial<HospitalityTemplateDraft>) {
  const template = getHospitalityTemplate("corporate");
  if (!template) {
    throw new Error("Corporate template not found");
  }

  const draft: HospitalityTemplateDraft = {
    stages: template.stages,
    intakeFields: template.intakeFields,
    documents: template.documents,
    enrichmentSources: template.enrichmentSources,
    portfolioPreview: template.portfolioPreview,
    listenerConfig: template.listenerConfig,
    automationConfig: template.automationConfig,
    ...(overrides ?? {}),
  };

  return {
    slug: template.slug,
    ref: "hospitality-corporate-v1",
    name: template.name,
    section: template.section,
    summary: template.summary,
    fleetId: null,
    version: 3,
    draft,
  };
}

function buildLoadedOwnerTemplate(overrides?: Partial<HospitalityTemplateDraft>) {
  const template = getHospitalityTemplate("owner");
  if (!template) {
    throw new Error("Owner template not found");
  }

  const draft: HospitalityTemplateDraft = {
    stages: template.stages,
    intakeFields: template.intakeFields,
    documents: template.documents,
    enrichmentSources: template.enrichmentSources,
    portfolioPreview: template.portfolioPreview,
    listenerConfig: template.listenerConfig,
    automationConfig: template.automationConfig,
    schemaVersion: template.schemaVersion,
    shell: template.shell,
    blocksByStage: template.blocksByStage,
    ...(overrides ?? {}),
  };

  return {
    slug: template.slug,
    ref: "hospitality-owner-v1",
    name: template.name,
    section: template.section,
    summary: template.summary,
    fleetId: null,
    version: 3,
    draft,
  };
}

function buildLoadedImmigrationTemplate(overrides?: Partial<HospitalityTemplateDraft>) {
  const template = getHospitalityTemplate("immigration");
  if (!template) {
    throw new Error("Immigration template not found");
  }

  const draft: HospitalityTemplateDraft = {
    stages: template.stages,
    intakeFields: template.intakeFields,
    documents: template.documents,
    enrichmentSources: template.enrichmentSources,
    portfolioPreview: template.portfolioPreview,
    listenerConfig: template.listenerConfig,
    automationConfig: template.automationConfig,
    ...(template.schemaVersion !== undefined ? { schemaVersion: template.schemaVersion } : {}),
    ...(template.shell ? { shell: template.shell } : {}),
    ...(template.blocksByStage ? { blocksByStage: template.blocksByStage } : {}),
    ...(template.lifecycle ? { lifecycle: template.lifecycle } : {}),
    ...(overrides ?? {}),
  };

  return {
    slug: template.slug,
    ref: "global-bridge-immigration-v1",
    name: template.name,
    section: template.section,
    summary: template.summary,
    fleetId: null,
    version: 1,
    draft,
  };
}

describe("hospitality portal state", () => {
  it("hydrates discovery context from intake seedData without needing n8n enrichment to complete first", () => {
    const seedData = {
      company: "Meridian Labs",
      contact_name: "Maya Patel",
      contact_email: "maya@meridianlabs.example",
      markets: ["Toronto", "Miami"],
      volume: 15,
      avg_stay_length: "1-3 months",
      budget_band: "$3-6k per stay",
      timeline: "2026-06-01",
      special_requirements: "Downtown, walk-to-work inventory",
    };

    const state = buildHospitalityPortalState({
      template: buildLoadedCorporateTemplate(),
      roomName: "Meridian Labs workspace",
      currentPhase: "qualification",
      ownerName: "David Chen",
      seedData,
      publishedBy: {
        id: "user-1",
        email: "david@example.com",
        name: "David Chen",
      },
    });

    expect(state.runtimeFamily).toBe("hospitality");
    expect(state.revenueRoom.currentStage).toBe("recommendation");
    expect(state.hospitalityTemplate.seedData).toMatchObject({
      company: "Meridian Labs",
      contact_name: "Maya Patel",
      contact_email: "maya@meridianlabs.example",
      markets: ["Toronto", "Miami"],
      volume: 15,
    });
    expect(state.hospitalityTemplate.rawSeedData).toMatchObject(seedData);
    expect(state.hospitalityTemplate.intakeContext).toMatchObject({
      normalized: expect.objectContaining({
        primaryMarket: "Toronto",
        volumeBand: "10-24 stays / year",
      }),
      enrichments: {
        deterministic: expect.objectContaining({
          requestSummary: expect.stringContaining("Meridian Labs submitted a new corporate housing request"),
        }),
        n8n: expect.arrayContaining([
          expect.objectContaining({
            kind: "inventory_match",
            orchestrator: "n8n",
            workflowKey: "hospitality_inventory_match",
            status: "pending",
          }),
        ]),
      },
    });
    expect(state.hospitalityTemplate.contextLoaders).toEqual(expect.arrayContaining([
      expect.objectContaining({
        sourceKind: "meeting_transcript",
        runtime: "canonical_observation",
      }),
      expect.objectContaining({
        sourceKind: "signature_status",
        runtime: "status_loader",
      }),
      expect.objectContaining({
        sourceKind: "account_activity",
        runtime: "activity_loader",
      }),
    ]));
    expect(state.hospitalityTemplate).toMatchObject({
      schemaVersion: 1,
      stages: [
        { slug: "intake", label: "Intake", role: "intake" },
        { slug: "scoping", label: "Scoping", role: "scoping" },
        { slug: "agreement", label: "Agreement", role: "decision" },
        { slug: "account_hub", label: "Account Hub", role: "delivery" },
      ],
      branding: expect.objectContaining({
        colors: DEFAULT_PORTAL_BRANDING.colors,
        fonts: DEFAULT_PORTAL_BRANDING.fonts,
      }),
    });

    expect(state.hospitalityDataPack).toMatchObject({
      templateSlug: "corporate",
      currentStage: "recommendation",
      stageSurfaces: expect.arrayContaining([
        expect.objectContaining({
          revenueStage: "recommendation",
          widgetKind: "documents",
          slot: "primary",
          truthState: "live",
        }),
        expect.objectContaining({
          revenueStage: "recommendation",
          widgetKind: "pricing_summary",
          slot: "secondary_left",
          truthState: "live",
        }),
        expect.objectContaining({
          revenueStage: "recommendation",
          widgetKind: "booking_embed",
          slot: "secondary_right",
          truthState: "deferred",
        }),
        expect.objectContaining({
          revenueStage: "recommendation",
          widgetKind: "inventory_gallery",
          slot: "visual",
          truthState: "deferred",
        }),
      ]),
      deliverables: expect.arrayContaining([
        expect.objectContaining({
          revenueStage: "recommendation",
          title: "Matched stay proposal",
          primary: true,
          status: "seeded",
        }),
      ]),
      evidence: expect.arrayContaining([
        expect.objectContaining({
          revenueStage: "recommendation",
          label: "Markets covered",
          value: "Toronto, Miami",
        }),
        expect.objectContaining({
          revenueStage: "recommendation",
          label: "Placement volume",
          value: "15",
        }),
      ]),
    });

    const scopingStage = state.revenueRoom.stageConfigs.recommendation as {
      widgets?: Array<Record<string, unknown>>;
      automations?: Array<Record<string, unknown>>;
    };

    expect(scopingStage.widgets).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "documents",
        title: "Matched stay proposal",
        layout: "full",
        surfaceSlot: "primary",
        truthState: "live",
      }),
      expect.objectContaining({
        kind: "inventory_gallery",
        title: "Unit photos, fit, and current hold status",
        layout: "full",
        surfaceSlot: "visual",
        truthState: "deferred",
      }),
      expect.objectContaining({
        kind: "pricing_summary",
        title: "Pricing, terms, and booking assumptions",
        surfaceSlot: "secondary_left",
        truthState: "live",
      }),
      expect.objectContaining({
        kind: "booking_embed",
        title: "Booking request and hold details",
        surfaceSlot: "secondary_right",
        truthState: "deferred",
      }),
      expect.objectContaining({
        kind: "action_registry",
        title: "Send photos, rosters, and booking details",
        surfaceSlot: "utility",
      }),
      expect.objectContaining({
        kind: "summary",
        title: "Matched inventory, timing, and commercial framing are organized here",
      }),
      expect.objectContaining({
        kind: "documents",
        title: "Supporting proposal package",
      }),
      expect.objectContaining({
        kind: "next_steps",
        title: "What to send next",
      }),
    ]));

    expect(scopingStage.automations).toEqual(expect.arrayContaining([
      expect.objectContaining({
        triggerType: "stage_entered",
        actionType: "send_email_to_client",
      }),
    ]));
  });

  it("prefers explicit corporate stage payloads when seed data already includes proposal and active-stay details", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedCorporateTemplate({
        schemaVersion: 2,
        shell: {
          header: { type: "portal_header", locked: true },
          tabNavigation: { type: "tab_navigation", locked: true },
          footer: { type: "portal_footer", locked: true },
        },
        blocksByStage: {
          intake: [
            {
              id: "hero-1",
              type: "hero",
              props: { headline: "Greyshore welcome" },
            },
          ],
        },
      }),
      roomName: "Greyshore Capital workspace",
      currentPhase: "delivery",
      ownerName: "David Chen",
      seedData: {
        company: "Greyshore Capital",
        contact_name: "Marcus Tran",
        contact_email: "marcus@greyshore.example",
        markets: ["Toronto", "Montreal"],
        volume: 10,
        avg_stay_length: "90 nights",
        budget_band: "$200-300/night",
        timeline: "2026-05-12",
        stakeholders: [
          { name: "Marcus Tran", role: "Head of People · lead" },
          { name: "Jen Liu", role: "General Counsel · reviewing MSA" }
        ],
        pricing_status: "Locked · valid through May 1",
        pricing_rows: [
          {
            title: "King West 2BR",
            subtitle: "201 Wellington W · Unit 1402",
            nights: "90",
            rate: "$285/night",
            billing: "Monthly",
            total: "$25,650"
          }
        ],
        agreement_summary: "MSA draft is with client legal and redline response is queued.",
        agreement_status: "Redlines received",
        agreement_rows: [
          { title: "MSA draft · v3", meta: "PDF · 9 pages · Apr 21" }
        ],
        roster_members: [
          {
            name: "Dev Mehta",
            unit: "King West 2BR",
            unit_detail: "201 Wellington W · Unit 1402",
            dates: "May 12 → Aug 10",
            status: "Wi-Fi issue",
            tone: "warning"
          }
        ],
        active_issues: [
          {
            title: "Wi-Fi dropping at unit 1402",
            reporter: "Reported by Dev Mehta",
            reported_at: "2h ago",
            eta: "ETA 5 PM",
            status: "Tech en route"
          }
        ],
        billing_periods: [
          { label: "Month 1 · May 12 – Jun 11", value: "$39,150 paid", state: "paid" }
        ],
        extension_body: "Greyshore can extend the current stay through September 10 if approved by August 1."
      },
      publishedBy: {
        id: "user-1",
        email: "david@example.com",
        name: "David Chen",
      },
    });

    expect(state.hospitalityTemplate).toMatchObject({
      schemaVersion: 2,
      shell: {
        header: { type: "portal_header", locked: true },
        tabNavigation: { type: "tab_navigation", locked: true },
        footer: { type: "portal_footer", locked: true },
      },
      blocksByStage: {
        intake: [
          {
            id: "hero-1",
            type: "hero",
            props: { headline: "Greyshore welcome" },
          },
        ],
      },
    });

    expect(state.hospitalityDataPack?.corporate).toMatchObject({
      proposal: {
        stakeholders: expect.arrayContaining([
          expect.objectContaining({ name: "Marcus Tran" }),
          expect.objectContaining({ name: "Jen Liu" }),
        ]),
        pricingStatus: "Locked · valid through May 1",
        agreementStatus: "Redlines received",
        agreementRows: expect.arrayContaining([
          expect.objectContaining({ title: "MSA draft · v3" }),
        ]),
      },
      activeStay: {
        roster: expect.arrayContaining([
          expect.objectContaining({ name: "Dev Mehta", status: "Wi-Fi issue", tone: "warning" }),
        ]),
        issues: expect.arrayContaining([
          expect.objectContaining({ title: "Wi-Fi dropping at unit 1402", status: "Tech en route" }),
        ]),
        billingPeriods: expect.arrayContaining([
          expect.objectContaining({ label: "Month 1 · May 12 – Jun 11", state: "paid" }),
        ]),
        extensionBody: "Greyshore can extend the current stay through September 10 if approved by August 1.",
      },
    });
  });

  it("builds owner-specific stage widgets from the owner template flow", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "15 Mercer St workspace",
      currentPhase: "qualification",
      ownerName: "David Chen",
      seedData: {
        owner_name: "Sofia Ramirez",
        owner_email: "sofia@example.com",
        contact_email: "sofia@example.com",
        property_address: "15 Mercer St, Toronto",
        unit_size: "2 bed · 2 bath",
        furnishings: "Fully furnished",
        target_yield: "CA$6,500 / month",
        exclusivity: "Open to exclusivity",
      },
      publishedBy: {
        id: "user-1",
        email: "david@example.com",
        name: "David Chen",
      },
    });

    expect(state.hospitalityTemplate).toMatchObject({
      slug: "owner",
      schemaVersion: 3,
      shell: expect.objectContaining({
        masthead: expect.any(Array),
        contextBandLeft: expect.any(Array),
      }),
      blocksByStage: expect.objectContaining({
        inquiry: expect.any(Array),
        revenue_fit: expect.any(Array),
      }),
    });

    expect(state.hospitalityDataPack).toMatchObject({
      templateSlug: "owner",
      currentStage: "recommendation",
      stageSurfaces: expect.arrayContaining([
        expect.objectContaining({
          revenueStage: "recommendation",
          widgetKind: "documents",
          slot: "primary",
          truthState: "live",
        }),
        expect.objectContaining({
          revenueStage: "recommendation",
          widgetKind: "data_grid",
          slot: "secondary_left",
          truthState: "live",
        }),
        expect.objectContaining({
          revenueStage: "recommendation",
          widgetKind: "summary",
          slot: "secondary_right",
          truthState: "live",
        }),
      ]),
      evidence: expect.arrayContaining([
        expect.objectContaining({
          revenueStage: "recommendation",
          label: "Property address",
          value: "15 Mercer St, Toronto",
        }),
        expect.objectContaining({
          revenueStage: "recommendation",
          label: "Target yield",
          value: "CA$6,500 / month",
        }),
      ]),
    });

    const recommendationStage = state.revenueRoom.stageConfigs.recommendation as {
      widgets?: Array<Record<string, unknown>>;
    };

    expect(recommendationStage.widgets).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "documents",
        title: "Proposal package",
        surfaceSlot: "primary",
        truthState: "live",
      }),
      expect.objectContaining({
        kind: "data_grid",
        title: "Owner-side commercial framing",
        surfaceSlot: "secondary_left",
      }),
      expect.objectContaining({
        kind: "summary",
        title: "What this package is proving",
        surfaceSlot: "secondary_right",
      }),
      expect.objectContaining({
        kind: "action_registry",
        title: "Keep the package moving",
      }),
      expect.objectContaining({
        kind: "next_steps",
        title: "Next steps",
      }),
    ]));

    expect(state.revenueRoomPresentation.stageOverrides.recommendation).toMatchObject({
      primaryAction: "Open proposal",
      secondaryAction: "Send follow-up",
    });
  });

  it("hydrates tenant lifecycle metadata and actionable widgets for the immigration template", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedImmigrationTemplate(),
      roomName: "Amelia Wong immigration case",
      currentPhase: "proposal",
      ownerName: "Global Bridge case team",
      seedData: {
        client_name: "Amelia Wong",
        client_email: "amelia@example.com",
        matter_type: "study_permit",
        target_pathway: "Study permit extension",
        country_of_residence: "Canada",
        deadline_label: "2026-08-15",
        missing_inputs: "Updated enrollment letter",
        next_client_action: "Upload documents",
      },
      publishedBy: {
        id: "user-1",
        email: "consultant@global-bridge.example",
        name: "Global Bridge case team",
      },
    });

    expect(state.revenueRoom.currentStage).toBe("recommendation");
    expect(state.hospitalityTemplate).toMatchObject({
      slug: "immigration",
      lifecycle: expect.objectContaining({
        key: "global_bridge_immigration_case",
        publicStages: expect.arrayContaining([
          expect.objectContaining({ id: "inquiry", renderBucket: "discovery" }),
          expect.objectContaining({ id: "documents", renderBucket: "recommendation" }),
          expect.objectContaining({ id: "ircc_updates", renderBucket: "delivery" }),
        ]),
      }),
      seedData: expect.objectContaining({
        company: "Amelia Wong",
        contact_name: "Amelia Wong",
        contact_email: "amelia@example.com",
      }),
    });

    expect(state).toMatchObject({
      hospitalityLifecycle: {
        currentPublicStageId: "documents",
        currentRenderBucket: "recommendation",
      },
    });

    const recommendationStage = state.revenueRoom.stageConfigs.recommendation as {
      widgets?: Array<Record<string, unknown>>;
    };

    expect(recommendationStage.widgets).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "documents",
        title: "Document Checklist",
      }),
      expect.objectContaining({
        kind: "action_registry",
        actionItems: expect.arrayContaining([
          expect.objectContaining({
            type: "files",
            mode: "upload_file",
            cta: "Upload documents",
          }),
          expect.objectContaining({
            type: "contracts",
            mode: "room_section",
            cta: "Sign retainer",
          }),
        ]),
      }),
    ]));
  });
});
