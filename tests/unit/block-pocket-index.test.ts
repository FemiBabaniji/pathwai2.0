import { describe, expect, it } from "vitest";
import { buildAcceleratorBlockPocketIndex } from "@/lib/accelerator/block-pocket-index";
import { auditAcceleratorBlockPocketHierarchy, composeAcceleratorBlockPocketIndex } from "@/lib/accelerator/block-pocket-hierarchy";
import { buildBlockPocketMcpAuditResponse, buildBlockPocketMcpRouteResponse } from "@/lib/accelerator/block-pocket-mcp-primitives";
import { buildAcceleratorDocumentChunkPockets } from "@/lib/accelerator/block-pocket-source-context";
import { rankAcceleratorBlockPocketsForQuery, renderAcceleratorBlockPocketIndexLines } from "@/lib/accelerator/block-pocket-routing";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import {
  buildAcceleratorDocumentBlockStream,
  buildAcceleratorPortalBlockStreamPacket,
  mergeAcceleratorPortalBlockStreamMetadata,
} from "@/lib/accelerator/portal-block-stream";
import { buildPortalAssistantChunkSourceContext } from "@/lib/portal-ai/core/source-context";

function createDataPack(): AcceleratorDataPack {
  const questionnaireStream = buildAcceleratorPortalBlockStreamPacket({
    streamId: "questionnaire:q1:req1:submitted",
    streamKind: "questionnaire_response",
    portalId: "portal-1",
    tenantId: "tenant-1",
    source: "questionnaire",
    generatedAt: "2026-05-10T10:00:00.000Z",
    tokens: [{
      kind: "questionnaire_request_field",
      blockId: "runway",
      label: "Current runway",
      value: "18 months of runway",
      ref: "request.runway",
      metadata: {
        questionnaireId: "q1",
        requestId: "req1",
        blockKind: "request_field",
      },
    }],
  });
  const documentStream = buildAcceleratorDocumentBlockStream({
    portalId: "portal-1",
    tenantId: "tenant-1",
    action: "uploaded",
    fileName: "seed-deck.pdf",
    fileRef: "/documents/seed-deck.pdf",
    storagePath: "portals/portal-1/seed-deck.pdf",
    documentClassification: "pitch_deck",
    portalGroup: "pitch_investor",
    contentType: "application/pdf",
    contentHash: "hash-1",
    contextId: "context-1",
    generatedAt: "2026-05-12T10:00:00.000Z",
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
        label: "seed-deck.pdf",
        href: "/documents/seed-deck.pdf",
        kind: "deck",
        portalBlockStream: documentStream,
        portalBlockStreamVersion: documentStream.version,
      },
      resources: [],
    },
    fleet: { id: "tenant-1", slug: "portal-1", name: "BFN", cohort: null, program: null },
    branding: { tenantName: "BFN", accentColor: null, logoUrl: null },
    questionnaires: {
      drafts: [],
      responses: [{
        id: "response-1",
        requestId: "req1",
        questionnaireId: "q1",
        campaignId: null,
        submissionChannel: "portal",
        submittedAt: "2026-05-10T10:00:00.000Z",
        answers: {},
        customFieldAnswers: {},
        submittedByActorId: "founder-1",
        submittedByActorType: "founder",
        metadata: mergeAcceleratorPortalBlockStreamMetadata({}, questionnaireStream),
      }],
    },
    contextLedger: [],
    conflictMarkers: [],
  };
}

describe("accelerator block pocket index", () => {
  it("builds hierarchical pockets with time-aware query routing", () => {
    const index = buildAcceleratorBlockPocketIndex({ dataPack: createDataPack() });
    const runway = rankAcceleratorBlockPocketsForQuery(index, "runway").at(0);
    const latestDeck = rankAcceleratorBlockPocketsForQuery(index, "latest deck").at(0);
    const lines = renderAcceleratorBlockPocketIndexLines({ index, query: "latest deck", maxPockets: 2 });
    const audit = auditAcceleratorBlockPocketHierarchy(index);

    expect(index.pockets.map((pocket) => pocket.level)).toEqual(expect.arrayContaining(["community", "portal", "widget", "stream", "block"]));
    expect(audit.valid).toBe(true);
    expect(runway?.path).toEqual(["BFN", "Sora Health", "Questionnaires", "Questionnaire Response", "Current runway"]);
    expect(runway?.summary).toContain("18 months of runway");
    expect(latestDeck?.refs.fileRef).toBe("/documents/seed-deck.pdf");
    expect(lines[0]).toContain("time=2026-05-12 10:00");
  });

  it("latches indexed document chunks under the document widget pocket", () => {
    const dataPack = createDataPack();
    const sourceContext = buildPortalAssistantChunkSourceContext({
      matches: [{
        contextId: "context-1",
        chunkId: "chunk-7",
        matterId: null,
        personId: null,
        sourceDocumentId: null,
        label: "seed-deck.pdf",
        fileRef: "/documents/seed-deck.pdf",
        sourceKind: "pdf",
        portalGroup: "pitch_investor",
        documentClassification: "pitch_deck",
        contentOrigin: "upload",
        uploadedAt: "2026-05-12T10:00:00.000Z",
        actorType: "user",
        chunkIndex: 7,
        content: "Revenue grew 40 percent month over month.",
        similarity: 0.91,
      }],
    });
    const index = buildAcceleratorBlockPocketIndex({ dataPack });
    const pockets = buildAcceleratorDocumentChunkPockets({ dataPack, sourceContext });
    const routedIndex = composeAcceleratorBlockPocketIndex(index, pockets);
    const ranked = rankAcceleratorBlockPocketsForQuery(routedIndex, "latest revenue proof");
    const chunkPocket = pockets.find((pocket) => pocket.refs.contextId === "context-1");

    expect(auditAcceleratorBlockPocketHierarchy(routedIndex).valid).toBe(true);
    expect(chunkPocket?.path).toEqual(["BFN", "Sora Health", "Documents", "Indexed Document Chunks", "seed-deck.pdf chunk 7"]);
    expect(ranked[0]?.refs.contextId).toBe("context-1");
    expect(ranked[0]?.timeLabel).toBe("2026-05-12 10:00");
  });

  it("exposes MCP route and audit responses for adjacent servers", async () => {
    const dataPack = createDataPack();
    const route = await buildBlockPocketMcpRouteResponse({
      dataPack,
      query: "latest deck",
      maxPockets: 3,
    }, {
      allowInlineDataPack: true,
    });
    const audit = await buildBlockPocketMcpAuditResponse({ dataPack }, {
      allowInlineDataPack: true,
    });

    expect(route.lines[0]).toContain("time=2026-05-12 10:00");
    expect(route.pockets[0]?.refs.fileRef).toBe("/documents/seed-deck.pdf");
    expect(audit.validHierarchy).toBe(true);
    expect(audit.byLevel.block).toBeGreaterThan(0);
    expect(audit.missingParentCount).toBe(0);
  });

  it("rejects inline MCP data packs unless a local harness opts in", async () => {
    await expect(buildBlockPocketMcpRouteResponse({
      dataPack: createDataPack(),
      query: "latest deck",
    })).rejects.toThrow("server-side portal context loading");
  });

  it("flags hierarchy violations before AI routing consumes malformed pockets", () => {
    const index = buildAcceleratorBlockPocketIndex({ dataPack: createDataPack() });
    const missingParent = {
      ...index,
      pockets: index.pockets.map((pocket) => (
        pocket.level === "stream" ? { ...pocket, parentPocketId: null } : pocket
      )),
    };
    const badPath = {
      ...index,
      pockets: index.pockets.map((pocket) => (
        pocket.level === "block" ? { ...pocket, path: ["Detached block"] } : pocket
      )),
    };
    const missingParentAudit = auditAcceleratorBlockPocketHierarchy(missingParent);
    const badPathAudit = auditAcceleratorBlockPocketHierarchy(badPath);

    expect(missingParentAudit.valid).toBe(false);
    expect(missingParentAudit.issues.some((issue) => issue.kind === "missing_parent")).toBe(true);
    expect(badPathAudit.valid).toBe(false);
    expect(badPathAudit.issues.some((issue) => issue.kind === "path_mismatch")).toBe(true);
  });

  it("rejects oversized MCP routing requests at the schema boundary", async () => {
    await expect(Promise.resolve().then(() => buildBlockPocketMcpRouteResponse({
      dataPack: createDataPack(),
      query: "latest deck",
      maxPockets: 51,
    }))).rejects.toThrow();
  });
});
