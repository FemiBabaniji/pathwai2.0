import type {
  OperatorWorkspaceRecord,
  OperatorWorkspaceTenantHealthStatus,
} from "@/lib/accelerator/operator-workspace";
import type {
  PathwaiFrameTone,
  PathwaiTagTone,
} from "@/lib/design-system/pathwai/style";
import type {
  AcceleratorOperatorWorkspaceSection,
  WorkspaceAttentionFilter,
  WorkspaceStatusFilter,
} from "./workspace-types";

export function formatCompactDate(value: string | null) {
  if (!value) return "No recent activity";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatTimestamp(value: string | null) {
  if (!value) return "No timestamp";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatPercentage(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "Pending";
  return `${Math.round(value)}%`;
}

export function formatScore(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "Pending";
  return `${Math.round(value)}/100`;
}

export function formatDurationHours(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "Pending";
  if (value >= 48) {
    return `${Math.round((value / 24) * 10) / 10}d`;
  }
  return `${Math.round(value * 10) / 10}h`;
}

export function formatDurationMinutes(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "Current";
  if (value >= 48 * 60) {
    return `${Math.round((value / (24 * 60)) * 10) / 10}d`;
  }
  if (value >= 60) {
    return `${Math.round((value / 60) * 10) / 10}h`;
  }
  return `${Math.max(1, Math.round(value))}m`;
}

export function buildSectionLabel(value: AcceleratorOperatorWorkspaceSection) {
  switch (value) {
    case "workspace_onboarding":
      return "Workspace onboarding";
    case "proposals":
      return "Proposal review";
    case "campaigns":
      return "Campaign studio";
    case "mentors":
      return "Mentors";
    case "recommendations":
      return "Recommendations";
    case "activity":
      return "Activity";
    default:
      return "Overview";
  }
}

export function buildAttentionFilterOptions(args: {
  records: readonly OperatorWorkspaceRecord[];
  searchQuery: string;
  statusFilter: WorkspaceStatusFilter;
  selectedFilter: WorkspaceAttentionFilter;
}) {
  const orderedKinds: WorkspaceAttentionFilter[] = [
    "all",
    "proposal_review_needed",
    "sparse_profile",
    "stale_profile",
    "missing_networking_intent",
    "high_value_match_opportunity",
    "campaign_followup_needed",
    "founder_requested_help",
  ];

  const availableKinds = new Set<WorkspaceAttentionFilter>(["all"]);
  for (const record of args.records) {
    for (const reason of record.attentionReasons) {
      availableKinds.add(reason.kind);
    }
  }

  return orderedKinds
    .filter((kind) => kind === "all" || availableKinds.has(kind) || kind === args.selectedFilter)
    .map((kind) => ({
      id: kind,
      label: kind === "all"
        ? "All reasons"
        : kind === "proposal_review_needed"
          ? "Proposal review"
          : kind === "sparse_profile"
            ? "Sparse profiles"
            : kind === "stale_profile"
              ? "Stale profiles"
              : kind === "missing_networking_intent"
                ? "Missing networking intent"
                : kind === "high_value_match_opportunity"
                  ? "Match opportunities"
                : kind === "campaign_followup_needed"
                  ? "Campaign follow-up"
                    : "Founder help requests",
      count: args.records.filter((record) => matchRecordAgainstFilters({
        record,
        searchQuery: args.searchQuery,
        statusFilter: args.statusFilter,
        attentionFilter: kind,
      })).length,
    }));
}

export function buildStatusFilterOptions(args: {
  records: readonly OperatorWorkspaceRecord[];
  attentionFilter: WorkspaceAttentionFilter;
  searchQuery: string;
}) {
  return ([
    { id: "all" as const, label: "All founders" },
    { id: "blocked" as const, label: "Blocked" },
    { id: "in_review" as const, label: "In review" },
    { id: "needs_attention" as const, label: "Needs attention" },
    { id: "healthy" as const, label: "Healthy" },
  ]).map((filter) => ({
    ...filter,
    count: args.records.filter((record) => matchRecordAgainstFilters({
      record,
      searchQuery: args.searchQuery,
      statusFilter: filter.id,
      attentionFilter: args.attentionFilter,
    })).length,
  }));
}

export function matchRecordAgainstFilters(args: {
  record: OperatorWorkspaceRecord;
  searchQuery: string;
  statusFilter: WorkspaceStatusFilter;
  attentionFilter: WorkspaceAttentionFilter;
}) {
  if (!matchesStatusFilter(args.record, args.statusFilter)) {
    return false;
  }

  if (!matchesAttentionFilter(args.record, args.attentionFilter)) {
    return false;
  }

  return matchesSearchQuery(args.record, args.searchQuery);
}

function matchesSearchQuery(record: OperatorWorkspaceRecord, searchQuery: string) {
  if (!searchQuery) return true;
  const haystack = [
    record.startupName,
    record.founderName ?? "",
    record.founderEmail ?? "",
    record.attentionReasons.map((reason) => reason.summary).join(" "),
  ].join(" ").toLowerCase();

  return haystack.includes(searchQuery);
}

function matchesStatusFilter(record: OperatorWorkspaceRecord, statusFilter: WorkspaceStatusFilter) {
  return statusFilter === "all" || record.status === statusFilter;
}

function matchesAttentionFilter(record: OperatorWorkspaceRecord, attentionFilter: WorkspaceAttentionFilter) {
  return attentionFilter === "all"
    || record.attentionReasons.some((reason) => reason.kind === attentionFilter);
}

export function buildStatusTagTone(value: OperatorWorkspaceRecord["status"]): PathwaiTagTone {
  switch (value) {
    case "healthy":
      return "success";
    case "in_review":
      return "accent";
    case "blocked":
    case "needs_attention":
    default:
      return "warning";
  }
}

export function buildStatusLabel(value: OperatorWorkspaceRecord["status"]) {
  return value.replace(/_/g, " ");
}

export function buildSeverityTagTone(value: "low" | "medium" | "high"): PathwaiTagTone {
  switch (value) {
    case "high":
    case "medium":
      return "warning";
    case "low":
    default:
      return "success";
  }
}

export function buildSeverityFrameTone(value: "low" | "medium" | "high"): PathwaiFrameTone {
  switch (value) {
    case "high":
    case "medium":
      return "warningSoft";
    case "low":
    default:
      return "successSoft";
  }
}

export function buildTenantHealthTagTone(value: OperatorWorkspaceTenantHealthStatus): PathwaiTagTone {
  switch (value) {
    case "blocked":
    case "needs_attention":
      return "warning";
    case "healthy":
    default:
      return "success";
  }
}

export function formatReasonKindLabel(value: string) {
  return value.replace(/_/g, " ");
}
