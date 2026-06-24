import type {
  OperatorAttentionReason,
  OperatorWorkspaceFounderDetail,
  OperatorWorkspaceSnapshot,
} from "@/lib/accelerator/operator-workspace";
import type { FounderNotificationCampaignPurpose } from "@/lib/accelerator/notifications/founder-campaigns";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import { buildFounderPortalHref } from "../links";
import type {
  AskAction,
  AskAnswerBlock,
  AskAnswerPayload,
  AskBarChartArtifact,
  AskCitationRef,
  AskConfidenceLabel,
  AskExportData,
  AskMetricCardArtifact,
  AskRecordListArtifact,
  AskTableArtifact,
} from "../types";

export function formatDate(value: string | null | undefined) {
  if (!value) return "Unknown";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function normalizeLabel(value: string | null | undefined) {
  return value && value.trim().length > 0 ? value.trim() : "Unspecified";
}

export function buildFreshness(args: {
  generatedAt: string | null;
  records?: readonly { lastActivityAt: string | null }[];
}) {
  const generatedAt = args.generatedAt;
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

export function buildConfidence(args: {
  label: AskConfidenceLabel;
  score: number | null;
  rationale: string;
}) {
  return {
    label: args.label,
    score: args.score,
    rationale: args.rationale,
  };
}

export function withDeterministicGeneration(answer: AskAnswerPayload): AskAnswerPayload {
  return {
    ...answer,
    generation: {
      mode: "deterministic",
      provider: null,
      model: null,
      auditId: null,
    },
  };
}

export function compareRecency(left: { lastActivityAt: string | null }, right: { lastActivityAt: string | null }) {
  return Date.parse(right.lastActivityAt ?? "") - Date.parse(left.lastActivityAt ?? "");
}

export function filterByCohort(
  details: readonly OperatorWorkspaceFounderDetail[],
  cohortLabel?: string | null,
) {
  const normalized = cohortLabel?.trim().toLowerCase();
  if (!normalized) return [...details];
  return details.filter((detail) => (
    detail.record.cohort?.toLowerCase().includes(normalized)
  ));
}

export function countByLabel(items: readonly string[]) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const normalized = item.trim();
    if (!normalized) continue;
    counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((left, right) => right.value - left.value || left.label.localeCompare(right.label));
}

export function truncateQuestion(value: string) {
  return value.trim().slice(0, 96) || "Ask";
}

export function buildFounderHref(snapshot: OperatorWorkspaceSnapshot, portalId: string, section = "overview") {
  const portalHref = buildFounderPortalHref(
    snapshot,
    portalId,
    section === "mentors" || section === "documents" ? section : undefined,
  );
  if (portalHref) {
    return portalHref;
  }

  const paths = buildAcceleratorWorkspacePaths(snapshot.tenantSlug);
  const params = new URLSearchParams({
    portalId,
    section,
  });
  return `${paths.dashboard}?${params.toString()}`;
}

export function buildCampaignHref(args: {
  snapshot: OperatorWorkspaceSnapshot;
  purpose: FounderNotificationCampaignPurpose;
  portalIds: readonly string[];
}) {
  const paths = buildAcceleratorWorkspacePaths(args.snapshot.tenantSlug);
  const params = new URLSearchParams({
    open: "1",
    purpose: args.purpose,
    portals: args.portalIds.join(","),
  });
  return `${paths.campaigns}?${params.toString()}`;
}

export function buildDirectoryHref(snapshot: OperatorWorkspaceSnapshot, query: string) {
  const paths = buildAcceleratorWorkspacePaths(snapshot.tenantSlug);
  const params = new URLSearchParams({
    q: query,
  });
  return `${paths.directory}?${params.toString()}`;
}

export function readReason(
  detail: OperatorWorkspaceFounderDetail,
  kind: OperatorAttentionReason["kind"],
) {
  return detail.attentionReasons.find((reason) => reason.kind === kind) ?? null;
}

export function buildCitation(args: {
  id: string;
  kind: AskCitationRef["kind"];
  title: string;
  summary: string;
  href?: string | null;
  portalId?: string | null;
  mentorId?: string | null;
}) {
  return {
    id: args.id,
    kind: args.kind,
    title: args.title,
    summary: args.summary,
    href: args.href ?? null,
    portalId: args.portalId ?? null,
    mentorId: args.mentorId ?? null,
  } satisfies AskCitationRef;
}

export function buildBlocks(blocks: readonly AskAnswerBlock[]) {
  return blocks.filter((block) => block.text.trim().length > 0);
}

export function buildMetricArtifact(items: AskMetricCardArtifact["items"]) {
  return {
    kind: "metric_cards",
    items,
  } satisfies AskMetricCardArtifact;
}

export function buildBarArtifact(args: Omit<AskBarChartArtifact, "kind">) {
  return {
    kind: "bar_chart",
    ...args,
  } satisfies AskBarChartArtifact;
}

export function buildTableArtifact(args: Omit<AskTableArtifact, "kind">) {
  return {
    kind: "table",
    ...args,
  } satisfies AskTableArtifact;
}

export function buildRecordListArtifact(args: Omit<AskRecordListArtifact, "kind">) {
  return {
    kind: "record_list",
    ...args,
  } satisfies AskRecordListArtifact;
}

export function buildScopedFounderSet(
  details: readonly OperatorWorkspaceFounderDetail[],
  cohortLabel?: string | null,
) {
  const filtered = filterByCohort(details, cohortLabel);
  return {
    matchedCohort: filtered.length > 0,
    founders: filtered.length > 0 ? filtered : [...details],
  };
}

export function buildInitials(value: string | null | undefined) {
  const words = (value ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "NA";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return words.slice(0, 2).map((word) => word[0]?.toUpperCase() ?? "").join("");
}

export function activityAgeDays(value: string | null | undefined) {
  if (!value) return null;
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return null;
  return Math.max(0, Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24)));
}

export function hasKeyword(values: ReadonlyArray<string | null | undefined>, pattern: RegExp) {
  return values.some((value) => value ? pattern.test(value) : false);
}

export function isInvestorOpen(detail: OperatorWorkspaceFounderDetail) {
  return hasKeyword(detail.record.openTo, /\binvestor/i);
}

export function hasFundraisingSupport(detail: OperatorWorkspaceFounderDetail) {
  return hasKeyword(detail.record.supportAreas, /\bfundraising\b/i);
}

export function hasPitchSupport(detail: OperatorWorkspaceFounderDetail) {
  return hasKeyword(detail.record.supportAreas, /\bpitch|storytelling\b/i);
}

export function hasFundraisingContext(detail: OperatorWorkspaceFounderDetail) {
  return hasKeyword([
    detail.record.rawDataPack?.startup.externalFunding,
    detail.record.revenueStatus,
    ...detail.record.supportQuestions,
  ], /\brais|fund|seed|angel|investor|round\b/i);
}

export function readSupportReason(detail: OperatorWorkspaceFounderDetail) {
  return detail.record.supportQuestions[0]
    ?? detail.record.supportAreas[0]
    ?? readReason(detail, "stale_profile")?.summary
    ?? "Needs operator follow-up.";
}

export function readTopIndustry(detail: OperatorWorkspaceFounderDetail) {
  return detail.record.industries[0] ?? "General";
}

export function founderExportData(args: {
  filename: string;
  details: readonly OperatorWorkspaceFounderDetail[];
  reasonKind?: OperatorAttentionReason["kind"];
}) {
  return {
    filename: args.filename,
    columns: [
      { key: "startupName", label: "Startup" },
      { key: "founderName", label: "Founder" },
      { key: "cohort", label: "Cohort" },
      { key: "stage", label: "Stage" },
      { key: "lastActivityAt", label: "Last activity" },
      { key: "reason", label: "Reason" },
    ],
    rows: args.details.map((detail) => ({
      startupName: detail.startupName,
      founderName: detail.founderName ?? "",
      cohort: detail.record.cohort ?? "",
      stage: detail.stage ?? "",
      lastActivityAt: detail.record.lastActivityAt ?? "",
      reason: args.reasonKind ? (readReason(detail, args.reasonKind)?.summary ?? "") : "",
    })),
  } satisfies AskExportData;
}

export function emptyActions(snapshot: OperatorWorkspaceSnapshot) {
  const paths = buildAcceleratorWorkspacePaths(snapshot.tenantSlug);
  return [{
    id: "open-activity",
    label: "Open operator workspace",
    href: paths.dashboard,
    tone: "secondary",
  }] satisfies AskAction[];
}
