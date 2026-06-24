import type {
  PortfolioContextSubmission,
  PortfolioContextVisibilityScope,
  PortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio/schema";
import { readPortfolioContextVisibilityScope, truncatePortfolioCopy } from "@/lib/accelerator/portfolio/schema";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import { stableHash } from "@/lib/stable-json";

export type SummaryGroup = {
  key: string;
  widgetId: PortfolioContextSubmission["widgetId"];
  widgetLabel: string | null;
  quarterKey: string;
  quarterLabel: string;
  visibilityScope: PortfolioContextVisibilityScope;
  contentHash: string;
  entries: Array<{
    submission: PortfolioContextSubmission;
    proposal: PortfolioEnrichmentProposal | null;
    visibilityScope: PortfolioContextVisibilityScope;
  }>;
};

export function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function readDateValue(value: string | null | undefined) {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function compareCreatedAtDescending(
  left: Pick<PortfolioContextSubmission, "createdAt">,
  right: Pick<PortfolioContextSubmission, "createdAt">,
) {
  return right.createdAt.localeCompare(left.createdAt);
}

export function buildProposalBySubmissionId(portfolioState?: PortfolioStoredState | null) {
  return new Map(
    (portfolioState?.proposals ?? [])
      .filter((proposal) => typeof proposal.sourceSubmissionId === "string" && proposal.sourceSubmissionId.length > 0)
      .map((proposal) => [proposal.sourceSubmissionId as string, proposal] as const),
  );
}

export function resolveVisibilityScope(args: {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal | null;
}) {
  return readPortfolioContextVisibilityScope(
    args.submission.metadata?.visibilityScope ?? args.proposal?.metadata?.visibilityScope,
    args.submission.kind === "context" ? "ai_only" : "publishable_to_portal",
  );
}

export function buildQuarterParts(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return {
      key: "unknown-quarter",
      label: "Unknown quarter",
    };
  }

  const quarter = Math.floor(parsed.getUTCMonth() / 3) + 1;
  const year = parsed.getUTCFullYear();
  return {
    key: `${year}-Q${quarter}`,
    label: `Q${quarter} ${year}`,
  };
}

export function buildSummaryVisibilityScope(values: readonly PortfolioContextVisibilityScope[]) {
  return values.includes("ai_only") ? "ai_only" : "publishable_to_portal";
}

export function buildSummaryContentHash(group: SummaryGroup["entries"]) {
  return stableHash(group.map((entry) => ({
    submissionId: entry.submission.id,
    createdAt: entry.submission.createdAt,
    kind: entry.submission.kind,
    widgetId: entry.submission.widgetId ?? null,
    visibilityScope: entry.visibilityScope,
    text: readString(entry.submission.text),
    fileRef: readString(entry.submission.fileRef),
    proposalId: entry.proposal?.id ?? null,
    proposalSummary: readString(entry.proposal?.summary),
  })));
}

export function buildSummaryGroupKey(args: {
  widgetId: PortfolioContextSubmission["widgetId"];
  quarterKey: string;
}) {
  return `${args.widgetId ?? "unassigned"}:${args.quarterKey}`;
}

export function buildFallbackSummaryText(group: SummaryGroup) {
  const highlights = group.entries
    .flatMap((entry) => [
      readString(entry.submission.text),
      readString(entry.proposal?.summary),
    ])
    .filter((value, index, values): value is string => Boolean(value) && values.indexOf(value) === index)
    .slice(0, 3)
    .map((value) => truncatePortfolioCopy(value, 120));

  const lead = group.widgetLabel
    ? `${group.quarterLabel} ${group.widgetLabel.toLowerCase()} summary`
    : `${group.quarterLabel} founder context summary`;
  return highlights.length > 0
    ? `${lead}: ${highlights.join(" ")}`
    : `${lead}: older founder context was condensed for retrieval.`;
}

export function buildSummaryPrompt(group: SummaryGroup) {
  return group.entries
    .map((entry, index) => [
      `${index + 1}. ${entry.submission.createdAt}`,
      `Kind: ${entry.submission.kind}`,
      `Visibility: ${entry.visibilityScope}`,
      entry.submission.text ? `Submission: ${entry.submission.text}` : null,
      entry.proposal?.summary ? `Proposal summary: ${entry.proposal.summary}` : null,
      entry.submission.fileRef ? `Attachment: ${entry.submission.fileRef}` : null,
    ].filter(Boolean).join("\n"))
    .join("\n\n");
}

export function findExistingSummarySubmission(args: {
  summaries: readonly PortfolioContextSubmission[];
  group: SummaryGroup;
}) {
  return args.summaries.find((submission) => {
    const metadata = asRecord(submission.metadata);
    return readString(metadata.summaryGroupKey) === args.group.key
      && readString(metadata.summaryContentHash) === args.group.contentHash;
  }) ?? args.summaries.find((submission) => {
    const metadata = asRecord(submission.metadata);
    return readString(metadata.summaryGroupKey) === args.group.key;
  }) ?? null;
}

export function buildSummarySubmission(args: {
  portalId: string;
  existing: PortfolioContextSubmission | null;
  group: SummaryGroup;
  summaryText: string;
  now: string;
}) : PortfolioContextSubmission {
  const latestCreatedAt = args.group.entries
    .map((entry) => entry.submission.createdAt)
    .sort((left, right) => right.localeCompare(left))[0] ?? args.now;

  return {
    id: args.existing?.id ?? crypto.randomUUID(),
    portalId: args.portalId,
    actorId: null,
    actorType: "system",
    kind: "summary",
    widgetId: args.group.widgetId ?? null,
    text: readString(args.summaryText) ?? buildFallbackSummaryText(args.group),
    fileRef: null,
    metadata: {
      visibilityScope: args.group.visibilityScope,
      summaryGroupKey: args.group.key,
      summaryGroupQuarterKey: args.group.quarterKey,
      summaryGroupQuarterLabel: args.group.quarterLabel,
      summaryContentHash: args.group.contentHash,
      summarySourceSubmissionIds: args.group.entries.map((entry) => entry.submission.id),
      summarySourceCount: args.group.entries.length,
      summaryGeneratedAt: args.now,
      summaryWidgetId: args.group.widgetId ?? null,
      summaryWidgetLabel: args.group.widgetLabel,
    },
    createdAt: latestCreatedAt,
  };
}

export function sortSummarySubmissions(values: readonly PortfolioContextSubmission[]) {
  return [...values].sort((left, right) => {
    const leftGroupKey = readString(asRecord(left.metadata).summaryGroupKey) ?? "";
    const rightGroupKey = readString(asRecord(right.metadata).summaryGroupKey) ?? "";
    return leftGroupKey.localeCompare(rightGroupKey) || left.id.localeCompare(right.id);
  });
}
