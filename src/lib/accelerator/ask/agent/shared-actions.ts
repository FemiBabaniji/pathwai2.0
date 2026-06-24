import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import {
  buildAskAssignMentorAction,
  buildAskDraftIntroAction,
  buildAskRequestLoopActions,
} from "../action-native";
import type {
  AskAction,
  AskFallbackEvidenceRef,
  AskIntentResolution,
  AskRelationshipCandidate,
} from "../types";
import {
  buildDirectoryHref,
  buildFounderPortalHref,
} from "../links";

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

export function buildAgentActions(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  citedRefs: readonly AskFallbackEvidenceRef[];
  relationshipCandidates?: readonly AskRelationshipCandidate[];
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
  const founderTitleByPortalId = new Map(
    args.snapshot.founderDetails.map((detail) => [detail.portalId, detail.startupName] as const),
  );

  if (args.resolution.intentId === "founder_intro_opportunities") {
    const topIntroCandidate = (args.relationshipCandidates ?? []).find((candidate) => (
      candidate.relationKind === "founder_intro"
      && candidate.sourceEntityType === "founder"
      && candidate.targetEntityType === "founder"
    )) ?? null;
    const introTargetPortalIds = uniqueById((args.relationshipCandidates ?? [])
      .filter((candidate) => (
        candidate.relationKind === "founder_intro"
        && candidate.targetEntityType === "founder"
      ))
      .map((candidate) => ({ id: candidate.targetEntityId })))
      .map((candidate) => candidate.id)
      .filter((portalId) => portalId !== founderPortalId)
      .slice(0, 3);

    if (founderPortalId) {
      const founderPortalHref = buildFounderPortalHref(args.snapshot, founderPortalId);
      if (founderPortalHref) {
        const sourceFounder = args.snapshot.founderDetails.find((detail) => detail.portalId === founderPortalId) ?? null;
        const matchedFounder = topIntroCandidate
          ? args.snapshot.founderDetails.find((detail) => detail.portalId === topIntroCandidate.targetEntityId) ?? null
          : null;
        const introAction = topIntroCandidate
          ? buildAskDraftIntroAction({
            sourcePortalId: founderPortalId,
            targetPortalId: topIntroCandidate.targetEntityId,
            sourceLabel: sourceFounder?.startupName ?? founderTitle,
            targetLabel: matchedFounder?.startupName ?? founderTitleByPortalId.get(topIntroCandidate.targetEntityId) ?? "matched founder",
            rationale: topIntroCandidate.reasons[0] ?? null,
            questionText: args.resolution.queryText,
          })
          : null;
        if (introAction) {
          actions.push({
            ...introAction,
            tone: "primary",
          });
        }
        actions.push({
          id: "open-source-founder-portal",
          label: `Open ${founderTitle} portal`,
          href: founderPortalHref,
          tone: introAction ? "secondary" : "primary",
        });
      }
    }

    for (const portalId of introTargetPortalIds) {
      const portalHref = buildFounderPortalHref(args.snapshot, portalId);
      if (!portalHref) continue;
      actions.push({
        id: `open-match-founder-${portalId}`,
        label: `Open ${(founderTitleByPortalId.get(portalId) ?? "matched founder")} portal`,
        href: portalHref,
        tone: actions.length === 0 ? "primary" : "secondary",
      });
    }

    if (actions.length > 0) {
      actions.push({
        id: "open-directory-query",
        label: "Open directory for this query",
        href: buildDirectoryHref(args.snapshot, args.resolution.queryText),
        tone: "secondary",
      });
      return actions;
    }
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
