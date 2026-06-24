import { describe, expect, it } from "vitest";
import { buildAcceleratorDataPack, mergeAcceleratorDataPack } from "@/lib/accelerator/packet/build-packet";
import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";
import { STARTUP_PORTFOLIO_TEMPLATE } from "@/lib/accelerator/templates";

const loadedTemplate: LoadedAcceleratorTemplate = {
  templateId: "template-1",
  versionId: "version-1",
  slug: "startup_portfolio",
  ref: "startup_portfolio",
  name: "Startup Portfolio",
  summary: "Startup portfolio page for incubator and accelerator tenants.",
  fleetId: "fleet-1",
  version: 1,
  draft: STARTUP_PORTFOLIO_TEMPLATE,
};

describe("accelerator packet", () => {
  it("normalizes missing optional founder/team/document fields without breaking", () => {
    const dataPack = buildAcceleratorDataPack({
      template: loadedTemplate,
      engagement: { name: "Pilot Stack", phase: "intake" },
      existingDataPack: {},
    });

    expect(dataPack.startup.name).toBe("Pilot Stack");
    expect(dataPack.team.advisors).toEqual([]);
    expect(dataPack.documents.resources).toEqual([]);
  });

  it("merges startup patches and dedupes resources", () => {
    const dataPack = mergeAcceleratorDataPack({
      startup: { name: "Pilot Stack" },
      documents: {
        resources: [
          { label: "Deck", kind: "deck", href: "https://example.com/deck" },
        ],
      },
    }, {
      startup: { oneLiner: "Portfolio intelligence for founders" },
      documents: {
        resources: [
          { label: "Deck", kind: "deck", href: "https://example.com/deck" },
          { label: "Demo", kind: "link", href: "https://example.com/demo" },
        ],
      },
    }, "Pilot Stack");

    expect(dataPack.startup.oneLiner).toBe("Portfolio intelligence for founders");
    expect(dataPack.documents.resources).toHaveLength(2);
  });

  it("preserves saved document metadata fields through packet normalization", () => {
    const dataPack = mergeAcceleratorDataPack({
      startup: { name: "Pilot Stack" },
    }, {
      documents: {
        deck: {
          label: "Investor deck",
          kind: "deck",
          href: "https://example.com/deck.pdf",
          portalGroup: "pitch_investor",
          contentOrigin: "upload",
          contentType: "application/pdf",
        },
        resources: [
          {
            label: "Pilot report",
            kind: "document",
            href: "https://example.com/pilot-report.pdf",
            portalGroup: "pilot_results",
            contentOrigin: "upload",
            contentType: "application/pdf",
          },
        ],
      },
    }, "Pilot Stack");

    expect(dataPack.documents.deck).toMatchObject({
      portalGroup: "pitch_investor",
      contentOrigin: "upload",
      contentType: "application/pdf",
    });
    expect(dataPack.documents.resources[0]).toMatchObject({
      portalGroup: "pilot_results",
      contentOrigin: "upload",
      contentType: "application/pdf",
    });
  });

  it("prevents Airtable re-ingestion from overwriting founder-managed fields after claim", () => {
    const dataPack = mergeAcceleratorDataPack({
      founder: {
        bio: "Founder-approved profile bio",
      },
      startup: {
        name: "Sora Health",
        oneLiner: "Founder-approved one-liner",
      },
      program: {
        cohort: "BFN Cohort Spring 2026",
        goals: ["Launch waitlist"],
      },
      networking: {
        supportAreas: ["Fundraising"],
      },
      documents: {
        resources: [
          { label: "Founder deck", kind: "deck", href: "https://example.com/founder-deck" },
        ],
      },
    }, {
      founder: {
        bio: "Airtable rewrite",
      },
      startup: {
        oneLiner: "Airtable rewrite",
      },
      program: {
        cohort: "BFN Cohort Fall 2026",
        goals: ["Replace founder goal"],
      },
      networking: {
        supportAreas: ["Legal"],
      },
      documents: {
        resources: [
          { label: "Airtable deck", kind: "deck", href: "https://example.com/airtable-deck" },
        ],
      },
    }, "Sora Health", {
      ownership: {
        source: "airtable_ingestion",
        founderClaimed: true,
      },
    });

    expect(dataPack.founder.bio).toBe("Founder-approved profile bio");
    expect(dataPack.startup.oneLiner).toBe("Founder-approved one-liner");
    expect(dataPack.program.cohort).toBe("BFN Cohort Fall 2026");
    expect(dataPack.program.goals).toEqual(["Launch waitlist"]);
    expect(dataPack.networking.supportAreas).toEqual(["Fundraising"]);
    expect(dataPack.documents.resources).toEqual([
      { label: "Founder deck", kind: "deck", href: "https://example.com/founder-deck", description: null },
    ]);
  });

  it("lets founder-owned portal edits update networking fields without changing cohort control", () => {
    const dataPack = mergeAcceleratorDataPack({
      founder: {
        bio: "Original bio",
      },
      startup: {
        name: "Sora Health",
      },
      program: {
        cohort: "BFN Cohort Spring 2026",
        goals: ["Launch waitlist"],
      },
      networking: {
        supportAreas: ["Fundraising"],
      },
    }, {
      founder: {
        bio: "Updated founder bio",
      },
      program: {
        cohort: "Ops-only cohort change",
        goals: ["First 50 subscribers"],
      },
      networking: {
        supportAreas: ["Brand partnerships"],
      },
    }, "Sora Health", {
      ownership: {
        source: "founder_portal_update",
        founderClaimed: true,
      },
    });

    expect(dataPack.founder.bio).toBe("Updated founder bio");
    expect(dataPack.program.cohort).toBe("BFN Cohort Spring 2026");
    expect(dataPack.program.goals).toEqual(["First 50 subscribers"]);
    expect(dataPack.networking.supportAreas).toEqual(["Brand partnerships"]);
  });

  it("normalizes low-signal placeholder values out of published founder packets", () => {
    const dataPack = mergeAcceleratorDataPack({}, {
      founder: {
        bio: "idkidkidk",
      },
      startup: {
        name: "Test",
        oneLiner: "bullshit",
      },
      networking: {
        supportAreas: ["test", "Fundraising"],
      },
    }, "Pilot Stack");

    expect(dataPack.founder.bio).toBeNull();
    expect(dataPack.startup.name).toBe("Pilot Stack");
    expect(dataPack.startup.oneLiner).toBeNull();
    expect(dataPack.networking.supportAreas).toEqual(["Fundraising"]);
  });

  it("preserves questionnaire drafts alongside latest responses when merging packet patches", () => {
    const dataPack = mergeAcceleratorDataPack({
      startup: { name: "Pilot Stack" },
      questionnaires: {
        drafts: [
          {
            requestId: "request-1",
            campaignId: "campaign-1",
            questionnaireId: "questionnaire-1",
            updatedAt: "2026-05-06T14:00:00.000Z",
            answers: {
              traction_update: "Signed two pilots.",
            },
          },
        ],
        responses: [
          {
            id: "response-1",
            requestId: "request-2",
            campaignId: "campaign-2",
            questionnaireId: "questionnaire-2",
            submissionChannel: "portal",
            submittedAt: "2026-05-05T09:00:00.000Z",
            answers: {
              traction_update: "Signed one pilot.",
            },
            customFieldAnswers: {},
            submittedByActorId: "user-1",
            submittedByActorType: "founder",
          },
        ],
      },
    }, {
      questionnaires: {
        drafts: [
          {
            requestId: "request-1",
            campaignId: "campaign-1",
            questionnaireId: "questionnaire-1",
            updatedAt: "2026-05-06T15:00:00.000Z",
            answers: {
              traction_update: "Signed three pilots.",
            },
          },
        ],
      },
    }, "Pilot Stack");

    expect(dataPack.questionnaires?.drafts).toEqual([
      {
        requestId: "request-1",
        campaignId: "campaign-1",
        questionnaireId: "questionnaire-1",
        updatedAt: "2026-05-06T15:00:00.000Z",
        answers: {
          traction_update: "Signed three pilots.",
        },
      },
    ]);
    expect(dataPack.questionnaires?.responses).toHaveLength(1);
    expect(dataPack.questionnaires?.responses[0]?.id).toBe("response-1");
  });
});
