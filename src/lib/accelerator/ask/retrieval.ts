import type {
  OperatorWorkspaceFounderDetail,
  OperatorWorkspaceMentor,
  OperatorWorkspaceMentorAssignment,
  OperatorWorkspaceSnapshot,
} from "@/lib/accelerator/operator-workspace";
import {
  buildAcceleratorRecordCanonicalAiContext,
  buildAcceleratorRecordCanonicalSummary,
} from "@/lib/accelerator/records/service";
import { buildAcceleratorPortfolioPacketContext } from "@/lib/accelerator/assistant/portfolio-assistant-packet-context";
import { buildAskRuntimeFreshness } from "./runtime-freshness";
import type {
  AskCitationRef,
  AskEvidenceBundle,
  AskFallbackEvidenceRef,
  AskIntentResolution,
  AskRelationshipCandidate,
  AskRetrievalCandidate,
  AskRetrievalDiagnostics,
  AskRetrievalDoc,
  AskRetrievalFacetSet,
  AskRetrievalQuery,
} from "./types";
import {
  buildFounderPortalHref,
} from "./links";

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "for",
  "from",
  "how",
  "i",
  "in",
  "is",
  "it",
  "me",
  "my",
  "of",
  "on",
  "or",
  "our",
  "should",
  "someone",
  "that",
  "the",
  "their",
  "them",
  "they",
  "to",
  "we",
  "what",
  "which",
  "who",
  "with",
]);

const QUERY_EXPANSIONS: Record<string, string[]> = {
  advisor: ["mentor", "mentorship", "guidance"],
  brand: ["branding", "marketing", "storytelling", "pr"],
  campaign: ["outreach", "segment", "targeting", "nudge"],
  cluster: ["theme", "pattern", "common", "emerging"],
  connect: ["intro", "meet", "relationship"],
  founder: ["founders", "member", "members"],
  founders: ["founder", "member", "members"],
  fundraising: ["capital", "investor", "pricing"],
  help: ["support", "blocker", "stale", "needs"],
  hiring: ["talent", "recruiting"],
  intro: ["connect", "meet", "relationship"],
  match: ["connect", "fit", "relationship"],
  meet: ["intro", "connect", "relationship"],
  member: ["founder", "peer"],
  members: ["founder", "peers"],
  mentor: ["advisor", "mentorship", "guidance"],
  pricing: ["revenue", "gtm", "go to market"],
  recency: ["recent", "changed", "activity"],
  stale: ["inactive", "outdated", "silent"],
  theme: ["cluster", "pattern", "emerging"],
};

type AskRetrievalIndex = {
  snapshot: OperatorWorkspaceSnapshot;
  docs: readonly AskRetrievalDoc[];
  docsById: ReadonlyMap<string, AskRetrievalDoc>;
  docsByEntityKey: ReadonlyMap<string, readonly AskRetrievalDoc[]>;
  founderDetailsByPortalId: ReadonlyMap<string, OperatorWorkspaceFounderDetail>;
  mentorsById: ReadonlyMap<string, OperatorWorkspaceMentor>;
  mentorAssignmentsByMentorId: ReadonlyMap<string, readonly OperatorWorkspaceMentorAssignment[]>;
  cohortLabels: readonly string[];
  stageLabels: readonly string[];
  industries: readonly string[];
  locations: readonly string[];
};

type ScoredDoc = {
  doc: AskRetrievalDoc;
  score: number;
  reasons: readonly string[];
};

function normalizeText(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function slugify(value: string) {
  const normalized = normalizeText(value).replace(/\s+/g, "-");
  return normalized.length > 0 ? normalized : "item";
}

function stemToken(token: string) {
  if (token.length <= 4) return token;
  return token.replace(/(ing|ers|ies|ied|ed|es|s)$/g, "").trim();
}

function tokenize(value: string) {
  return normalizeText(value)
    .split(/\s+/g)
    .map((token) => stemToken(token))
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function uniqueStrings(values: readonly string[]) {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const key = value.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(value.trim());
  }
  return result;
}

function expandQueryTokens(query: string) {
  const baseTokens = tokenize(query);
  const expanded = [...baseTokens];
  for (const token of baseTokens) {
    for (const variant of QUERY_EXPANSIONS[token] ?? []) {
      expanded.push(...tokenize(variant));
    }
  }
  return uniqueStrings(expanded);
}

function buildSemanticTokenSet(value: string | readonly string[]) {
  const tokens = new Set<string>();
  const entries = Array.isArray(value) ? value : [value];
  for (const entry of entries) {
    for (const token of tokenize(entry)) {
      tokens.add(token);
      for (const variant of QUERY_EXPANSIONS[token] ?? []) {
        for (const expanded of tokenize(variant)) {
          tokens.add(expanded);
        }
      }
    }
  }
  return tokens;
}

function readDateValue(value: string | null | undefined) {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatDate(value: string | null | undefined) {
  if (!value) return "Unknown";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function countByLabel(values: readonly string[]) {
  const counts = new Map<string, number>();
  for (const value of values) {
    const trimmed = value.trim();
    if (!trimmed) continue;
    counts.set(trimmed, (counts.get(trimmed) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label));
}

function buildFounderCitation(args: {
  snapshot: OperatorWorkspaceSnapshot;
  detail: OperatorWorkspaceFounderDetail;
  summary: string;
  kind?: AskCitationRef["kind"];
  href?: string | null;
  title?: string;
}) {
  return {
    id: `${args.kind ?? "founder"}:${args.detail.portalId}`,
    kind: args.kind ?? "founder",
    title: args.title ?? args.detail.startupName,
    summary: args.summary,
    href: args.href ?? buildFounderPortalHref(args.snapshot, args.detail.portalId),
    portalId: args.detail.portalId,
    mentorId: null,
  } satisfies AskCitationRef;
}

function docEntityKey(doc: AskRetrievalDoc) {
  return `${doc.entityType}:${doc.entityId}`;
}

function buildFounderProfileDoc(snapshot: OperatorWorkspaceSnapshot, detail: OperatorWorkspaceFounderDetail): AskRetrievalDoc {
  const record = detail.record;
  const summary = [
    detail.founderName ? `${detail.startupName} (${detail.founderName})` : detail.startupName,
    record.cohort ?? "Cohort unspecified",
    detail.stage ?? "Stage unknown",
    detail.headline,
    `Last activity ${formatDate(record.lastActivityAt)}`,
  ].filter(Boolean).join(" · ");

  return {
    docId: `founder:${detail.portalId}`,
    kind: "founder_profile",
    entityType: "founder",
    entityId: detail.portalId,
    relatedPortalIds: [detail.portalId],
    relatedMentorIds: detail.mentorAssignments.map((assignment) => assignment.mentorId),
    cohortLabels: record.cohort ? [record.cohort] : [],
    stageLabels: detail.stage ? [detail.stage] : [],
    industries: [...record.industries],
    locations: detail.founderLocation ? [detail.founderLocation] : [],
    title: detail.startupName,
    summary,
    canonicalText: [
      detail.startupName,
      detail.founderName,
      detail.headline,
      detail.founderBio,
      detail.stage,
      detail.founderLocation,
      record.cohort,
      ...record.industries,
      ...record.supportAreas,
      ...record.supportQuestions,
      ...record.expertiseOffered,
      ...record.peerTopics,
      ...record.goals,
    ].filter(Boolean).join(". "),
    freshnessAt: record.lastActivityAt ?? record.updatedAt ?? null,
    evidenceStrength: 0.64,
    citation: buildFounderCitation({
      snapshot,
      detail,
      summary,
      kind: "data_pack",
      title: `${detail.startupName} data pack`,
    }),
  };
}

function buildFounderNeedDoc(snapshot: OperatorWorkspaceSnapshot, detail: OperatorWorkspaceFounderDetail): AskRetrievalDoc | null {
  const needSignals = uniqueStrings([
    ...detail.record.supportAreas,
    ...detail.record.supportQuestions,
    ...detail.record.growthAreas,
    ...detail.attentionReasons.map((reason) => reason.summary),
  ]);
  if (needSignals.length === 0) return null;

  const summary = [
    detail.record.cohort ?? "Cohort unspecified",
    needSignals.slice(0, 3).join(" / "),
    detail.attentionReasons[0]?.summary ?? null,
  ].filter(Boolean).join(" · ");

  return {
    docId: `need:${detail.portalId}`,
    kind: "founder_need",
    entityType: "founder",
    entityId: detail.portalId,
    relatedPortalIds: [detail.portalId],
    relatedMentorIds: detail.mentorMatches.slice(0, 3).map((match) => match.mentorId),
    cohortLabels: detail.record.cohort ? [detail.record.cohort] : [],
    stageLabels: detail.stage ? [detail.stage] : [],
    industries: [...detail.record.industries],
    locations: detail.founderLocation ? [detail.founderLocation] : [],
    title: `${detail.startupName} needs support`,
    summary,
    canonicalText: [
      detail.startupName,
      "needs support with",
      ...detail.record.supportAreas,
      ...detail.record.supportQuestions,
      ...detail.record.growthAreas,
      ...detail.record.goals,
      ...detail.attentionReasons.map((reason) => reason.summary),
      ...detail.record.openTo,
    ].filter(Boolean).join(". "),
    freshnessAt: detail.record.lastActivityAt ?? detail.record.updatedAt ?? null,
    evidenceStrength: detail.attentionReasons.some((reason) => reason.severity === "high") ? 0.86 : 0.74,
    citation: buildFounderCitation({
      snapshot,
      detail,
      summary,
    }),
  };
}

function buildAcceleratorRecordProfileDoc(snapshot: OperatorWorkspaceSnapshot, detail: OperatorWorkspaceFounderDetail): AskRetrievalDoc | null {
  if (!detail.recordSnapshot) return null;
  const summary = buildAcceleratorRecordCanonicalSummary(detail.recordSnapshot);
  const canonicalContext = buildAcceleratorRecordCanonicalAiContext(detail.recordSnapshot);
  const freshness = buildAskRuntimeFreshness({
    canonSyncedAt: canonicalContext.canonSyncedAt,
    portalStateUpdatedAt: detail.record.updatedAt ?? null,
    now: snapshot.generatedAt ? new Date(snapshot.generatedAt) : undefined,
  });
  const publishedRuntimeContext = freshness.shouldFallbackToPublishedRuntime && detail.record.rawDataPack
    ? buildAcceleratorPortfolioPacketContext(detail.record.rawDataPack, {
        includeLedger: false,
      })
    : "";
  const promptBody = publishedRuntimeContext || canonicalContext.summaryText;
  if (!promptBody) return null;

  return {
    docId: `records:${detail.portalId}`,
    kind: "founder_profile",
    entityType: "founder",
    entityId: detail.portalId,
    relatedPortalIds: [detail.portalId],
    relatedMentorIds: detail.mentorAssignments.map((assignment) => assignment.mentorId),
    cohortLabels: detail.record.cohort ? [detail.record.cohort] : [],
    stageLabels: detail.stage ? [detail.stage] : [],
    industries: [...detail.record.industries],
    locations: detail.founderLocation ? [detail.founderLocation] : [],
    title: `${detail.startupName} canonical profile`,
    summary: (summary || `${detail.startupName} published founder profile`).split("\n").slice(0, 3).join(" · "),
    canonicalText: [
      freshness.contextLine,
      freshness.fallbackLine,
      promptBody,
    ].filter(Boolean).join("\n"),
    freshnessAt: detail.recordSnapshot.founder?.current?.updatedAt
      ?? detail.recordSnapshot.venture?.current?.updatedAt
      ?? detail.record.updatedAt
      ?? null,
    evidenceStrength: 0.88,
    citation: buildFounderCitation({
      snapshot,
      detail,
      summary: "Records canonical profile",
      kind: "data_pack",
      title: `${detail.startupName} canonical profile`,
    }),
  };
}

function buildAcceleratorRecordEvidenceDocs(snapshot: OperatorWorkspaceSnapshot, detail: OperatorWorkspaceFounderDetail) {
  return (detail.recordSnapshot?.evidence ?? [])
    .slice(0, 4)
    .map((evidence, index) => ({
      docId: `records_evidence:${detail.portalId}:${evidence.id}`,
      kind: "founder_activity",
      entityType: "founder",
      entityId: detail.portalId,
      relatedPortalIds: [detail.portalId],
      relatedMentorIds: detail.mentorAssignments.map((assignment) => assignment.mentorId),
      cohortLabels: detail.record.cohort ? [detail.record.cohort] : [],
      stageLabels: detail.stage ? [detail.stage] : [],
      industries: [...detail.record.industries],
      locations: detail.founderLocation ? [detail.founderLocation] : [],
      title: evidence.summary ?? evidence.sourceLabel ?? `${detail.startupName} evidence ${index + 1}`,
      summary: `${evidence.sourceKind} · ${formatDate(evidence.createdAt)} · ${(evidence.summary ?? evidence.sourceLabel ?? "Founder evidence").slice(0, 120)}`,
      canonicalText: [
        detail.startupName,
        evidence.summary,
        evidence.sourceLabel,
        evidence.contentText,
        evidence.sourceUrl,
        evidence.fileRef,
      ].filter(Boolean).join(". "),
      freshnessAt: evidence.createdAt ?? detail.record.updatedAt ?? null,
      evidenceStrength: evidence.deterministic ? 0.84 : 0.74,
      citation: {
        id: `records_evidence:${detail.portalId}:${evidence.id}`,
        kind: "document",
        title: evidence.sourceLabel ?? evidence.summary ?? `${detail.startupName} document`,
        summary: `${evidence.sourceKind} · ${formatDate(evidence.createdAt)} · ${(evidence.summary ?? evidence.sourceLabel ?? "Founder document").slice(0, 120)}`,
        href: buildFounderPortalHref(snapshot, detail.portalId, "documents")
          ?? buildFounderPortalHref(snapshot, detail.portalId),
        portalId: detail.portalId,
        mentorId: null,
      } satisfies AskCitationRef,
    } satisfies AskRetrievalDoc));
}

function buildAcceleratorRecordProposalDocs(snapshot: OperatorWorkspaceSnapshot, detail: OperatorWorkspaceFounderDetail) {
  return (detail.recordSnapshot?.proposals ?? [])
    .filter((proposal) => proposal.proposalStatus === "proposed" || proposal.proposalStatus === "edited")
    .slice(0, 3)
    .map((proposal) => ({
      docId: `records_proposal:${detail.portalId}:${proposal.id}`,
      kind: "founder_insight",
      entityType: "founder",
      entityId: detail.portalId,
      relatedPortalIds: [detail.portalId],
      relatedMentorIds: [],
      cohortLabels: detail.record.cohort ? [detail.record.cohort] : [],
      stageLabels: detail.stage ? [detail.stage] : [],
      industries: [...detail.record.industries],
      locations: detail.founderLocation ? [detail.founderLocation] : [],
      title: `${detail.startupName} unconfirmed proposal`,
      summary: `${proposal.summary ?? "Unconfirmed enrichment"} · ${proposal.proposalStatus}`,
      canonicalText: [
        detail.startupName,
        "Unconfirmed records proposal",
        proposal.summary,
        ...proposal.proposedFieldPaths,
      ].filter(Boolean).join(". "),
      freshnessAt: proposal.updatedAt ?? proposal.createdAt ?? null,
      evidenceStrength: 0.48,
      citation: buildFounderCitation({
        snapshot,
        detail,
        summary: "Records proposal awaiting confirmation",
        href: buildFounderPortalHref(snapshot, detail.portalId),
        title: `${detail.startupName} proposal`,
      }),
    } satisfies AskRetrievalDoc));
}

function buildFounderActivityDocs(snapshot: OperatorWorkspaceSnapshot, detail: OperatorWorkspaceFounderDetail) {
  return detail.latestActivity.map((activity, index) => ({
    docId: `activity:${detail.portalId}:${activity.id || index + 1}`,
    kind: "founder_activity",
    entityType: "founder",
    entityId: detail.portalId,
    relatedPortalIds: [detail.portalId],
    relatedMentorIds: detail.mentorAssignments.map((assignment) => assignment.mentorId),
    cohortLabels: detail.record.cohort ? [detail.record.cohort] : [],
    stageLabels: detail.stage ? [detail.stage] : [],
    industries: [...detail.record.industries],
    locations: detail.founderLocation ? [detail.founderLocation] : [],
    title: `${detail.startupName} activity`,
    summary: `${activity.summary} · ${formatDate(activity.at)} · ${activity.source}`,
    canonicalText: `${detail.startupName}. ${activity.summary}. Source ${activity.source}. At ${activity.at ?? "unknown"}.`,
    freshnessAt: activity.at ?? detail.record.lastActivityAt ?? null,
    evidenceStrength: 0.68,
    citation: {
      id: `activity:${detail.portalId}:${activity.id || index + 1}`,
      kind: "activity",
      title: `${detail.startupName} activity`,
      summary: `${activity.summary} · ${formatDate(activity.at)} · ${activity.source}`,
      href: buildFounderPortalHref(snapshot, detail.portalId),
      portalId: detail.portalId,
      mentorId: null,
    } satisfies AskCitationRef,
  } satisfies AskRetrievalDoc));
}

function buildFounderChangeDocs(snapshot: OperatorWorkspaceSnapshot, detail: OperatorWorkspaceFounderDetail) {
  return detail.recentChanges.map((change, index) => ({
    docId: `history:${detail.portalId}:${change.id || index + 1}`,
    kind: "founder_change",
    entityType: "founder",
    entityId: detail.portalId,
    relatedPortalIds: [detail.portalId],
    relatedMentorIds: detail.mentorAssignments.map((assignment) => assignment.mentorId),
    cohortLabels: detail.record.cohort ? [detail.record.cohort] : [],
    stageLabels: detail.stage ? [detail.stage] : [],
    industries: [...detail.record.industries],
    locations: detail.founderLocation ? [detail.founderLocation] : [],
    title: `${detail.startupName} change`,
    summary: `${change.title} · ${formatDate(change.at)}`,
    canonicalText: `${detail.startupName}. ${change.title}. ${change.summary}. Updated at ${change.at ?? "unknown"}.`,
    freshnessAt: change.at ?? detail.record.updatedAt ?? null,
    evidenceStrength: 0.63,
    citation: {
      id: `history:${detail.portalId}:${change.id || index + 1}`,
      kind: "history",
      title: `${detail.startupName} change`,
      summary: `${change.title} · ${formatDate(change.at)}`,
      href: buildFounderPortalHref(snapshot, detail.portalId),
      portalId: detail.portalId,
      mentorId: null,
    } satisfies AskCitationRef,
  } satisfies AskRetrievalDoc));
}

function buildRecommendationDocs(snapshot: OperatorWorkspaceSnapshot) {
  return snapshot.recommendations.map((recommendation, index) => {
    const portalId = recommendation.relatedPortalIds[0] ?? null;
    const founderDetail = portalId ? snapshot.founderDetails.find((detail) => detail.portalId === portalId) ?? null : null;
    return {
      docId: `recommendation:${index + 1}:${slugify(recommendation.action).slice(0, 28)}`,
      kind: "founder_recommendation",
      entityType: portalId ? "founder" : "campaign_segment",
      entityId: portalId ?? `recommendation-${index + 1}`,
      relatedPortalIds: recommendation.relatedPortalIds,
      relatedMentorIds: [],
      cohortLabels: founderDetail?.record.cohort ? [founderDetail.record.cohort] : [],
      stageLabels: founderDetail?.stage ? [founderDetail.stage] : [],
      industries: founderDetail ? [...founderDetail.record.industries] : [],
      locations: founderDetail?.founderLocation ? [founderDetail.founderLocation] : [],
      title: recommendation.action,
      summary: recommendation.rationale,
      canonicalText: `${recommendation.action}. ${recommendation.rationale}. Capability ${recommendation.capability}.`,
      freshnessAt: recommendation.generatedAt ?? null,
      evidenceStrength: 0.8 + Math.min(recommendation.confidence ?? 0, 0.18),
      citation: {
        id: `recommendation:${index + 1}:${slugify(recommendation.action).slice(0, 28)}`,
        kind: "recommendation",
        title: recommendation.action,
        summary: recommendation.rationale,
        href: portalId ? buildFounderPortalHref(snapshot, portalId) : null,
        portalId,
        mentorId: null,
      } satisfies AskCitationRef,
    } satisfies AskRetrievalDoc;
  });
}

function buildInsightDocs(snapshot: OperatorWorkspaceSnapshot) {
  return snapshot.insights.map((insight, index) => {
    const portalId = insight.relatedPortalIds[0] ?? null;
    const founderDetail = portalId ? snapshot.founderDetails.find((detail) => detail.portalId === portalId) ?? null : null;
    return {
      docId: `insight:${index + 1}:${slugify(insight.title).slice(0, 28)}`,
      kind: "founder_insight",
      entityType: portalId ? "founder" : "cohort",
      entityId: portalId ?? `insight-${index + 1}`,
      relatedPortalIds: insight.relatedPortalIds,
      relatedMentorIds: [],
      cohortLabels: founderDetail?.record.cohort ? [founderDetail.record.cohort] : [],
      stageLabels: founderDetail?.stage ? [founderDetail.stage] : [],
      industries: founderDetail ? [...founderDetail.record.industries] : [],
      locations: founderDetail?.founderLocation ? [founderDetail.founderLocation] : [],
      title: insight.title,
      summary: `${insight.summary} Priority: ${insight.priority}.`,
      canonicalText: `${insight.title}. ${insight.summary}. Capability ${insight.capability}. Priority ${insight.priority}.`,
      freshnessAt: insight.generatedAt ?? null,
      evidenceStrength: insight.priority === "high" ? 0.82 : insight.priority === "medium" ? 0.72 : 0.62,
      citation: {
        id: `insight:${index + 1}:${slugify(insight.title).slice(0, 28)}`,
        kind: "insight",
        title: insight.title,
        summary: `${insight.summary} Priority: ${insight.priority}.`,
        href: portalId ? buildFounderPortalHref(snapshot, portalId) : null,
        portalId,
        mentorId: null,
      } satisfies AskCitationRef,
    } satisfies AskRetrievalDoc;
  });
}

function buildMentorCapabilityDocs(snapshot: OperatorWorkspaceSnapshot) {
  return snapshot.mentors.map((mentor) => ({
    docId: `mentor:${mentor.mentorId}`,
    kind: "mentor_capability",
    entityType: "mentor",
    entityId: mentor.mentorId,
    relatedPortalIds: mentor.assignedPortalIds,
    relatedMentorIds: [mentor.mentorId],
    cohortLabels: [],
    stageLabels: [...mentor.compatibleStages],
    industries: [...mentor.industries],
    locations: [],
    title: mentor.mentorName,
    summary: [
      mentor.headline,
      mentor.expertise.length > 0 ? `Expertise: ${mentor.expertise.slice(0, 4).join(", ")}` : null,
      mentor.topics.length > 0 ? `Topics: ${mentor.topics.slice(0, 4).join(", ")}` : null,
      `Availability: ${mentor.availability}`,
    ].filter(Boolean).join(" · "),
    canonicalText: [
      mentor.mentorName,
      mentor.headline,
      ...mentor.industries,
      ...mentor.expertise,
      ...mentor.strengths,
      ...mentor.topics,
      ...mentor.compatibleStages,
      mentor.availability,
    ].filter(Boolean).join(". "),
    freshnessAt: mentor.updatedAt ?? null,
    evidenceStrength: mentor.availability === "available" ? 0.84 : mentor.availability === "limited" ? 0.72 : 0.58,
    citation: {
      id: `mentor:${mentor.mentorId}`,
      kind: "mentor",
      title: mentor.mentorName,
      summary: [
        mentor.headline,
        mentor.expertise.length > 0 ? `Expertise: ${mentor.expertise.slice(0, 4).join(", ")}` : null,
        mentor.industries.length > 0 ? `Industries: ${mentor.industries.slice(0, 3).join(", ")}` : null,
        `Availability: ${mentor.availability}`,
      ].filter(Boolean).join(" · "),
      href: null,
      portalId: null,
      mentorId: mentor.mentorId,
    } satisfies AskCitationRef,
  } satisfies AskRetrievalDoc));
}

function buildMentorAssignmentContextDocs(snapshot: OperatorWorkspaceSnapshot) {
  return snapshot.mentorAssignments.map((assignment) => ({
    docId: `mentor_assignment:${assignment.id}`,
    kind: "mentor_assignment_context",
    entityType: "mentor",
    entityId: assignment.mentorId,
    relatedPortalIds: [assignment.portalId],
    relatedMentorIds: [assignment.mentorId],
    cohortLabels: [],
    stageLabels: [],
    industries: [],
    locations: [],
    title: `${assignment.mentorName} assignment`,
    summary: `${assignment.mentorName} is already assigned to ${assignment.startupName}.`,
    canonicalText: `${assignment.mentorName}. Assigned to ${assignment.startupName}. Founder ${assignment.founderName ?? "unknown"}. ${assignment.notes ?? ""}`,
    freshnessAt: assignment.updatedAt ?? assignment.createdAt ?? null,
    evidenceStrength: 0.56,
      citation: {
        id: `mentor_assignment:${assignment.id}`,
        kind: "mentor",
        title: assignment.mentorName,
        summary: `${assignment.mentorName} is assigned to ${assignment.startupName}.`,
        href: buildFounderPortalHref(snapshot, assignment.portalId, "mentors")
          ?? buildFounderPortalHref(snapshot, assignment.portalId),
        portalId: assignment.portalId,
        mentorId: assignment.mentorId,
      } satisfies AskCitationRef,
  } satisfies AskRetrievalDoc));
}

function buildCampaignSegmentDocs(snapshot: OperatorWorkspaceSnapshot) {
  return snapshot.campaignSegments.map((segment, index) => ({
    docId: `campaign_segment:${index + 1}:${segment.purpose}`,
    kind: "campaign_segment",
    entityType: "campaign_segment",
    entityId: `${segment.purpose}:${index + 1}`,
    relatedPortalIds: segment.targetPortalIds,
    relatedMentorIds: [],
    cohortLabels: [],
    stageLabels: [],
    industries: [],
    locations: [],
    title: segment.title,
    summary: `${segment.targetCount} founders in ${segment.audience} for ${segment.purpose}.`,
    canonicalText: `${segment.title}. Purpose ${segment.purpose}. Audience ${segment.audience}. Target count ${segment.targetCount}.`,
    freshnessAt: snapshot.generatedAt ?? null,
    evidenceStrength: 0.74,
    citation: {
      id: `campaign_segment:${index + 1}:${segment.purpose}`,
      kind: "campaign_segment",
      title: segment.title,
      summary: `${segment.targetCount} founders in ${segment.audience} for ${segment.purpose}.`,
      href: null,
      portalId: segment.targetPortalIds[0] ?? null,
      mentorId: null,
    } satisfies AskCitationRef,
  } satisfies AskRetrievalDoc));
}

function buildCohortThemeDocs(snapshot: OperatorWorkspaceSnapshot) {
  const byCohort = new Map<string, OperatorWorkspaceFounderDetail[]>();
  for (const detail of snapshot.founderDetails) {
    const cohort = detail.record.cohort?.trim();
    if (!cohort) continue;
    byCohort.set(cohort, [...(byCohort.get(cohort) ?? []), detail]);
  }

  return [...byCohort.entries()].map(([cohort, details]) => {
    const supportAreas = countByLabel(details.flatMap((detail) => detail.record.supportAreas)).slice(0, 3);
    const industries = countByLabel(details.flatMap((detail) => detail.record.industries)).slice(0, 3);
    const stages = countByLabel(details.flatMap((detail) => detail.stage ? [detail.stage] : [])).slice(0, 2);
    const title = `${cohort} themes`;
    const summary = [
      supportAreas.length > 0 ? `Top asks: ${supportAreas.map((entry) => entry.label).join(" / ")}` : null,
      industries.length > 0 ? `Industries: ${industries.map((entry) => entry.label).join(" / ")}` : null,
      stages.length > 0 ? `Stages: ${stages.map((entry) => entry.label).join(" / ")}` : null,
    ].filter(Boolean).join(" · ");

    return {
      docId: `cohort:${slugify(cohort)}`,
      kind: "cohort_theme",
      entityType: "cohort",
      entityId: cohort,
      relatedPortalIds: details.map((detail) => detail.portalId),
      relatedMentorIds: [],
      cohortLabels: [cohort],
      stageLabels: stages.map((entry) => entry.label),
      industries: industries.map((entry) => entry.label),
      locations: uniqueStrings(details.flatMap((detail) => detail.founderLocation ? [detail.founderLocation] : [])),
      title,
      summary,
      canonicalText: [
        title,
        summary,
        ...details.flatMap((detail) => [detail.startupName, ...detail.record.supportAreas, ...detail.record.growthAreas]),
      ].filter(Boolean).join(". "),
      freshnessAt: snapshot.generatedAt ?? null,
      evidenceStrength: 0.66,
      citation: null,
    } satisfies AskRetrievalDoc;
  });
}

function buildAskRetrievalDocs(snapshot: OperatorWorkspaceSnapshot) {
  return uniqueDocs([
    ...snapshot.founderDetails.flatMap((detail) => {
      const docs: AskRetrievalDoc[] = [buildFounderProfileDoc(snapshot, detail)];
      const recordDoc = buildAcceleratorRecordProfileDoc(snapshot, detail);
      if (recordDoc) docs.push(recordDoc);
      const needDoc = buildFounderNeedDoc(snapshot, detail);
      if (needDoc) docs.push(needDoc);
      docs.push(...buildFounderActivityDocs(snapshot, detail));
      docs.push(...buildFounderChangeDocs(snapshot, detail));
      docs.push(...buildAcceleratorRecordEvidenceDocs(snapshot, detail));
      docs.push(...buildAcceleratorRecordProposalDocs(snapshot, detail));
      return docs;
    }),
    ...buildRecommendationDocs(snapshot),
    ...buildInsightDocs(snapshot),
    ...buildMentorCapabilityDocs(snapshot),
    ...buildMentorAssignmentContextDocs(snapshot),
    ...buildCampaignSegmentDocs(snapshot),
    ...buildCohortThemeDocs(snapshot),
  ]);
}

function uniqueDocs(docs: readonly AskRetrievalDoc[]) {
  const seen = new Set<string>();
  const result: AskRetrievalDoc[] = [];
  for (const doc of docs) {
    if (seen.has(doc.docId)) continue;
    seen.add(doc.docId);
    result.push(doc);
  }
  return result;
}

function buildAskRetrievalIndex(snapshot: OperatorWorkspaceSnapshot): AskRetrievalIndex {
  const docs = buildAskRetrievalDocs(snapshot);
  const docsById = new Map(docs.map((doc) => [doc.docId, doc] as const));
  const docsByEntityKey = new Map<string, AskRetrievalDoc[]>();
  for (const doc of docs) {
    const key = docEntityKey(doc);
    docsByEntityKey.set(key, [...(docsByEntityKey.get(key) ?? []), doc]);
  }
  const founderDetailsByPortalId = new Map(snapshot.founderDetails.map((detail) => [detail.portalId, detail] as const));
  const mentorsById = new Map(snapshot.mentors.map((mentor) => [mentor.mentorId, mentor] as const));
  const mentorAssignmentsByMentorId = new Map<string, OperatorWorkspaceMentorAssignment[]>();
  for (const assignment of snapshot.mentorAssignments) {
    mentorAssignmentsByMentorId.set(assignment.mentorId, [...(mentorAssignmentsByMentorId.get(assignment.mentorId) ?? []), assignment]);
  }

  return {
    snapshot,
    docs,
    docsById,
    docsByEntityKey,
    founderDetailsByPortalId,
    mentorsById,
    mentorAssignmentsByMentorId,
    cohortLabels: uniqueStrings(snapshot.founderDetails.flatMap((detail) => detail.record.cohort ? [detail.record.cohort] : [])),
    stageLabels: uniqueStrings(snapshot.founderDetails.flatMap((detail) => detail.stage ? [detail.stage] : [])),
    industries: uniqueStrings([...snapshot.founderDetails.flatMap((detail) => detail.record.industries), ...snapshot.mentors.flatMap((mentor) => mentor.industries)]),
    locations: uniqueStrings(snapshot.founderDetails.flatMap((detail) => detail.founderLocation ? [detail.founderLocation] : [])),
  };
}

function inferQuestionClass(resolution: AskIntentResolution) {
  if (
    resolution.intentId === "founder_intro_opportunities"
    || /\b(should meet|who should meet|meet|intro|introduce|connection|connect)\b/i.test(resolution.queryText)
  ) {
    return "matchmaking" as const;
  }
  if (
    resolution.intentId === "mentor_fit_recommendations"
    || /\b(mentor fit|mentor recommendation|mentor recommendations|who needs a mentor|best mentor)\b/i.test(resolution.queryText)
  ) {
    return "mentor_fit" as const;
  }
  if (
    resolution.intentId === "campaign_target_suggestions"
    || /\b(campaign|reach out|message|target founders|who belongs)\b/i.test(resolution.queryText)
  ) {
    return "campaign_targeting" as const;
  }
  if (
    resolution.intentId === "pending_founder_responses"
    || /\b(hasn t replied|has not replied|not responded|pending responses?|still waiting|not submitted)\b/i.test(resolution.queryText)
  ) {
    return "response_status" as const;
  }
  if (
    resolution.intentId === "cohort_need_clusters"
    || /\b(cluster|theme|themes|pattern|emerging)\b/i.test(resolution.queryText)
  ) {
    return "theme_clustering" as const;
  }
  if (
    resolution.intentId === "recent_portfolio_changes"
    || /\b(recent|changed|changes|latest activity|recent activity|update scan)\b/i.test(resolution.queryText)
  ) {
    return "recent_change_scan" as const;
  }
  if (
    resolution.intentId === "founder_status_summary"
    || resolution.context.founderPortalId
  ) {
    return "status_lookup" as const;
  }
  if (
    resolution.intentId === "stale_founders"
    || resolution.intentId === "low_signal_founders"
    || /\b(help needed|needs help|stale|low signal|blocked|who needs help)\b/i.test(resolution.queryText)
  ) {
    return "help_needed" as const;
  }
  return "general" as const;
}

function matchLabelsInQuery(query: string, labels: readonly string[]) {
  const normalizedQuery = normalizeText(query);
  return labels.filter((label) => {
    const normalizedLabel = normalizeText(label);
    return normalizedLabel.length >= 3 && normalizedQuery.includes(normalizedLabel);
  });
}

function parseRecencyDays(query: string) {
  const match = query.match(/\b(\d+)\s*(day|days|week|weeks|month|months)\b/i);
  if (!match) return null;
  const value = Number.parseInt(match[1] ?? "", 10);
  if (!Number.isFinite(value) || value <= 0) return null;
  const unit = (match[2] ?? "").toLowerCase();
  if (unit.startsWith("week")) return value * 7;
  if (unit.startsWith("month")) return value * 30;
  return value;
}

export function buildAskRetrievalQuery(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) : AskRetrievalQuery {
  const index = buildAskRetrievalIndex(args.snapshot);
  const questionClass = inferQuestionClass(args.resolution);
  const mentorIds = args.snapshot.mentors
    .filter((mentor) => normalizeText(args.resolution.queryText).includes(normalizeText(mentor.mentorName)))
    .map((mentor) => mentor.mentorId);
  const hardFilters: AskRetrievalFacetSet = {
    founderPortalIds: args.resolution.context.founderPortalId ? [args.resolution.context.founderPortalId] : [],
    mentorIds,
    cohortLabels: uniqueStrings([
      ...(args.resolution.context.cohortLabel ? [args.resolution.context.cohortLabel] : []),
      ...matchLabelsInQuery(args.resolution.queryText, index.cohortLabels),
    ]),
    stageLabels: matchLabelsInQuery(args.resolution.queryText, index.stageLabels),
    industries: matchLabelsInQuery(args.resolution.queryText, index.industries),
    locations: matchLabelsInQuery(args.resolution.queryText, index.locations),
    recencyDays: parseRecencyDays(args.resolution.queryText),
  };

  return {
    rawQuestion: args.resolution.queryText,
    normalizedQuestion: normalizeText(args.resolution.queryText),
    questionClass,
    requestedOutcome: questionClass === "matchmaking"
      ? "identify the strongest founder-to-founder introductions"
      : questionClass === "mentor_fit"
        ? "identify the strongest founder-to-mentor fits"
        : questionClass === "campaign_targeting"
          ? "identify the strongest audience for operator outreach"
          : questionClass === "response_status"
            ? "identify request deliveries that still lack founder responses"
          : questionClass === "theme_clustering"
            ? "identify the strongest recurring themes"
            : questionClass === "help_needed"
              ? "identify who needs intervention or support"
              : questionClass === "recent_change_scan"
                ? "identify the most material recent changes"
                : questionClass === "status_lookup"
                  ? "summarize the named founder status"
                  : "retrieve the strongest grounded evidence",
    relationshipKind: questionClass === "matchmaking"
      ? "founder_intro"
      : questionClass === "mentor_fit"
        ? "mentor_match"
        : questionClass === "campaign_targeting"
          ? "campaign_target"
          : null,
    hardFilters,
    softHints: uniqueStrings([
      ...expandQueryTokens(args.resolution.queryText),
      args.resolution.context.startupName ?? "",
      args.resolution.context.founderName ?? "",
      args.resolution.context.cohortLabel ?? "",
    ]).slice(0, 16),
  };
}

function docPassesHardFilters(doc: AskRetrievalDoc, filters: AskRetrievalFacetSet) {
  if (filters.founderPortalIds.length > 0 && !doc.relatedPortalIds.some((portalId) => filters.founderPortalIds.includes(portalId))) {
    return false;
  }
  if (filters.mentorIds.length > 0 && !doc.relatedMentorIds.some((mentorId) => filters.mentorIds.includes(mentorId))) {
    return false;
  }
  if (filters.cohortLabels.length > 0 && !doc.cohortLabels.some((label) => filters.cohortLabels.includes(label))) {
    return false;
  }
  if (filters.stageLabels.length > 0 && !doc.stageLabels.some((label) => filters.stageLabels.includes(label))) {
    return false;
  }
  if (filters.industries.length > 0 && !doc.industries.some((label) => filters.industries.includes(label))) {
    return false;
  }
  if (filters.locations.length > 0 && !doc.locations.some((label) => filters.locations.includes(label))) {
    return false;
  }
  return true;
}

function docKindBoost(questionClass: AskRetrievalQuery["questionClass"], kind: AskRetrievalDoc["kind"]) {
  switch (questionClass) {
    case "matchmaking":
      if (kind === "founder_need") return 10;
      if (kind === "founder_profile") return 7;
      if (kind === "founder_recommendation" || kind === "founder_insight") return 6;
      if (kind === "founder_activity") return 4;
      return 2;
    case "help_needed":
      if (kind === "founder_need") return 11;
      if (kind === "founder_activity" || kind === "founder_change") return 8;
      if (kind === "founder_recommendation" || kind === "founder_insight") return 6;
      return 2;
    case "mentor_fit":
      if (kind === "mentor_capability") return 12;
      if (kind === "founder_need") return 9;
      if (kind === "mentor_assignment_context") return 5;
      if (kind === "founder_profile") return 4;
      return 1;
    case "campaign_targeting":
      if (kind === "campaign_segment") return 12;
      if (kind === "founder_recommendation") return 9;
      if (kind === "founder_need") return 7;
      return 2;
    case "response_status":
      if (kind === "founder_activity") return 12;
      if (kind === "campaign_segment") return 8;
      if (kind === "founder_profile") return 4;
      return 2;
    case "theme_clustering":
      if (kind === "cohort_theme") return 12;
      if (kind === "founder_need" || kind === "founder_insight") return 6;
      return 2;
    case "status_lookup":
      if (kind === "founder_profile") return 11;
      if (kind === "founder_activity" || kind === "founder_change") return 8;
      return 4;
    case "recent_change_scan":
      if (kind === "founder_change") return 11;
      if (kind === "founder_activity") return 9;
      return 2;
    default:
      return 2;
  }
}

function scoreDoc(args: {
  doc: AskRetrievalDoc;
  query: AskRetrievalQuery;
}) : ScoredDoc {
  const queryTokens = expandQueryTokens(args.query.rawQuestion);
  const lexicalHits = queryTokens.filter((token) => normalizeText(`${args.doc.title} ${args.doc.summary} ${args.doc.canonicalText}`).includes(token));
  const semanticOverlap = [...buildSemanticTokenSet(args.query.rawQuestion)]
    .filter((token) => buildSemanticTokenSet(args.doc.canonicalText).has(token));
  let score = lexicalHits.length * 4 + Math.min(semanticOverlap.length, 4) * 3 + docKindBoost(args.query.questionClass, args.doc.kind);
  const reasons: string[] = [];

  if (lexicalHits.length > 0) {
    reasons.push(`lexical:${lexicalHits.slice(0, 3).join("/")}`);
  }
  if (semanticOverlap.length > 0) {
    reasons.push(`semantic:${semanticOverlap.slice(0, 3).join("/")}`);
  }
  if (args.query.hardFilters.cohortLabels.length > 0 && args.doc.cohortLabels.some((label) => args.query.hardFilters.cohortLabels.includes(label))) {
    score += 8;
    reasons.push(`cohort:${args.query.hardFilters.cohortLabels.join("/")}`);
  }
  if (args.query.hardFilters.stageLabels.length > 0 && args.doc.stageLabels.some((label) => args.query.hardFilters.stageLabels.includes(label))) {
    score += 6;
    reasons.push(`stage:${args.query.hardFilters.stageLabels.join("/")}`);
  }
  if (args.query.hardFilters.industries.length > 0 && args.doc.industries.some((label) => args.query.hardFilters.industries.includes(label))) {
    score += 6;
    reasons.push(`industry:${args.query.hardFilters.industries.join("/")}`);
  }
  if (args.query.hardFilters.locations.length > 0 && args.doc.locations.some((label) => args.query.hardFilters.locations.includes(label))) {
    score += 4;
    reasons.push(`location:${args.query.hardFilters.locations.join("/")}`);
  }
  if (args.query.hardFilters.founderPortalIds.length > 0 && args.doc.relatedPortalIds.some((portalId) => args.query.hardFilters.founderPortalIds.includes(portalId))) {
    score += 14;
    reasons.push("founder_filter");
    if (args.doc.kind === "founder_profile") {
      score += 12;
      reasons.push("founder_anchor");
    } else if (
      args.doc.kind === "founder_activity"
      || args.doc.kind === "founder_change"
      || args.doc.kind === "founder_need"
    ) {
      score += 5;
    }
  }
  if (args.query.hardFilters.mentorIds.length > 0 && args.doc.relatedMentorIds.some((mentorId) => args.query.hardFilters.mentorIds.includes(mentorId))) {
    score += 14;
    reasons.push("mentor_filter");
  }

  const freshnessTimestamp = readDateValue(args.doc.freshnessAt);
  if (freshnessTimestamp > 0) {
    const ageDays = Math.max(0, (Date.now() - freshnessTimestamp) / (24 * 60 * 60 * 1000));
    const recencyBoost = Math.max(0, 7 - Math.min(7, ageDays / 15));
    score += recencyBoost;
    if (recencyBoost >= 2) {
      reasons.push("recent");
    }
  }

  score += args.doc.evidenceStrength * 10;
  reasons.push(`strength:${args.doc.evidenceStrength.toFixed(2)}`);

  return {
    doc: args.doc,
    score,
    reasons: reasons.slice(0, 5),
  };
}

function groupEntityCandidates(scoredDocs: readonly ScoredDoc[]) {
  const byEntity = new Map<string, ScoredDoc[]>();
  for (const scored of scoredDocs) {
    const key = docEntityKey(scored.doc);
    byEntity.set(key, [...(byEntity.get(key) ?? []), scored]);
  }

  return [...byEntity.entries()]
    .map(([key, docs]) => {
      const [entityType, entityId] = key.split(":");
      const sorted = [...docs].sort((left, right) => right.score - left.score || left.doc.docId.localeCompare(right.doc.docId));
      const supportDocIds = sorted.slice(0, 4).map((entry) => entry.doc.docId);
      return {
        id: key,
        entityType: entityType as AskRetrievalCandidate["entityType"],
        entityId,
        score: sorted.slice(0, 3).reduce((total, entry) => total + entry.score, 0) + new Set(sorted.map((entry) => entry.doc.kind)).size * 2,
        reasonSummary: sorted[0]?.doc.summary ?? sorted[0]?.doc.title ?? key,
        supportDocIds,
      } satisfies AskRetrievalCandidate;
    })
    .sort((left, right) => right.score - left.score || left.id.localeCompare(right.id));
}

function collectExpandedDocs(args: {
  index: AskRetrievalIndex;
  entityCandidates: readonly AskRetrievalCandidate[];
  matchedDocs: readonly ScoredDoc[];
}) {
  const matchedDocIds = new Set(args.matchedDocs.map((entry) => entry.doc.docId));
  const expanded = [...args.matchedDocs];
  const topEntities = args.entityCandidates.slice(0, 4);
  for (const entity of topEntities) {
    const docs = args.index.docsByEntityKey.get(`${entity.entityType}:${entity.entityId}`) ?? [];
    for (const doc of docs) {
      if (matchedDocIds.has(doc.docId)) continue;
      expanded.push({
        doc,
        score: entity.score / 4 + doc.evidenceStrength * 4,
        reasons: ["expansion"],
      });
      matchedDocIds.add(doc.docId);
    }
  }
  return expanded
    .sort((left, right) => right.score - left.score || left.doc.docId.localeCompare(right.doc.docId))
    .slice(0, 18);
}

function topSupportDocIds(args: {
  docsByEntityKey: ReadonlyMap<string, readonly AskRetrievalDoc[]>;
  docScores: ReadonlyMap<string, number>;
  founderPortalId?: string | null;
  mentorId?: string | null;
}) {
  const keys = [
    args.founderPortalId ? `founder:${args.founderPortalId}` : null,
    args.mentorId ? `mentor:${args.mentorId}` : null,
  ].filter(Boolean) as string[];

  return uniqueStrings(keys.flatMap((key) => (
    [...(args.docsByEntityKey.get(key) ?? [])]
      .sort((left, right) => (
        (args.docScores.get(right.docId) ?? right.evidenceStrength)
        - (args.docScores.get(left.docId) ?? left.evidenceStrength)
        || left.docId.localeCompare(right.docId)
      ))
      .slice(0, 2)
      .map((doc) => doc.docId)
  ))).slice(0, 4);
}

function buildFounderRelationshipCandidates(args: {
  index: AskRetrievalIndex;
  query: AskRetrievalQuery;
  docScores: ReadonlyMap<string, number>;
}) {
  const founderFilter = new Set(args.query.hardFilters.founderPortalIds);
  const cohortFilter = new Set(args.query.hardFilters.cohortLabels);
  const stageFilter = new Set(args.query.hardFilters.stageLabels);
  const industryFilter = new Set(args.query.hardFilters.industries);

  const candidates = args.index.snapshot.matchEdges.flatMap((edge) => {
    if (founderFilter.size > 0 && !founderFilter.has(edge.sourcePortalId) && !founderFilter.has(edge.targetPortalId)) {
      return [];
    }
    const source = args.index.founderDetailsByPortalId.get(edge.sourcePortalId) ?? null;
    const target = args.index.founderDetailsByPortalId.get(edge.targetPortalId) ?? null;
    if (!source || !target) return [];
    if (cohortFilter.size > 0 && ![source.record.cohort, target.record.cohort].some((cohort) => cohort && cohortFilter.has(cohort))) {
      return [];
    }
    if (stageFilter.size > 0 && ![source.stage, target.stage].some((stage) => stage && stageFilter.has(stage))) {
      return [];
    }
    if (industryFilter.size > 0 && ![...source.record.industries, ...target.record.industries].some((industry) => industryFilter.has(industry))) {
      return [];
    }

    const supportDocIds = topSupportDocIds({
      docsByEntityKey: args.index.docsByEntityKey,
      docScores: args.docScores,
      founderPortalId: source.portalId,
    }).concat(topSupportDocIds({
      docsByEntityKey: args.index.docsByEntityKey,
      docScores: args.docScores,
      founderPortalId: target.portalId,
    })).filter((docId, index, values) => values.indexOf(docId) === index).slice(0, 5);

    const conflictFlags = [
      ...(source.attentionReasons.some((reason) => reason.kind === "sparse_profile") || target.attentionReasons.some((reason) => reason.kind === "sparse_profile")
        ? ["low_signal_profile"]
        : []),
      ...(supportDocIds.length < 2 ? ["thin_support"] : []),
    ];

    const score = edge.score + Math.round((edge.confidence ?? 0.5) * 12) + supportDocIds.length * 2 - (conflictFlags.includes("low_signal_profile") ? 2 : 0);
    return [{
      id: `relationship:${edge.sourcePortalId}:${edge.targetPortalId}`,
      sourceEntityType: "founder" as const,
      sourceEntityId: edge.sourcePortalId,
      targetEntityType: "founder" as const,
      targetEntityId: edge.targetPortalId,
      relationKind: "founder_intro" as const,
      title: `${source.startupName} ↔ ${target.startupName}`,
      score,
      reasons: edge.reasons.slice(0, 3),
      supportDocIds,
      conflictFlags,
    } satisfies AskRelationshipCandidate];
  });

  return candidates.sort((left, right) => right.score - left.score || left.id.localeCompare(right.id)).slice(0, 6);
}

function buildMentorRelationshipCandidates(args: {
  index: AskRetrievalIndex;
  query: AskRetrievalQuery;
  docScores: ReadonlyMap<string, number>;
}) {
  const founderFilter = new Set(args.query.hardFilters.founderPortalIds);
  const mentorFilter = new Set(args.query.hardFilters.mentorIds);
  const candidates = args.index.snapshot.mentorMatches.flatMap((edge) => {
    if (founderFilter.size > 0 && !founderFilter.has(edge.founderPortalId)) return [];
    if (mentorFilter.size > 0 && !mentorFilter.has(edge.mentorId)) return [];
    const founder = args.index.founderDetailsByPortalId.get(edge.founderPortalId) ?? null;
    const mentor = args.index.mentorsById.get(edge.mentorId) ?? null;
    if (!founder || !mentor) return [];

    const supportDocIds = topSupportDocIds({
      docsByEntityKey: args.index.docsByEntityKey,
      docScores: args.docScores,
      founderPortalId: edge.founderPortalId,
    }).concat(topSupportDocIds({
      docsByEntityKey: args.index.docsByEntityKey,
      docScores: args.docScores,
      mentorId: edge.mentorId,
    })).filter((docId, index, values) => values.indexOf(docId) === index).slice(0, 5);

    const conflictFlags = [
      ...(mentor.availability === "paused" ? ["mentor_unavailable"] : []),
      ...(supportDocIds.length < 2 ? ["thin_support"] : []),
    ];

    return [{
      id: `mentor_relationship:${edge.founderPortalId}:${edge.mentorId}`,
      sourceEntityType: "founder" as const,
      sourceEntityId: edge.founderPortalId,
      targetEntityType: "mentor" as const,
      targetEntityId: edge.mentorId,
      relationKind: "mentor_match" as const,
      title: `${founder.startupName} ↔ ${mentor.mentorName}`,
      score: edge.score + Math.round((edge.confidence ?? 0.5) * 10) + supportDocIds.length * 2 - (mentor.availability === "paused" ? 3 : 0),
      reasons: edge.reasons.slice(0, 3),
      supportDocIds,
      conflictFlags,
    } satisfies AskRelationshipCandidate];
  });

  return candidates.sort((left, right) => right.score - left.score || left.id.localeCompare(right.id)).slice(0, 6);
}

function buildRelationshipCandidates(args: {
  index: AskRetrievalIndex;
  query: AskRetrievalQuery;
  docScores: ReadonlyMap<string, number>;
}) {
  if (args.query.questionClass === "matchmaking") {
    return buildFounderRelationshipCandidates(args);
  }
  if (args.query.questionClass === "mentor_fit") {
    return buildMentorRelationshipCandidates(args);
  }
  return [] satisfies AskRelationshipCandidate[];
}

function minimumEvidenceSatisfied(args: {
  query: AskRetrievalQuery;
  docs: readonly AskRetrievalDoc[];
  entityCandidates: readonly AskRetrievalCandidate[];
  relationshipCandidates: readonly AskRelationshipCandidate[];
}) {
  switch (args.query.questionClass) {
    case "matchmaking":
    case "mentor_fit":
      return args.relationshipCandidates.some((candidate) => candidate.supportDocIds.length >= 2);
    case "help_needed":
      return args.entityCandidates.some((candidate) => candidate.entityType === "founder")
        && args.docs.some((doc) => doc.kind === "founder_need" || doc.kind === "founder_activity" || doc.kind === "founder_change");
    case "campaign_targeting":
      return args.docs.some((doc) => doc.kind === "campaign_segment" || doc.kind === "founder_recommendation");
    case "response_status":
      return args.docs.some((doc) => doc.kind === "founder_activity" || doc.kind === "campaign_segment");
    case "theme_clustering":
      return args.docs.some((doc) => doc.kind === "cohort_theme" || doc.kind === "founder_insight");
    case "status_lookup":
      return args.query.hardFilters.founderPortalIds.length > 0 && args.docs.length > 0;
    case "recent_change_scan":
      return args.docs.some((doc) => doc.kind === "founder_change" || doc.kind === "founder_activity");
    default:
      return args.docs.length > 0;
  }
}

function buildRetrievalDiagnostics(args: {
  index: AskRetrievalIndex;
  query: AskRetrievalQuery;
  matchedDocs: readonly ScoredDoc[];
  bundleDocs: readonly AskRetrievalDoc[];
  entityCandidates: readonly AskRetrievalCandidate[];
  relationshipCandidates: readonly AskRelationshipCandidate[];
}) {
  const ambiguityFlags = [
    ...(args.query.hardFilters.founderPortalIds.length === 0 && args.entityCandidates.filter((candidate) => candidate.entityType === "founder").length > 3
      ? ["multiple_founder_candidates"]
      : []),
    ...(args.query.questionClass === "matchmaking" && args.relationshipCandidates.length > 4
      ? ["multiple_relationship_candidates"]
      : []),
  ];
  const conflictFlags = uniqueStrings(args.relationshipCandidates.flatMap((candidate) => candidate.conflictFlags));
  return {
    questionClass: args.query.questionClass,
    totalDocCount: args.index.docs.length,
    matchedDocCount: args.matchedDocs.length,
    evidenceDocCount: args.bundleDocs.length,
    entityCandidateCount: args.entityCandidates.length,
    relationshipCandidateCount: args.relationshipCandidates.length,
    evidenceTypeCount: new Set(args.bundleDocs.map((doc) => doc.kind)).size,
    ambiguityFlags,
    conflictFlags,
    minimumEvidenceSatisfied: minimumEvidenceSatisfied({
      query: args.query,
      docs: args.bundleDocs,
      entityCandidates: args.entityCandidates,
      relationshipCandidates: args.relationshipCandidates,
    }),
  } satisfies AskRetrievalDiagnostics;
}

function toFallbackEvidenceRef(doc: AskRetrievalDoc, scoreByDocId: ReadonlyMap<string, number>) {
  const citation = doc.citation ?? {
    id: doc.docId,
    kind: "insight" as const,
    title: doc.title,
    summary: doc.summary,
    href: null,
    portalId: doc.relatedPortalIds[0] ?? null,
    mentorId: doc.relatedMentorIds[0] ?? null,
  };

  return {
    ...citation,
    id: doc.docId,
    relatedPortalIds: doc.relatedPortalIds,
    promptText: doc.canonicalText,
    score: scoreByDocId.get(doc.docId) ?? doc.evidenceStrength,
  } satisfies AskFallbackEvidenceRef;
}

export function searchAskRetrievalIndex(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  queryText?: string;
  docIds?: readonly string[];
  kinds?: readonly AskRetrievalDoc["kind"][];
  portalIds?: readonly string[];
  mentorIds?: readonly string[];
  limit?: number;
}) : {
  query: AskRetrievalQuery;
  bundle: AskEvidenceBundle;
  diagnostics: AskRetrievalDiagnostics;
  refs: readonly AskFallbackEvidenceRef[];
} {
  const index = buildAskRetrievalIndex(args.snapshot);
  const query = buildAskRetrievalQuery({
    snapshot: args.snapshot,
    resolution: {
      ...args.resolution,
      queryText: args.queryText ?? args.resolution.queryText,
    },
  });
  const kindFilter = new Set(args.kinds ?? []);
  const portalFilter = new Set(args.portalIds ?? query.hardFilters.founderPortalIds);
  const mentorFilter = new Set(args.mentorIds ?? query.hardFilters.mentorIds);
  const docIdFilter = new Set(args.docIds ?? []);

  const matchedDocs = index.docs
    .filter((doc) => (
      (docIdFilter.size === 0 || docIdFilter.has(doc.docId))
      && (
      docPassesHardFilters(doc, {
        ...query.hardFilters,
        founderPortalIds: portalFilter.size > 0 ? [...portalFilter] : query.hardFilters.founderPortalIds,
        mentorIds: mentorFilter.size > 0 ? [...mentorFilter] : query.hardFilters.mentorIds,
      })
      && (kindFilter.size === 0 || kindFilter.has(doc.kind))
      )
    ))
    .map((doc) => scoreDoc({
      doc,
      query,
    }))
    .filter((scored) => scored.score > 6)
    .sort((left, right) => right.score - left.score || left.doc.docId.localeCompare(right.doc.docId))
    .slice(0, Math.max(args.limit ?? 10, 10));

  const entityCandidates = groupEntityCandidates(matchedDocs).slice(0, 8);
  const expandedDocs = collectExpandedDocs({
    index,
    entityCandidates,
    matchedDocs,
  });
  const docScores = new Map(expandedDocs.map((entry) => [entry.doc.docId, entry.score] as const));
  const relationshipCandidates = buildRelationshipCandidates({
    index,
    query,
    docScores,
  });
  const bundleDocs = expandedDocs.map((entry) => entry.doc);
  const diagnostics = buildRetrievalDiagnostics({
    index,
    query,
    matchedDocs,
    bundleDocs,
    entityCandidates,
    relationshipCandidates,
  });
  const refs = bundleDocs
    .filter((doc) => doc.citation)
    .map((doc) => toFallbackEvidenceRef(doc, docScores))
    .slice(0, args.limit ?? 14);

  return {
    query,
    bundle: {
      query,
      docs: bundleDocs,
      entityCandidates,
      relationshipCandidates,
    },
    diagnostics,
    refs,
  };
}

export function buildAskFallbackEvidenceFromRetrieval(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  return searchAskRetrievalIndex(args);
}
