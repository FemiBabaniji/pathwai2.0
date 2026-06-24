import { describe, expect, it } from "vitest";
import { buildHospitalityIntakeContext } from "@/lib/hospitality/intake-context";
import { getHospitalityTemplate } from "@/lib/hospitality/templates";

function buildDraft(slug: "corporate" | "owner" | "immigration") {
  const template = getHospitalityTemplate(slug);
  if (!template) {
    throw new Error(`${slug} template not found`);
  }

  return {
    template,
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

describe("hospitality intake context", () => {
  it("normalizes intake data, records provenance, and plans async n8n enrichment without blocking room creation", () => {
    const { draft } = buildDraft("corporate");

    const context = buildHospitalityIntakeContext({
      templateRef: "hospitality-corporate-v1",
      templateSlug: "corporate",
      draft,
      seedData: {
        company: "  Meridian Labs  ",
        contact_name: " Maya Patel ",
        contact_email: "MAYA@MERIDIANLABS.EXAMPLE ",
        markets: "toronto; MIAMI",
        volume: "15+/year",
        budget_band: " $3-6k per stay ",
        timeline: "2026-06-01",
        special_requirements: " downtown walk-to-work inventory ",
      },
    });

    expect(context.seedData).toMatchObject({
      company: "Meridian Labs",
      contact_name: "Maya Patel",
      contact_email: "maya@meridianlabs.example",
      markets: ["Toronto", "Miami"],
      volume: 15,
      budget_band: "$3-6k per stay",
      timeline: "June 1, 2026",
      special_requirements: "downtown walk-to-work inventory",
    });

    expect(context.normalized).toMatchObject({
      clientName: "Meridian Labs",
      contactName: "Maya Patel",
      contactEmail: "maya@meridianlabs.example",
      primaryMarket: "Toronto",
      markets: ["Toronto", "Miami"],
      volumeValue: 15,
      volumeBand: "10-24 stays / year",
      budgetBand: "$3-6k per stay",
      timelineLabel: "June 1, 2026",
    });

    expect(context.enrichments.deterministic).toMatchObject({
      requestSummary: expect.stringContaining("Meridian Labs submitted a new corporate housing request"),
      marketSummary: "Toronto, Miami",
      readinessSummary: expect.stringContaining("Maya Patel"),
    });

    expect(context.enrichments.n8n).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "inventory_match",
        orchestrator: "n8n",
        workflowKey: "hospitality_inventory_match",
        status: "pending",
      }),
      expect.objectContaining({
        kind: "company_profile",
        orchestrator: "n8n",
        workflowKey: "hospitality_company_profile",
        status: "pending",
      }),
      expect.objectContaining({
        kind: "stakeholder_brief",
        orchestrator: "n8n",
        workflowKey: "hospitality_stakeholder_brief",
        status: "pending",
      }),
    ]));

    expect(context.provenance).toEqual(expect.arrayContaining([
      expect.objectContaining({
        field: "contactEmail",
        source: "deterministic_normalizer",
        derivedFrom: ["contact_email"],
      }),
      expect.objectContaining({
        field: "volumeBand",
        source: "deterministic_normalizer",
        derivedFrom: ["volume"],
      }),
      expect.objectContaining({
        field: "requestSummary",
        source: "deterministic_normalizer",
      }),
    ]));
  });

  it("plans owner enrichments and derives owner identity from the intake payload", () => {
    const { draft } = buildDraft("owner");

    const context = buildHospitalityIntakeContext({
      templateRef: "hospitality-owner-v1",
      templateSlug: "owner",
      draft,
      seedData: {
        owner_name: " Sofia Ramirez ",
        owner_email: "SOFIA@EXAMPLE.COM ",
        property_address: " 123 Front St W, Toronto ",
        unit_size: "2 bed",
        furnishings: "Fully furnished",
        target_yield: "4200",
        exclusivity: "Open to exclusivity",
      },
    });

    expect(context.normalized).toMatchObject({
      clientName: "Sofia Ramirez",
      contactName: "Sofia Ramirez",
      contactEmail: "sofia@example.com",
    });

    expect(context.enrichments.deterministic).toMatchObject({
      requestSummary: expect.stringContaining("owner inquiry"),
      readinessSummary: expect.stringContaining("Sofia Ramirez"),
    });

    expect(context.enrichments.n8n).toEqual(expect.arrayContaining([
      expect.objectContaining({
        workflowKey: "hospitality_inventory_match",
        sourceLabel: "MLS",
        status: "pending",
      }),
      expect.objectContaining({
        workflowKey: "hospitality_company_profile",
        sourceLabel: "AirDNA comps",
        status: "pending",
      }),
      expect.objectContaining({
        workflowKey: "hospitality_stakeholder_brief",
        sourceLabel: "Strata data",
        status: "pending",
      }),
    ]));
  });

  it("plans immigration enrichments and derives client identity from the intake payload", () => {
    const { draft } = buildDraft("immigration");

    const context = buildHospitalityIntakeContext({
      templateRef: "global-bridge-immigration-v1",
      templateSlug: "immigration",
      draft,
      seedData: {
        client_name: " Northline Capital ",
        client_email: "TEAM@NORTHLINE.EXAMPLE ",
        matter_type: "Study Permit",
        target_pathway: "Student Direct Stream",
        country_of_residence: "Nigeria",
        deadline_label: "2026-09-30",
      },
    });

    expect(context.normalized).toMatchObject({
      clientName: "Northline Capital",
      contactName: "Northline Capital",
      contactEmail: "team@northline.example",
    });

    expect(context.enrichments.deterministic).toMatchObject({
      requestSummary: expect.stringContaining("new immigration matter"),
    });

    expect(context.enrichments.n8n).toEqual(expect.arrayContaining([
      expect.objectContaining({
        workflowKey: "immigration_eligibility_review",
        sourceLabel: "Eligibility review",
        status: "pending",
      }),
      expect.objectContaining({
        workflowKey: "immigration_document_checklist",
        sourceLabel: "Document checklist builder",
        status: "pending",
      }),
      expect.objectContaining({
        workflowKey: "immigration_ircc_correspondence_review",
        sourceLabel: "IRCC correspondence review",
        status: "pending",
      }),
    ]));
  });
});
