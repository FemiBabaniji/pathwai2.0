import { describe, expect, it } from "vitest";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";
import {
  buildAskRetrievalQuery,
  resolveAskIntent,
  searchAskRetrievalIndex,
} from "@/lib/accelerator/ask";
import { buildStaleProfileSignals } from "@/lib/accelerator/background-jobs/stale-profile-signals";
import type { AcceleratorMentorRecord } from "@/lib/accelerator/mentors";
import { buildOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type { AcceleratorRecordAggregateSnapshot } from "@/lib/accelerator/records/types";
import {
  buildComplementaryFounderTenantIndexFixture,
  buildMultiFounderTenantIndexFixture,
  buildTenantMentorFixtureSet,
} from "./tenant-controller-capabilities.fixtures";

function buildMentorRecords(): AcceleratorMentorRecord[] {
  return buildTenantMentorFixtureSet().map((mentor, index) => ({
    id: mentor.mentorId,
    tenantId: mentor.tenantId,
    name: mentor.mentorName,
    headline: mentor.headline,
    email: `${mentor.mentorId}@example.com`,
    linkedinUrl: `https://linkedin.com/in/${mentor.mentorId}`,
    industries: [...mentor.industries],
    expertise: [...mentor.expertise],
    strengths: [...mentor.strengths],
    topics: [...mentor.topics],
    compatibleStages: [...mentor.compatibleStages],
    availability: mentor.availability,
    capacity: mentor.capacity,
    notes: index === 0 ? "Warm intro friendly." : null,
    createdBy: "operator-1",
    updatedBy: "operator-1",
    createdAt: "2026-05-04T12:00:00.000Z",
    updatedAt: "2026-05-04T12:00:00.000Z",
  }));
}

function buildSnapshot(kind: "stale" | "matches" = "matches") {
  const index = kind === "stale"
    ? buildMultiFounderTenantIndexFixture()
    : buildComplementaryFounderTenantIndexFixture();
  return buildOperatorWorkspaceSnapshot({
    index,
    now: new Date("2026-09-20T12:00:00.000Z"),
    staleSignals: buildStaleProfileSignals({
      index,
      now: new Date("2026-09-20T12:00:00.000Z"),
    }),
    mentors: buildMentorRecords(),
    portals: index.records.map((record) => ({
      id: record.portalId,
      slug: record.portalSlug,
      name: record.startupName,
      updatedAt: record.updatedAt,
      portalState: null,
    })),
    events: [],
  });
}

describe("accelerator ask retrieval", () => {
  it("classifies broad operator matchmaking questions before retrieval", () => {
    const snapshot = buildSnapshot("matches");
    const resolution = resolveAskIntent({
      queryText: "Which members should meet?",
      snapshot,
    });
    const query = buildAskRetrievalQuery({
      snapshot,
      resolution,
    });

    expect(query.questionClass).toBe("matchmaking");
    expect(query.relationshipKind).toBe("founder_intro");
    expect(query.requestedOutcome).toContain("introductions");
  });

  it("retrieves relationship candidates for broad founder introduction questions", () => {
    const snapshot = buildSnapshot("matches");
    const resolution = resolveAskIntent({
      queryText: "Which members should meet?",
      snapshot,
    });

    const retrieval = searchAskRetrievalIndex({
      snapshot,
      resolution,
    });

    expect(retrieval.diagnostics.questionClass).toBe("matchmaking");
    expect(retrieval.bundle.relationshipCandidates.length).toBeGreaterThan(0);
    expect(retrieval.diagnostics.minimumEvidenceSatisfied).toBe(true);
    expect(retrieval.bundle.relationshipCandidates[0]?.id).toContain("portal-ember");
    expect(retrieval.bundle.relationshipCandidates[0]?.id).toContain("portal-harbor");
  });

  it("anchors named founder retrieval on the founder profile before expansions", () => {
    const snapshot = buildSnapshot("matches");
    const resolution = resolveAskIntent({
      queryText: "How is Ember Finance fundraising right now?",
      snapshot,
    });

    const retrieval = searchAskRetrievalIndex({
      snapshot,
      resolution,
    });

    expect(retrieval.query.questionClass).toBe("status_lookup");
    expect(retrieval.refs[0]?.id).toBe("founder:portal-ember");
    expect(retrieval.refs[0]?.kind).toBe("data_pack");
    expect(retrieval.refs[0]?.href).toBe("/t/portal/ember-finance");
    expect(retrieval.bundle.entityCandidates[0]?.entityId).toBe("portal-ember");
  });

  it("falls back to the published runtime context when the canonical record sync is stale", () => {
    const baseIndex = buildComplementaryFounderTenantIndexFixture();
    const index = {
      ...baseIndex,
      records: baseIndex.records.map((record) => (
        record.portalId === "portal-ember"
          ? {
              ...record,
              updatedAt: "2026-09-20T11:59:45.000Z",
              rawDataPack: buildBfnSamplePortalDataPack(),
            }
          : record
      )),
    };
    const recordSnapshot = {
      tenantId: "tenant-1",
      portalId: "portal-ember",
      portalSlug: "ember-finance",
      portalName: "Ember Finance",
      link: null,
      founder: {
        id: "founder-ember",
        displayName: "Ember Finance Founder",
        email: "ember@example.com",
        lastActivityAt: "2026-09-20T11:59:45.000Z",
        current: {
          schemaVersion: 1,
          currentJson: {
            identity: {
              name: "Ember Finance Founder",
            },
          },
          updatedAt: "2026-09-20T11:58:30.000Z",
        },
      },
      venture: {
        id: "venture-ember",
        displayName: "Ember Finance",
        website: "https://ember.example",
        lastActivityAt: "2026-09-20T11:59:45.000Z",
        current: {
          schemaVersion: 1,
          currentJson: {
            venture: {
              startupName: "Ember Finance",
              stage: "Seed",
            },
          },
          updatedAt: "2026-09-20T11:58:30.000Z",
        },
      },
      program: null,
      relationship: null,
      evidence: [],
      acceptedMutations: [],
      latestAppliedFieldSources: {
        "venture.stage": {
          mutationSource: "portal_profile_update",
          appliedAt: "2026-09-20T11:58:30.000Z",
          verificationStatus: "unverified",
        },
      },
      proposals: [],
      crawlSources: [],
    } satisfies AcceleratorRecordAggregateSnapshot;
    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-09-20T12:00:00.000Z"),
      staleSignals: buildStaleProfileSignals({
        index,
        now: new Date("2026-09-20T12:00:00.000Z"),
      }),
      mentors: buildMentorRecords(),
      portals: index.records.map((record) => ({
        id: record.portalId,
        slug: record.portalSlug,
        name: record.startupName,
        updatedAt: record.updatedAt,
        portalState: null,
      })),
      recordSnapshotsByPortalId: new Map([
        ["portal-ember", recordSnapshot],
      ]),
      events: [],
    });
    const resolution = resolveAskIntent({
      queryText: "Load Ember canonical profile.",
      snapshot,
    });

    const retrieval = searchAskRetrievalIndex({
      snapshot,
      resolution,
      docIds: ["records:portal-ember"],
      kinds: ["founder_profile"],
    });
    const recordDoc = retrieval.bundle.docs.find((doc) => doc.docId === "records:portal-ember");

    expect(recordDoc?.canonicalText).toContain("Canon last synced: 2026-09-20T11:58Z; portal state last updated: 2026-09-20T11:59Z");
    expect(recordDoc?.canonicalText).toContain("⚠ Canon stale by 75s; reading published runtime directly.");
    expect(recordDoc?.canonicalText).toContain("[Founder]");
  });

  it("retrieves questionnaire answers and processed pitch deck evidence for named founder questions", () => {
    const index = buildComplementaryFounderTenantIndexFixture();
    const recordSnapshot = {
      tenantId: "tenant-1",
      portalId: "portal-ember",
      portalSlug: "ember-finance",
      portalName: "Ember Finance",
      link: null,
      founder: {
        id: "founder-ember",
        displayName: "Ember Finance Founder",
        email: "ember@example.com",
        lastActivityAt: "2026-09-20T11:59:45.000Z",
        current: {
          schemaVersion: 1,
          currentJson: {
            identity: {
              name: "Ember Finance Founder",
            },
          },
          updatedAt: "2026-09-20T11:58:30.000Z",
        },
      },
      venture: {
        id: "venture-ember",
        displayName: "Ember Finance",
        website: "https://ember.example",
        lastActivityAt: "2026-09-20T11:59:45.000Z",
        current: {
          schemaVersion: 1,
          currentJson: {
            venture: {
              startupName: "Ember Finance",
              stage: "Seed",
            },
          },
          updatedAt: "2026-09-20T11:58:30.000Z",
        },
      },
      program: null,
      relationship: null,
      evidence: [
        {
          id: "evidence-questionnaire",
          tenantId: "tenant-1",
          portalId: "portal-ember",
          founderId: "founder-ember",
          ventureId: "venture-ember",
          sourceKind: "questionnaire_submission",
          externalSourceId: "response-1",
          sourceLabel: "Quarterly founder check-in",
          sourceUrl: null,
          fileRef: null,
          summary: "Founder completed Quarterly founder check-in.",
          contentText: [
            "Request: Quarterly founder check-in",
            "Questionnaire: Quarterly founder check-in",
            "Question: What changed in traction?",
            "Answer: ARR reached $220k and we signed two new pilots.",
            "Question: Who do you want to meet?",
            "Answer: Clinic operators",
          ].join("\n"),
          actorId: "founder-ember",
          actorType: "user",
          deterministic: true,
          metadataJson: {},
          processedAt: "2026-09-18T10:00:00.000Z",
          createdAt: "2026-09-18T10:00:00.000Z",
        },
        {
          id: "evidence-deck",
          tenantId: "tenant-1",
          portalId: "portal-ember",
          founderId: "founder-ember",
          ventureId: "venture-ember",
          sourceKind: "document_context",
          externalSourceId: "document-context-1",
          sourceLabel: "Ember Finance pitch deck",
          sourceUrl: null,
          fileRef: "https://example.com/ember-deck.pdf",
          summary: "Processed pitch deck for Ember Finance.",
          contentText: [
            "Slide 6: ARR reached $220k.",
            "Slide 7: Clinic retention improved to 91% after the onboarding redesign.",
            "Slide 10: Raising $1.5M to expand provider partnerships.",
          ].join("\n"),
          actorId: "founder-ember",
          actorType: "user",
          deterministic: true,
          metadataJson: {},
          processedAt: "2026-09-19T09:00:00.000Z",
          createdAt: "2026-09-19T09:00:00.000Z",
        },
      ],
      acceptedMutations: [],
      latestAppliedFieldSources: {},
      proposals: [],
      crawlSources: [],
    } satisfies AcceleratorRecordAggregateSnapshot;
    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-09-20T12:00:00.000Z"),
      staleSignals: buildStaleProfileSignals({
        index,
        now: new Date("2026-09-20T12:00:00.000Z"),
      }),
      mentors: buildMentorRecords(),
      portals: index.records.map((record) => ({
        id: record.portalId,
        slug: record.portalSlug,
        name: record.startupName,
        updatedAt: record.updatedAt,
        portalState: null,
      })),
      recordSnapshotsByPortalId: new Map([
        ["portal-ember", recordSnapshot],
      ]),
      events: [],
    });

    const questionnaireResolution = resolveAskIntent({
      queryText: "What did Ember Finance say in the quarterly founder check-in about traction?",
      snapshot,
    });
    const questionnaireRetrieval = searchAskRetrievalIndex({
      snapshot,
      resolution: questionnaireResolution,
    });

    expect(questionnaireRetrieval.bundle.docs.some((doc) => doc.docId === "records_evidence:portal-ember:evidence-questionnaire")).toBe(true);
    expect(questionnaireRetrieval.refs.some((ref) => ref.id === "records_evidence:portal-ember:evidence-questionnaire")).toBe(true);

    const deckResolution = resolveAskIntent({
      queryText: "What does Ember Finance's pitch deck say about retention?",
      snapshot,
    });
    const deckRetrieval = searchAskRetrievalIndex({
      snapshot,
      resolution: deckResolution,
    });

    expect(deckRetrieval.bundle.docs.some((doc) => doc.docId === "records_evidence:portal-ember:evidence-deck")).toBe(true);
    expect(deckRetrieval.refs.some((ref) => ref.id === "records_evidence:portal-ember:evidence-deck")).toBe(true);
  });

  it("uses help-needed signals instead of generic text matches for stale-profile scans", () => {
    const snapshot = buildSnapshot("stale");
    const resolution = resolveAskIntent({
      queryText: "Which founders have stale profiles right now?",
      snapshot,
    });

    const retrieval = searchAskRetrievalIndex({
      snapshot,
      resolution,
    });

    expect(retrieval.query.questionClass).toBe("help_needed");
    expect(retrieval.diagnostics.minimumEvidenceSatisfied).toBe(true);
    expect(retrieval.bundle.docs.some((doc) => (
      doc.kind === "founder_need" || doc.kind === "founder_activity" || doc.kind === "founder_change"
    ))).toBe(true);
  });
});
