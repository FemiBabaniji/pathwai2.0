import { describe, expect, it } from "vitest";
import { buildHospitalityPortalState } from "@/lib/hospitality/automation-room";
import {
  applyHospitalityIntakeEnrichmentToPortalState,
  applyHospitalityIntakeEnrichmentUpdate,
} from "@/lib/hospitality/intake-enrichments";
import { getHospitalityTemplate } from "@/lib/hospitality/templates";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

function buildLoadedCorporateTemplate() {
  const template = getHospitalityTemplate("corporate");
  if (!template) {
    throw new Error("Corporate template not found");
  }

  return {
    slug: template.slug,
    ref: "hospitality-corporate-v1",
    name: template.name,
    section: template.section,
    summary: template.summary,
    fleetId: null,
    version: 3,
    draft: {
      stages: template.stages,
      intakeFields: template.intakeFields,
      documents: template.documents,
      enrichmentSources: template.enrichmentSources,
      portfolioPreview: template.portfolioPreview,
      listenerConfig: template.listenerConfig,
      automationConfig: template.automationConfig,
    },
  };
}

function buildPortalState() {
  return buildHospitalityPortalState({
    template: buildLoadedCorporateTemplate(),
    roomName: "Meridian Labs workspace",
    currentPhase: "qualification",
    ownerName: "David Chen",
    seedData: {
      company: "Meridian Labs",
      contact_name: "Maya Patel",
      contact_email: "maya@meridianlabs.example",
      markets: ["Toronto", "Miami"],
      volume: 15,
      budget_band: "$3-6k per stay",
    },
    publishedBy: {
      id: "user-1",
      email: "david@example.com",
      name: "David Chen",
    },
  });
}

describe("hospitality intake enrichments", () => {
  it("writes n8n enrichment output and provenance back into portal state", async () => {
    const initialPortalState = buildPortalState();
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            slug: "meridian-labs",
            name: "Meridian Labs workspace",
            phase: "qualification",
            portal_state: initialPortalState,
            value: null,
            currency: "USD",
            updated_at: "2026-04-19T12:00:00.000Z",
          },
        };
      }

      if (state.table === "engagements" && state.action === "update") {
        return { data: {} };
      }

      return { data: null };
    });

    const result = await applyHospitalityIntakeEnrichmentUpdate({
      db: db as never,
      engagementId: "eng-1",
      workflowKey: "hospitality_inventory_match",
      status: "completed",
      executionId: "n8n-exec-1",
      completedAt: "2026-04-19T14:30:00.000Z",
      output: {
        inventorySummary: "4 downtown Toronto units match the initial brief.",
        recommendedNeighborhoods: ["Financial District", "King West"],
        portfolio: {
          matchCount: 4,
          firstAvailableDate: "2026-06-01",
        },
      },
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error("Expected success");
    }

    expect(result.enrichment).toMatchObject({
      workflowKey: "hospitality_inventory_match",
      status: "completed",
      executionId: "n8n-exec-1",
      completedAt: "2026-04-19T14:30:00.000Z",
      error: null,
      output: {
        inventorySummary: "4 downtown Toronto units match the initial brief.",
        recommendedNeighborhoods: ["Financial District", "King West"],
        portfolio: {
          matchCount: 4,
          firstAvailableDate: "2026-06-01",
        },
      },
    });

    const engagementUpdate = findQuery(db.queries, "engagements", "update");
    expect(engagementUpdate?.values).toEqual(expect.objectContaining({
      portal_state: expect.objectContaining({
        hospitalityTemplate: expect.objectContaining({
          intakeContext: expect.objectContaining({
            enrichments: expect.objectContaining({
              n8n: expect.arrayContaining([
                expect.objectContaining({
                  workflowKey: "hospitality_inventory_match",
                  status: "completed",
                  executionId: "n8n-exec-1",
                }),
              ]),
            }),
            provenance: expect.arrayContaining([
              expect.objectContaining({
                field: expect.stringContaining(".inventorySummary"),
                source: "n8n_enrichment",
                derivedFrom: expect.arrayContaining(["markets", "volume", "budget_band", "timeline"]),
              }),
              expect.objectContaining({
                field: expect.stringContaining(".recommendedNeighborhoods"),
                source: "n8n_enrichment",
              }),
              expect.objectContaining({
                field: expect.stringContaining(".portfolio.matchCount"),
                source: "n8n_enrichment",
              }),
            ]),
          }),
        }),
      }),
    }));
  });

  it("returns not found when the enrichment request does not exist", async () => {
    const initialPortalState = buildPortalState();
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            slug: "meridian-labs",
            name: "Meridian Labs workspace",
            phase: "qualification",
            portal_state: initialPortalState,
          },
        };
      }

      return { data: null };
    });

    const result = await applyHospitalityIntakeEnrichmentUpdate({
      db: db as never,
      engagementId: "eng-1",
      enrichmentId: "missing-enrichment",
      status: "completed",
      output: {
        inventorySummary: "unused",
      },
    });

    expect(result).toMatchObject({
      ok: false,
      code: "ENRICHMENT_NOT_FOUND",
    });
    expect(findQuery(db.queries, "engagements", "update")).toBeUndefined();
  });

  it("rebuilds the corporate proposal data pack from stakeholder enrichment output", () => {
    const initialPortalState = buildPortalState();
    const applied = applyHospitalityIntakeEnrichmentToPortalState(initialPortalState, {
      workflowKey: "hospitality_stakeholder_brief",
      status: "completed",
      completedAt: "2026-04-20T09:30:00.000Z",
      output: {
        stakeholderSummary: "Marcus is leading the shortlist while Jen is reviewing legal terms.",
        primaryStakeholder: {
          name: "Marcus Tran",
          email: "marcus@greyshore.example",
        },
        stakeholders: [
          {
            name: "Marcus Tran",
            role: "Head of People · lead",
            initials: "MT",
          },
          {
            name: "Jen Liu",
            role: "General Counsel · reviewing MSA",
            initials: "JL",
          },
        ],
        decisionSignals: {
          timeline: "May 12, 2026",
          volume: 12,
          budgetBand: "$240-285/night",
        },
      },
    });

    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      throw new Error("Expected success");
    }

    const nextPortalState = applied.portalState as Record<string, unknown>;
    const hospitalityTemplate = nextPortalState.hospitalityTemplate as Record<string, unknown>;
    const hospitalityDataPack = nextPortalState.hospitalityDataPack as Record<string, unknown>;
    const corporate = hospitalityDataPack.corporate as Record<string, unknown>;
    const proposal = corporate.proposal as Record<string, unknown>;

    expect(hospitalityTemplate.seedData).toEqual(expect.objectContaining({
      contact_name: "Maya Patel",
      stakeholders: expect.arrayContaining([
        expect.objectContaining({
          name: "Marcus Tran",
          role: "Head of People · lead",
        }),
        expect.objectContaining({
          name: "Jen Liu",
          role: "General Counsel · reviewing MSA",
        }),
      ]),
      timeline: "May 12, 2026",
      budget_band: "$3-6k per stay",
    }));
    expect(proposal.stakeholders).toEqual(expect.arrayContaining([
      expect.objectContaining({
        name: "Marcus Tran",
        role: "Head of People · lead",
      }),
      expect.objectContaining({
        name: "Jen Liu",
        role: "General Counsel · reviewing MSA",
      }),
    ]));
  });

  it("rebuilds the corporate shortlist data pack from inventory enrichment output", () => {
    const initialPortalState = buildPortalState();
    const applied = applyHospitalityIntakeEnrichmentToPortalState(initialPortalState, {
      workflowKey: "hospitality_inventory_match",
      status: "completed",
      completedAt: "2026-04-20T09:45:00.000Z",
      output: {
        inventorySummary: "Three downtown units fit the request.",
        recommendedMarkets: ["Toronto", "Montreal"],
        shortlist_units: [
          {
            title: "King West 2BR",
            location: "201 Wellington W · 12 min to office",
            features: "2 bed · furnished · walk to transit",
            range: "$285/night",
          },
          {
            title: "Yorkville 1BR",
            location: "55 Scollard · 8 min to office",
            features: "1 bed · serviced · gym",
            range: "$240/night",
          },
        ],
      },
    });

    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      throw new Error("Expected success");
    }

    const nextPortalState = applied.portalState as Record<string, unknown>;
    const hospitalityTemplate = nextPortalState.hospitalityTemplate as Record<string, unknown>;
    const hospitalityDataPack = nextPortalState.hospitalityDataPack as Record<string, unknown>;
    const corporate = hospitalityDataPack.corporate as Record<string, unknown>;
    const shortlist = corporate.shortlist as Record<string, unknown>;

    expect(hospitalityTemplate.seedData).toEqual(expect.objectContaining({
      markets: ["Toronto", "Miami"],
      shortlist_units: expect.arrayContaining([
        expect.objectContaining({
          title: "King West 2BR",
          range: "$285/night",
        }),
        expect.objectContaining({
          title: "Yorkville 1BR",
          range: "$240/night",
        }),
      ]),
    }));
    expect(shortlist.units).toEqual(expect.arrayContaining([
      expect.objectContaining({
        title: "King West 2BR",
        location: "201 Wellington W · 12 min to office",
      }),
      expect.objectContaining({
        title: "Yorkville 1BR",
        location: "55 Scollard · 8 min to office",
      }),
    ]));
  });
});
