import { describe, expect, it } from "vitest";
import { buildAcceleratorAssistantMemoryPacket, renderAcceleratorAssistantMemoryPacket } from "@/lib/accelerator/assistant/memory-context";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import { buildAcceleratorDocumentBlockStream } from "@/lib/accelerator/portal-block-stream";
import { createEmptyPortalAssistantSourceContext } from "@/lib/portal-ai/core/source-context";

function createDataPackWithDocumentBlockStream(): AcceleratorDataPack {
  const uploadedAt = "2026-05-06T12:10:00.000Z";
  const portalBlockStream = buildAcceleratorDocumentBlockStream({
    portalId: "portal-1",
    tenantId: "tenant-1",
    action: "uploaded",
    fileName: "sora-seed-deck.pdf",
    fileRef: "/api/t/portal/sora/founder-profile/document-access?path=deck.pdf",
    storagePath: "engagements/portal-1/documents/deck.pdf",
    documentClassification: "pitch_deck",
    portalGroup: "pitch_investor",
    contentType: "application/pdf",
    contentHash: "hash-1",
    contextId: "context-1",
    generatedAt: uploadedAt,
  });

  return {
    founder: {
      name: "Femi",
      role: "Founder",
      email: null,
      phone: null,
      bio: null,
      experience: [],
      education: [],
      location: null,
      link: null,
      imageUrl: null,
      identityGradientKey: null,
    },
    startup: {
      name: "Sora Health",
      companyName: null,
      oneLiner: null,
      overview: null,
      problem: null,
      solution: null,
      market: null,
      stage: null,
      location: null,
      founded: null,
      teamSize: null,
      website: null,
      demoUrl: null,
      logoUrl: null,
      vision: null,
      businessModel: null,
      industries: [],
      socialHandles: [],
      incorporated: null,
      externalFunding: null,
    },
    pitch: { summary: null, ask: null, deckSummary: null },
    traction: { summary: null, revenueStatus: null, metrics: [] },
    program: {
      cohort: null,
      goals: [],
      milestones: [],
      challenges: null,
      successDefinition: null,
      expectations: null,
    },
    networking: {
      openTo: [],
      supportAreas: [],
      supportQuestions: [],
      biggestHurdle: null,
      mentorExpertise: [],
      learningPreference: null,
      resourceGaps: null,
      strengths: [],
      growthAreas: [],
      expertiseOffered: [],
      peerTopics: [],
      giveHelpStyle: null,
      qualitiesSought: [],
      qualitiesContext: null,
      workingStyle: null,
      personalDevelopmentGoals: [],
      feedbackApproach: null,
      currentTools: [],
    },
    team: { founders: [], members: [], advisors: [] },
    documents: {
      deck: {
        label: "sora-seed-deck.pdf",
        href: "/api/t/portal/sora/founder-profile/document-access?path=deck.pdf",
        kind: "deck",
        uploadedAt,
        portalBlockStreamVersion: portalBlockStream.version,
        portalBlockStream,
      },
      resources: [],
    },
    fleet: { id: null, slug: null, name: null, cohort: null, program: null },
    branding: { tenantName: null, accentColor: null, logoUrl: null },
    questionnaires: { drafts: [], responses: [] },
    contextLedger: [],
    conflictMarkers: [],
  };
}

describe("accelerator assistant memory block streams", () => {
  it("exposes document workspace block streams to the assistant context", () => {
    const packet = buildAcceleratorAssistantMemoryPacket({
      dataPack: createDataPackWithDocumentBlockStream(),
      sourceContext: createEmptyPortalAssistantSourceContext(),
    });

    const rendered = renderAcceleratorAssistantMemoryPacket(packet);

    expect(packet.primitives.map((primitive) => primitive.kind)).toEqual(expect.arrayContaining([
      "block_pocket_index",
      "document_workspace",
    ]));
    expect(rendered).toContain("Document workspace block memory");
    expect(rendered).toContain("Block pocket routing index");
    expect(rendered).toContain("time=2026-05-06 12:10");
    expect(rendered).toContain("sora-seed-deck.pdf: document_ingestion v1 head");
    expect(rendered).toContain("document_asset: sora-seed-deck.pdf - uploaded");
  });
});
