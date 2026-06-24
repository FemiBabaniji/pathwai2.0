import { generateJsonCompletion, isAiAbortError } from "@/lib/ai/client";
import type {
  OperatorWorkspaceFounderDetail,
  OperatorWorkspaceMentor,
  OperatorWorkspaceSnapshot,
} from "@/lib/accelerator/operator-workspace";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import {
  buildAskAssignMentorAction,
  buildAskDraftIntroAction,
  buildAskRequestLoopActions,
} from "./action-native";
import { buildAskAnswer } from "./engine";
import {
  buildDirectoryHref,
  buildFounderPortalHref,
} from "./links";
import { buildAskFallbackEvidenceFromRetrieval } from "./retrieval";
import { withAskAnswerScope } from "./scope";
import type {
  AskAction,
  AskAnswerBlock,
  AskAnswerPayload,
  AskAnswerStatus,
  AskCitationRef,
  AskConfidenceLabel,
  AskExecutionStep,
  AskFallbackEvidence,
  AskFallbackEvidenceRef,
  AskIntentResolution,
  AskLlmFallbackDraft,
} from "./types";

const EVIDENCE_LIMITS = {
  founders: 8,
  mentors: 5,
  insights: 6,
  recommendations: 6,
  history: 10,
  activities: 10,
  campaignSegments: 4,
} as const;

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(value: string) {
  return [...new Set(normalizeText(value).split(" ").filter((token) => token.length >= 2))];
}

function slugify(value: string) {
  const normalized = normalizeText(value).replace(/\s+/g, "-");
  return normalized.length > 0 ? normalized : "item";
}

function truncateQuestion(value: string) {
  return value.trim().slice(0, 96) || "Ask";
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

function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function buildFreshness(generatedAt: string | null) {
  if (!generatedAt) {
    return {
      generatedAt: null,
      label: "Freshness unknown",
      warning: "The operator snapshot does not expose a generated timestamp yet.",
    };
  }

  const generatedTime = Date.parse(generatedAt);
  if (!Number.isFinite(generatedTime)) {
    return {
      generatedAt,
      label: "Freshness unknown",
      warning: "The operator snapshot timestamp could not be parsed.",
    };
  }

  const ageHours = Math.max(0, Math.round((Date.now() - generatedTime) / (1000 * 60 * 60)));
  if (ageHours >= 72) {
    return {
      generatedAt,
      label: `Snapshot ${ageHours}h old`,
      warning: "Results are based on a stale operator snapshot and should be verified before actioning.",
    };
  }

  return {
    generatedAt,
    label: ageHours < 1 ? "Snapshot refreshed within the hour" : `Snapshot ${ageHours}h old`,
    warning: null,
  };
}

function readString(value: string | null | undefined) {
  return value && value.trim().length > 0 ? value.trim() : null;
}

function lexicalScore(tokens: readonly string[], text: string) {
  if (tokens.length === 0) return 0;
  const haystack = normalizeText(text);
  let score = 0;
  for (const token of tokens) {
    if (haystack.includes(token)) {
      score += token.length >= 6 ? 3 : 2;
    }
  }
  return score;
}

function rankEvidenceRef(args: {
  ref: AskFallbackEvidenceRef;
  resolution: AskIntentResolution;
  queryTokens: readonly string[];
}) {
  const { ref, resolution, queryTokens } = args;
  const matchedPortalIds = new Set(resolution.matchedPortalIds);
  const startupName = normalizeText(resolution.context.startupName ?? "");
  const founderName = normalizeText(resolution.context.founderName ?? "");
  const cohortLabel = normalizeText(resolution.context.cohortLabel ?? "");

  let score = lexicalScore(queryTokens, `${ref.title} ${ref.summary} ${ref.promptText}`);

  if (ref.portalId && matchedPortalIds.has(ref.portalId)) {
    score += 24;
  }

  if (ref.relatedPortalIds?.some((portalId) => matchedPortalIds.has(portalId))) {
    score += 18;
  }

  const combinedText = normalizeText(`${ref.title} ${ref.summary}`);
  if (startupName && combinedText.includes(startupName)) {
    score += 10;
  }
  if (founderName && combinedText.includes(founderName)) {
    score += 10;
  }
  if (cohortLabel && combinedText.includes(cohortLabel)) {
    score += 8;
  }

  if (ref.kind === "founder" || ref.kind === "data_pack") score += 2;
  if (ref.kind === "insight" || ref.kind === "recommendation") score += 1;

  return score;
}

function sortByScore<T extends AskFallbackEvidenceRef>(refs: readonly T[]) {
  return [...refs].sort((left, right) => (
    (right.score ?? 0) - (left.score ?? 0)
    || left.id.localeCompare(right.id)
  ));
}

function buildFounderEvidenceRef(snapshot: OperatorWorkspaceSnapshot, detail: OperatorWorkspaceFounderDetail): AskFallbackEvidenceRef {
  const reasons = detail.attentionReasons.slice(0, 3).map((reason) => reason.summary).join("; ");
  const latestActivity = detail.latestActivity[0]?.summary ?? "No recent founder activity captured.";
  const recentChange = detail.recentChanges[0]?.summary ?? null;
  const stage = readString(detail.stage) ?? "Stage unknown";
  const cohort = readString(detail.record.cohort) ?? "Cohort unspecified";
  const headline = readString(detail.headline);
  const lastFounderRefresh = detail.historySummary?.lastFounderRefreshAt
    ? `Last founder refresh ${formatDate(detail.historySummary.lastFounderRefreshAt)}`
    : null;
  const summary = [
    detail.founderName ? `${detail.startupName} (${detail.founderName})` : detail.startupName,
    cohort,
    stage,
    headline,
    reasons || null,
    recentChange ? `Recent change: ${recentChange}` : null,
    lastFounderRefresh,
    `Last activity ${formatDate(detail.record.lastActivityAt)}`,
  ].filter(Boolean).join(" · ");

  return {
    id: `founder:${detail.portalId}`,
    kind: "founder",
    title: detail.startupName,
    summary,
    href: buildFounderPortalHref(snapshot, detail.portalId),
    portalId: detail.portalId,
    mentorId: null,
    relatedPortalIds: [detail.portalId],
    promptText: `${summary}. Latest activity: ${latestActivity}`,
  };
}

function buildMentorEvidenceRef(mentor: OperatorWorkspaceMentor): AskFallbackEvidenceRef {
  const expertise = mentor.expertise.slice(0, 4).join(", ") || mentor.topics.slice(0, 4).join(", ");
  const industries = mentor.industries.slice(0, 3).join(", ");
  const availability = mentor.availability;
  const summary = [
    mentor.headline,
    expertise ? `Expertise: ${expertise}` : null,
    industries ? `Industries: ${industries}` : null,
    `Availability: ${availability}`,
    mentor.assignmentCount > 0 ? `${mentor.assignmentCount} active assignments` : "No current assignments",
  ].filter(Boolean).join(" · ");

  return {
    id: `mentor:${mentor.mentorId}`,
    kind: "mentor",
    title: mentor.mentorName,
    summary,
    href: null,
    portalId: null,
    mentorId: mentor.mentorId,
    relatedPortalIds: mentor.assignedPortalIds,
    promptText: `${mentor.mentorName}. ${summary}`,
  };
}

function buildInsightEvidenceRef(args: {
  snapshot: OperatorWorkspaceSnapshot;
  index: number;
  insight: OperatorWorkspaceSnapshot["insights"][number];
}): AskFallbackEvidenceRef {
  const { insight, index, snapshot } = args;
  const portalId = insight.relatedPortalIds[0] ?? null;
  return {
    id: `insight:${index + 1}:${slugify(insight.title).slice(0, 28)}`,
    kind: "insight",
    title: insight.title,
    summary: `${insight.summary} Priority: ${insight.priority}.`,
    href: portalId ? buildFounderPortalHref(snapshot, portalId) : null,
    portalId,
    mentorId: null,
    relatedPortalIds: insight.relatedPortalIds,
    promptText: `${insight.title}. ${insight.summary}. Capability: ${insight.capability}. Priority: ${insight.priority}.`,
  };
}

function buildRecommendationEvidenceRef(args: {
  snapshot: OperatorWorkspaceSnapshot;
  index: number;
  recommendation: OperatorWorkspaceSnapshot["recommendations"][number];
}): AskFallbackEvidenceRef {
  const { recommendation, index, snapshot } = args;
  const portalId = recommendation.relatedPortalIds[0] ?? null;
  return {
    id: `recommendation:${index + 1}:${slugify(recommendation.action).slice(0, 28)}`,
    kind: "recommendation",
    title: recommendation.action,
    summary: recommendation.rationale,
    href: portalId ? buildFounderPortalHref(snapshot, portalId) : null,
    portalId,
    mentorId: null,
    relatedPortalIds: recommendation.relatedPortalIds,
    promptText: `${recommendation.action}. ${recommendation.rationale}. Write policy: ${recommendation.writePolicy}.`,
  };
}

function buildActivityEvidenceRefs(snapshot: OperatorWorkspaceSnapshot) {
  return snapshot.founderDetails.flatMap((detail) => detail.latestActivity.map((activity, index) => ({
    id: `activity:${detail.portalId}:${activity.id || index + 1}`,
    kind: "activity" as const,
    title: `${detail.startupName} activity`,
    summary: `${activity.summary} · ${formatDate(activity.at)} · ${activity.source}`,
    href: buildFounderPortalHref(snapshot, detail.portalId),
    portalId: detail.portalId,
    mentorId: null,
    relatedPortalIds: [detail.portalId],
    promptText: `${detail.startupName}. ${activity.summary}. Source: ${activity.source}. At: ${activity.at ?? "unknown"}.`,
    at: activity.at,
  })));
}

function buildHistoryEvidenceRefs(snapshot: OperatorWorkspaceSnapshot) {
  return snapshot.founderDetails.flatMap((detail) => detail.recentChanges.map((change) => ({
    id: `history:${detail.portalId}:${change.id}`,
    kind: "history" as const,
    title: `${detail.startupName} history`,
    summary: `${change.title} · ${formatDate(change.at)}`,
    href: buildFounderPortalHref(snapshot, detail.portalId),
    portalId: detail.portalId,
    mentorId: null,
    relatedPortalIds: [detail.portalId],
    promptText: `${detail.startupName}. ${change.title}. ${change.summary}. Updated at ${change.at}.`,
    at: change.at,
  })));
}

function buildCampaignSegmentEvidenceRef(args: {
  snapshot: OperatorWorkspaceSnapshot;
  index: number;
  segment: OperatorWorkspaceSnapshot["campaignSegments"][number];
}): AskFallbackEvidenceRef {
  const { snapshot, index, segment } = args;
  const relatedPortalIds = segment.targetPortalIds.slice(0, 4);
  return {
    id: `campaign_segment:${index + 1}:${segment.purpose}`,
    kind: "campaign_segment",
    title: segment.title,
    summary: `${segment.targetCount} founders in ${segment.audience} for ${segment.purpose}.`,
    href: buildDirectoryHref(snapshot, segment.title),
    portalId: relatedPortalIds[0] ?? null,
    mentorId: null,
    relatedPortalIds,
    promptText: `${segment.title}. Purpose: ${segment.purpose}. Audience: ${segment.audience}. Target count: ${segment.targetCount}.`,
  };
}

function selectScoredRefs(args: {
  refs: readonly AskFallbackEvidenceRef[];
  limit: number;
  resolution: AskIntentResolution;
  queryTokens: readonly string[];
}) {
  return sortByScore(args.refs.map((ref) => ({
    ...ref,
    score: rankEvidenceRef({
      ref,
      resolution: args.resolution,
      queryTokens: args.queryTokens,
    }),
  }))).slice(0, args.limit);
}

export function buildAskFallbackEvidence(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}): AskFallbackEvidence {
  const freshness = buildFreshness(args.snapshot.generatedAt);
  const retrieval = buildAskFallbackEvidenceFromRetrieval(args);
  const refs = retrieval.refs.slice(0, (
    EVIDENCE_LIMITS.founders
    + EVIDENCE_LIMITS.mentors
    + EVIDENCE_LIMITS.insights
    + EVIDENCE_LIMITS.recommendations
    + EVIDENCE_LIMITS.history
    + EVIDENCE_LIMITS.activities
    + EVIDENCE_LIMITS.campaignSegments
  ));

  return {
    tenantSummary: `${args.snapshot.tenantName} operator snapshot with ${pluralize(args.snapshot.founderDetails.length, "founder")} and ${pluralize(args.snapshot.mentors.length, "mentor")}.`,
    freshnessLabel: freshness.label,
    freshnessWarning: freshness.warning,
    supportedActions: [
      "Open founder detail",
      "Open mentor review context",
      "Open directory filtered to the query",
      "Open operator workspace",
      "Export from the thread",
    ],
    refs,
  };
}

function buildFallbackPrompt(args: {
  evidence: AskFallbackEvidence;
  resolution: AskIntentResolution;
}) {
  const evidenceLines = args.evidence.refs.map((ref) => (
    `- ${ref.id} | ${ref.kind} | ${ref.title} | ${ref.promptText}`
  )).join("\n");

  return [
    `Question: ${args.resolution.queryText}`,
    `Intent gate: ${args.resolution.intentId} (${args.resolution.status})`,
    args.resolution.reason ? `Known limitation: ${args.resolution.reason}` : null,
    `Tenant context: ${args.evidence.tenantSummary}`,
    `Snapshot freshness: ${args.evidence.freshnessLabel}`,
    args.evidence.freshnessWarning ? `Freshness warning: ${args.evidence.freshnessWarning}` : null,
    `Supported handoff actions: ${args.evidence.supportedActions.join("; ")}`,
    "Evidence refs:",
    evidenceLines,
  ].filter(Boolean).join("\n");
}

function normalizeStatus(value: unknown): AskAnswerStatus {
  return value === "supported" || value === "warning" || value === "unsupported"
    ? value
    : "unsupported";
}

function normalizeConfidence(value: unknown, fallbackStatus: AskAnswerStatus): AskConfidenceLabel {
  if (value === "high" || value === "medium" || value === "low") {
    return value;
  }
  if (fallbackStatus === "supported") return "medium";
  if (fallbackStatus === "warning") return "low";
  return "low";
}

function confidenceScore(label: AskConfidenceLabel) {
  switch (label) {
    case "high":
      return 0.88;
    case "medium":
      return 0.64;
    default:
      return 0.32;
  }
}

function uniqueById<T extends { id: string }>(items: readonly T[]) {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

function buildFallbackActions(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  citedRefs: readonly AskFallbackEvidenceRef[];
}) {
  const citedFounderPortalIds = uniqueById(args.citedRefs
    .filter((ref) => ref.portalId)
    .map((ref) => ({ id: ref.portalId as string })))
    .map((item) => item.id);
  const founderPortalId = args.resolution.context.founderPortalId
    ?? (citedFounderPortalIds.length > 0 ? citedFounderPortalIds[0] : null);
  const mentorWasCited = args.citedRefs.some((ref) => ref.kind === "mentor");
  const founderTitle = args.resolution.context.startupName
    ?? args.citedRefs.find((ref) => ref.portalId === founderPortalId)?.title
    ?? "founder detail";

  const actions: AskAction[] = [];
  const introEvidence = args.citedRefs.find((ref) => (
    ref.kind === "recommendation"
    && (ref.relatedPortalIds?.length ?? 0) >= 2
  )) ?? null;

  if (args.resolution.intentId === "founder_intro_opportunities" && introEvidence?.relatedPortalIds) {
    const [sourcePortalId, targetPortalId] = introEvidence.relatedPortalIds;
    const sourceFounder = args.snapshot.founderDetails.find((detail) => detail.portalId === sourcePortalId) ?? null;
    const targetFounder = args.snapshot.founderDetails.find((detail) => detail.portalId === targetPortalId) ?? null;
    const introAction = sourcePortalId && targetPortalId
      ? buildAskDraftIntroAction({
        sourcePortalId,
        targetPortalId,
        sourceLabel: sourceFounder?.startupName ?? sourceFounder?.founderName ?? "source founder",
        targetLabel: targetFounder?.startupName ?? targetFounder?.founderName ?? "matched founder",
        rationale: introEvidence.summary,
        questionText: args.resolution.queryText,
      })
      : null;

    if (introAction) {
      actions.push({
        ...introAction,
        tone: "primary",
      });
    }
    if (sourcePortalId) {
      const sourcePortalHref = buildFounderPortalHref(args.snapshot, sourcePortalId);
      if (sourcePortalHref) {
        actions.push({
          id: "open-source-founder",
          label: `Open ${sourceFounder?.startupName ?? "source founder"} portal`,
          href: sourcePortalHref,
          tone: introAction ? "secondary" : "primary",
        });
      }
    }
    if (targetPortalId) {
      const targetPortalHref = buildFounderPortalHref(args.snapshot, targetPortalId);
      if (targetPortalHref) {
        actions.push({
          id: "open-target-founder",
          label: `Open ${targetFounder?.startupName ?? "matched founder"} portal`,
          href: targetPortalHref,
          tone: "secondary",
        });
      }
    }
    actions.push({
      id: "open-directory-query",
      label: "Open directory for this query",
      href: buildDirectoryHref(args.snapshot, args.resolution.queryText),
      tone: "secondary",
    });
    return actions;
  }

  if (founderPortalId) {
    const founderPortalHref = buildFounderPortalHref(args.snapshot, founderPortalId);
    const founderDocumentsHref = buildFounderPortalHref(args.snapshot, founderPortalId, "documents");
    const founderMentorsHref = buildFounderPortalHref(args.snapshot, founderPortalId, "mentors");
    const founderDetail = args.snapshot.founderDetails.find((detail) => detail.portalId === founderPortalId) ?? null;
    const topMentorMatch = founderDetail?.mentorMatches.find((match) => !match.assigned) ?? null;
    const topPeerMatch = founderDetail?.matchEdges[0] ?? null;
    const topPeerFounder = topPeerMatch
      ? args.snapshot.founderDetails.find((detail) => detail.portalId === topPeerMatch.targetPortalId) ?? null
      : null;
    actions.push({
      id: "open-founder",
      label: `Open ${founderTitle} portal`,
      href: founderPortalHref ?? buildDirectoryHref(args.snapshot, founderTitle),
      tone: "primary",
    });
    const introAction = topPeerMatch && topPeerFounder
      ? buildAskDraftIntroAction({
        sourcePortalId: founderPortalId,
        targetPortalId: topPeerMatch.targetPortalId,
        sourceLabel: founderDetail?.startupName ?? founderTitle,
        targetLabel: topPeerFounder.startupName,
        rationale: topPeerMatch.reasons[0] ?? null,
        questionText: args.resolution.queryText,
      })
      : null;
    if (introAction) {
      actions.push({
        ...introAction,
        tone: "secondary",
      });
    }
    if (founderDocumentsHref) {
      actions.push({
        id: "open-founder-documents",
        label: "Open documents",
        href: founderDocumentsHref,
        tone: "secondary",
      });
    }
    actions.push(...buildAskRequestLoopActions({
      targetPortalIds: [founderPortalId],
      questionText: args.resolution.queryText,
      scopeLabel: founderTitle,
    }).map((action) => ({
      ...action,
      tone: "secondary" as const,
    })));
    const assignMentorAction = topMentorMatch
      ? buildAskAssignMentorAction({
        portalId: founderPortalId,
        mentorId: topMentorMatch.mentorId,
        mentorName: topMentorMatch.mentorName,
        founderLabel: founderDetail?.startupName ?? founderTitle,
        questionText: args.resolution.queryText,
      })
      : null;
    if (assignMentorAction) {
      actions.push({
        ...assignMentorAction,
        tone: "secondary",
      });
    }
    if (mentorWasCited && founderMentorsHref) {
      actions.push({
        id: "open-founder-mentors",
        label: "Open mentors in portal",
        href: founderMentorsHref,
        tone: "secondary",
      });
    }
    actions.push({
      id: "open-directory-query",
      label: "Open directory for this query",
      href: buildDirectoryHref(args.snapshot, args.resolution.queryText),
      tone: "secondary",
    });
    return actions;
  }

  if (citedFounderPortalIds.length > 0) {
    const firstPortalId = citedFounderPortalIds[0];
    const firstFounder = args.citedRefs.find((ref) => ref.portalId === firstPortalId);
    const firstFounderPortalHref = buildFounderPortalHref(args.snapshot, firstPortalId);
    actions.push({
      id: "open-first-cited-founder",
      label: `Open ${firstFounder?.title ?? "top cited founder"} portal`,
      href: firstFounderPortalHref ?? buildDirectoryHref(args.snapshot, firstFounder?.title ?? "founder portal"),
      tone: "primary",
    });
    actions.push({
      id: "open-directory-query",
      label: "Open directory for this query",
      href: buildDirectoryHref(args.snapshot, args.resolution.queryText),
      tone: "secondary",
    });
    return actions;
  }

  actions.push({
    id: "open-directory-query",
    label: "Open directory for this query",
    href: buildDirectoryHref(args.snapshot, args.resolution.queryText),
    tone: "primary",
  });
  return actions;
}

function buildFallbackUnavailableAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  reason: string;
}) {
  const freshness = buildFreshness(args.snapshot.generatedAt);
  const paths = buildAcceleratorWorkspacePaths(args.snapshot.tenantSlug);

  return {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status: "warning" as const,
    title: truncateQuestion(args.resolution.title),
    scopeSummary: "AI-assisted fallback unavailable",
    freshness,
    confidence: {
      label: "low" as const,
      score: 0.24,
      rationale: "The unsupported query could not use the tenant-scoped AI fallback, so the answer stays within the deterministic guardrails.",
    },
    blocks: [
      {
        kind: "paragraph",
        text: args.reason,
      },
      {
        kind: "paragraph",
        text: "Phase 1 Ask still supports stale profiles, low-signal profiles, cohort clusters, founder intros, mentor fits, campaign targets, recent changes, and founder summaries.",
      },
    ] satisfies AskAnswerBlock[],
    executionSteps: [
      {
        id: "scope",
        label: "Loaded the operator snapshot and checked the phase 1 intent registry",
        countLabel: `${args.snapshot.founderDetails.length} founders`,
      },
      {
        id: "guardrail",
        label: "Stopped before synthesizing an unsupported answer without the tenant AI fallback",
        detail: "policy or budget gate",
      },
    ] satisfies AskExecutionStep[],
    citations: [],
    artifacts: [],
    actions: [
      {
        id: "open-workspace",
        label: "Open operator workspace",
        href: paths.dashboard,
        tone: "primary",
      },
    ] satisfies AskAction[],
    generation: {
      mode: "deterministic" as const,
      provider: null,
      model: null,
      auditId: null,
    },
    exportData: null,
  } satisfies AskAnswerPayload;
}

function policyFailureReason(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (/disabled for this tenant/i.test(message)) {
    return "AI-assisted fallback is disabled for this tenant, so this unsupported question cannot be synthesized beyond the curated Ask registry yet.";
  }
  if (/budget has been exhausted/i.test(message)) {
    return "AI-assisted fallback is temporarily unavailable because this tenant's monthly AI budget has been exhausted.";
  }
  return null;
}

function finalizeLlmFallbackAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  evidence: AskFallbackEvidence;
  draft: AskLlmFallbackDraft | null | undefined;
  provider: string;
  model: string;
  auditId: string | null;
}): AskAnswerPayload | null {
  const draft = args.draft;
  if (!draft || typeof draft !== "object") return null;

  const evidenceById = new Map(args.evidence.refs.map((ref) => [ref.id, ref] as const));
  const rawBlocks = Array.isArray(draft.blocks)
    ? draft.blocks as NonNullable<AskLlmFallbackDraft["blocks"]>
    : [];
  const normalizedBlocks: AskAnswerBlock[] = rawBlocks
    .flatMap((block) => {
      const text = typeof block?.paragraph === "string" ? block.paragraph.trim() : "";
      if (!text) return [];
      const citationIds: string[] = Array.isArray(block?.citationIds)
        ? [...new Set(block.citationIds.filter((citationId: unknown): citationId is string => typeof citationId === "string" && evidenceById.has(citationId)))]
        : [];
      const normalizedBlock: AskAnswerBlock = {
        kind: "paragraph" as const,
        text,
        citationIds,
      };
      return [normalizedBlock];
    })
    .slice(0, 4);

  if (normalizedBlocks.length === 0) return null;

  while (normalizedBlocks.length < 2) {
    normalizedBlocks.push({
      kind: "paragraph",
      text: args.resolution.reason ?? "The evidence pack was too thin to support a stronger claim.",
      citationIds: [],
    });
  }

  const citedRefs = uniqueById(
    normalizedBlocks
      .flatMap((block) => block.citationIds ?? [])
      .map((citationId) => evidenceById.get(citationId))
      .filter((ref): ref is AskFallbackEvidenceRef => Boolean(ref)),
  );
  const citations: AskCitationRef[] = citedRefs.map((ref) => ({
    id: ref.id,
    kind: ref.kind,
    title: ref.title,
    summary: ref.summary,
    href: ref.href ?? null,
    portalId: ref.portalId ?? null,
    mentorId: ref.mentorId ?? null,
  }));

  let status = normalizeStatus(draft.status);
  let confidenceLabel = normalizeConfidence(draft.confidenceLabel, status);
  let confidenceRationale = typeof draft.confidenceRationale === "string" && draft.confidenceRationale.trim().length > 0
    ? draft.confidenceRationale.trim()
    : "The fallback answer was synthesized only from the bounded operator snapshot evidence pack.";

  if (status === "supported" && citations.length === 0) {
    status = "warning";
    confidenceLabel = "low";
    confidenceRationale = "The model drafted an answer without valid citations, so the result was downgraded to a warning.";
  }

  const scopeSummary = typeof draft.scopeSummary === "string" && draft.scopeSummary.trim().length > 0
    ? draft.scopeSummary.trim()
    : `Grounded in ${pluralize(citations.length, "citation")}`;
  const freshness = buildFreshness(args.snapshot.generatedAt);

  return {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status,
    title: truncateQuestion(args.resolution.title),
    scopeSummary,
    freshness,
    confidence: {
      label: confidenceLabel,
      score: confidenceScore(confidenceLabel),
      rationale: confidenceRationale,
    },
    blocks: normalizedBlocks,
    executionSteps: [
      {
        id: "scope",
        label: "Loaded the operator snapshot for the unsupported Ask query",
        countLabel: `${args.snapshot.founderDetails.length} founders · ${args.snapshot.mentors.length} mentors`,
      },
      {
        id: "rank",
        label: "Ranked a bounded evidence pack against the query",
        countLabel: `${args.evidence.refs.length} evidence refs`,
      },
      {
        id: "synthesize",
        label: "Synthesized only from cited evidence in the tenant AI fallback",
        detail: `${args.provider}:${args.model}`,
        countLabel: `${citations.length} citations`,
      },
    ],
    citations,
    artifacts: [],
    actions: buildFallbackActions({
      snapshot: args.snapshot,
      resolution: args.resolution,
      citedRefs,
    }),
    generation: {
      mode: "llm_fallback",
      provider: args.provider,
      model: args.model,
      auditId: args.auditId,
    },
    exportData: null,
  };
}

export async function buildAskLlmFallbackAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  signal?: AbortSignal;
}) {
  const evidence = buildAskFallbackEvidence(args);
  if (evidence.refs.length === 0) {
    return buildAskAnswer(args);
  }

  try {
    const completion = await generateJsonCompletion<AskLlmFallbackDraft>({
      tenantId: args.snapshot.tenantId,
      purpose: "accelerator_ask_unsupported_fallback",
      preferredProviders: ["openai", "anthropic"],
      modelByProvider: {
        openai: process.env.OPENAI_ACCELERATOR_ASK_MODEL || process.env.OPENAI_DEFAULT_MODEL || "gpt-4o-mini",
        anthropic: process.env.ANTHROPIC_ACCELERATOR_ASK_MODEL || process.env.ANTHROPIC_DEFAULT_MODEL || "claude-sonnet-4-20250514",
      },
      temperature: 0.1,
      maxTokens: 900,
      systemPrompt: [
        "You are an operator copilot fallback for unsupported accelerator Ask queries.",
        "Answer only from the provided evidence refs and never invent metrics, records, or telemetry.",
        "Every citation ID must come from the evidence list exactly as written.",
        "If evidence is weak or missing, return status warning or unsupported instead of guessing.",
        "Do not infer fundraising momentum, mentor demand, or login telemetry unless the evidence explicitly states it.",
        "Return JSON only with keys: status, scopeSummary, confidenceLabel, confidenceRationale, blocks.",
        "Each blocks item must use keys paragraph and citationIds.",
      ].join(" "),
      messages: [{
        role: "user",
        content: buildFallbackPrompt({
          evidence,
          resolution: args.resolution,
        }),
      }],
      metadata: {
        feature: "accelerator_ask",
        intentId: args.resolution.intentId,
      },
      signal: args.signal,
    });

    const answer = finalizeLlmFallbackAnswer({
      snapshot: args.snapshot,
      resolution: args.resolution,
      evidence,
      draft: completion.value,
      provider: completion.provider,
      model: completion.model,
      auditId: completion.auditId,
    });

    return answer
      ? withAskAnswerScope({
          answer,
          snapshot: args.snapshot,
          resolution: args.resolution,
        })
      : buildAskAnswer(args);
  } catch (error) {
    if (isAiAbortError(error)) {
      throw error;
    }
    const policyReason = policyFailureReason(error);
    if (policyReason) {
      return withAskAnswerScope({
        answer: buildFallbackUnavailableAnswer({
          snapshot: args.snapshot,
          resolution: args.resolution,
          reason: policyReason,
        }),
        snapshot: args.snapshot,
        resolution: args.resolution,
      });
    }
    return buildAskAnswer(args);
  }
}
