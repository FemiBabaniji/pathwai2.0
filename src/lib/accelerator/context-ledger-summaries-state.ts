import {
  buildAcceleratorContextLedger,
  DEFAULT_ACCELERATOR_CONTEXT_LEDGER_LIMIT,
} from "@/lib/accelerator/context-ledger";
import { summarizeFounderWidgetLabel } from "@/lib/accelerator/founder-profile-draft";
import type { AcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import type {
  PortfolioContextSubmission,
} from "@/lib/accelerator/portfolio/schema";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import {
  SummaryGroup,
  buildProposalBySubmissionId,
  buildQuarterParts,
  buildSummaryContentHash,
  buildSummaryGroupKey,
  buildSummaryVisibilityScope,
  compareCreatedAtDescending,
  readDateValue,
  resolveVisibilityScope,
} from "./context-ledger-summaries-shared";

export function buildSummaryGroups(args: {
  portfolioState?: PortfolioStoredState | null;
  recentWindow?: number;
}) {
  const proposalBySubmissionId = buildProposalBySubmissionId(args.portfolioState);
  const founderSubmissions = (args.portfolioState?.contextSubmissions ?? [])
    .filter((submission) => submission.actorType === "founder")
    .sort(compareCreatedAtDescending);
  const olderSubmissions = founderSubmissions.slice(args.recentWindow ?? DEFAULT_ACCELERATOR_CONTEXT_LEDGER_LIMIT);
  const groups = new Map<string, SummaryGroup>();

  for (const submission of olderSubmissions) {
    const proposal = proposalBySubmissionId.get(submission.id) ?? null;
    const visibilityScope = resolveVisibilityScope({
      submission,
      proposal,
    });
    if (visibilityScope === "private_to_pathwai") {
      continue;
    }

    const quarter = buildQuarterParts(submission.createdAt);
    const widgetId = submission.widgetId ?? proposal?.widgetIds[0] ?? null;
    const key = buildSummaryGroupKey({
      widgetId,
      quarterKey: quarter.key,
    });
    const existing = groups.get(key);

    if (existing) {
      existing.entries.push({
        submission,
        proposal,
        visibilityScope,
      });
      existing.visibilityScope = buildSummaryVisibilityScope([
        existing.visibilityScope,
        visibilityScope,
      ]);
      continue;
    }

    groups.set(key, {
      key,
      widgetId,
      widgetLabel: widgetId ? summarizeFounderWidgetLabel(widgetId) : null,
      quarterKey: quarter.key,
      quarterLabel: quarter.label,
      visibilityScope,
      contentHash: "",
      entries: [{
        submission,
        proposal,
        visibilityScope,
      }],
    });
  }

  return [...groups.values()]
    .map((group) => ({
      ...group,
      entries: [...group.entries].sort((left, right) => (
        right.submission.createdAt.localeCompare(left.submission.createdAt)
      )),
      contentHash: buildSummaryContentHash(group.entries),
    }))
    .sort((left, right) => (
      (readDateValue(right.entries[0]?.submission.createdAt) ?? 0)
      - (readDateValue(left.entries[0]?.submission.createdAt) ?? 0)
      || left.key.localeCompare(right.key)
    ));
}

export function buildNextPortfolioState(args: {
  portfolioState: PortfolioStoredState;
  summaries: readonly PortfolioContextSubmission[];
}) : PortfolioStoredState {
  const nonSummarySubmissions = (args.portfolioState.contextSubmissions ?? []).filter((submission) => (
    !(submission.actorType === "system" && submission.kind === "summary")
  ));

  return {
    ...args.portfolioState,
    contextSubmissions: [
      ...nonSummarySubmissions,
      ...args.summaries,
    ].sort(compareCreatedAtDescending),
  };
}

export function buildPersistedSnapshot(args: {
  rawSnapshot: Record<string, unknown>;
  portfolioState: PortfolioStoredState;
  now: string;
}) {
  const contextLedger = buildAcceleratorContextLedger({
    portfolioState: args.portfolioState,
    limit: DEFAULT_ACCELERATOR_CONTEXT_LEDGER_LIMIT,
    now: args.now,
  });
  const acceleratorDataPack = (args.rawSnapshot.acceleratorDataPack ?? {}) as Record<string, unknown>;
  const rawPortalDataPack = (args.rawSnapshot.portalDataPack ?? {}) as Record<string, unknown>;
  const portalDataPack = Object.keys(rawPortalDataPack).length > 0
    ? rawPortalDataPack
    : acceleratorDataPack;

  return {
    ...args.rawSnapshot,
    acceleratorDataPack: {
      ...acceleratorDataPack,
      contextLedger,
    },
    portalDataPack: {
      ...portalDataPack,
      contextLedger,
    },
    portfolioState: args.portfolioState,
    portalLedger: args.portfolioState,
  } satisfies AcceleratorPublishedSnapshot;
}
