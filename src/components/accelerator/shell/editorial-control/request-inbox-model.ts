import type { FounderQuestionnaireSubmissionLogEntry, PortfolioFounderRequest } from "@/lib/accelerator/portfolio";
import type { PathwaiAwaitingRequestEntry } from "./types";
import { formatRequestDate, isDocumentRequestQuestionnaire } from "./utils";

export type RequestFilterValue = "all" | "requested" | "in_progress" | "review_needed";

export type RequestSortValue = "due_date" | "newest" | "alphabetical";

export type RequestCardModel = PathwaiAwaitingRequestEntry & {
  cadenceDetail: string | null;
  cadenceLabel: string | null;
  cadenceTone: "magic" | "neutral" | "success";
  detailChips: readonly string[];
  description: string | null;
  dueLabel: string | null;
  dueToneClassName: string;
  emphasis: "active" | "idle";
  kindLabel: string;
  progressLabel: string;
  questionCount: number;
  requiredCount: number;
  searchText: string;
  sourceInitials: string;
  sourceLabel: string;
  title: string;
};

export const REQUEST_FILTER_OPTIONS = [
  {
    value: "requested",
    label: "Awaiting",
    description: "Show newly requested items first.",
  },
  {
    value: "all",
    label: "All statuses",
    description: "Include every open request state.",
  },
  {
    value: "in_progress",
    label: "In progress",
    description: "Only show drafts you already started.",
  },
  {
    value: "review_needed",
    label: "Ready for review",
    description: "Focus on requests waiting for review.",
  },
] as const satisfies ReadonlyArray<{
  description: string;
  label: string;
  value: RequestFilterValue;
}>;

export const REQUEST_SORT_OPTIONS = [
  {
    value: "due_date",
    label: "Due date",
    description: "Prioritize the soonest deadlines.",
  },
  {
    value: "newest",
    label: "Newest",
    description: "Show the most recently created requests first.",
  },
  {
    value: "alphabetical",
    label: "A to Z",
    description: "Sort request titles alphabetically.",
  },
] as const satisfies ReadonlyArray<{
  description: string;
  label: string;
  value: RequestSortValue;
}>;

export function formatInboxCount(value: number, singular: string, plural: string) {
  return `${value} ${value === 1 ? singular : plural}`;
}

export function buildRequestCards(entries: readonly PathwaiAwaitingRequestEntry[]) {
  return entries.map((entry) => buildRequestCardModel(entry));
}

export function filterAndSortRequestCards(args: {
  cards: readonly RequestCardModel[];
  searchQuery: string;
  sortValue: RequestSortValue;
  statusFilter: RequestFilterValue;
}) {
  const normalizedSearchQuery = args.searchQuery.trim().toLowerCase();
  const filtered = args.cards.filter((entry) => {
    if (args.statusFilter !== "all" && entry.displayStatus !== args.statusFilter) {
      return false;
    }

    if (!normalizedSearchQuery) {
      return true;
    }

    return entry.searchText.includes(normalizedSearchQuery);
  });

  const dueRank = (request: PortfolioFounderRequest) => {
    if (!request.dueAt) return Number.POSITIVE_INFINITY;
    const value = Date.parse(request.dueAt);
    return Number.isFinite(value) ? value : Number.POSITIVE_INFINITY;
  };

  return [...filtered].sort((left, right) => {
    if (args.sortValue === "alphabetical") {
      return left.title.localeCompare(right.title) || left.request.id.localeCompare(right.request.id);
    }

    if (args.sortValue === "newest") {
      return Date.parse(right.request.createdAt) - Date.parse(left.request.createdAt);
    }

    return dueRank(left.request) - dueRank(right.request)
      || Date.parse(right.request.createdAt) - Date.parse(left.request.createdAt);
  });
}

export function countSubmittedThisWeek(entries: readonly FounderQuestionnaireSubmissionLogEntry[]) {
  const latestSubmittedAt = entries.reduce((latest, entry) => {
    const submittedAt = Date.parse(entry.submittedAt);
    return Number.isFinite(submittedAt) ? Math.max(latest, submittedAt) : latest;
  }, 0);
  const weekAgo = latestSubmittedAt - (7 * 86_400_000);

  return entries.filter((entry) => {
    const submittedAt = Date.parse(entry.submittedAt);
    return Number.isFinite(submittedAt) && submittedAt >= weekAgo;
  }).length;
}

export function cadencePillClassName(tone: RequestCardModel["cadenceTone"]) {
  switch (tone) {
    case "magic":
      return "border-[rgba(91,63,204,0.18)] bg-[rgba(91,63,204,0.08)] text-[#5B3FCC]";
    case "success":
      return "border-[rgba(31,122,77,0.18)] bg-[rgba(31,122,77,0.08)] text-[#1F7A4D]";
    default:
      return "border-[rgba(27,27,24,0.12)] bg-[#F6F5F2] text-[#6E6A64]";
  }
}

export function duePillClassName(label: string | null) {
  if (label === "Overdue") {
    return "border-[rgba(177,74,74,0.16)] bg-[#FBEAEA] text-[#B14A4A]";
  }

  if (label === "Today" || Boolean(label?.startsWith("in "))) {
    return "border-[rgba(155,106,20,0.16)] bg-[#FFF4E2] text-[#9B6A14]";
  }

  return "border-[rgba(27,27,24,0.12)] bg-[#F6F5F2] text-[#6E6A64]";
}

function buildRequestCadenceMeta(request: PortfolioFounderRequest) {
  const text = `${request.title} ${request.questionnaire?.title ?? ""}`.toLowerCase();
  if (text.includes("quarter")) return { label: "Quarterly", tone: "magic" as const };
  if (text.includes("week")) return { label: "Weekly", tone: "success" as const };
  if (text.includes("month")) return { label: "Monthly", tone: "neutral" as const };
  if (text.includes("ad hoc") || text.includes("ad-hoc") || request.purpose === "founder_help_request") {
    return { label: "Ad-hoc", tone: "neutral" as const };
  }
  return null;
}

function buildRequestSourceLabel(request: PortfolioFounderRequest, cadenceLabel: string | null) {
  const title = request.title.trim();
  if (/\bBFN\b/i.test(title)) return "BFN";
  if (request.purpose === "proposal_review") return "Pathwai";
  if (request.requestEventType === "founder_notification_delivery_sent" && cadenceLabel === "Quarterly") return "BFN";
  if (cadenceLabel === "Weekly") return "Pathwai";
  return "Pathwai";
}

function buildSourceInitials(sourceLabel: string) {
  if (sourceLabel.toUpperCase() === "BFN") return "BFN";
  if (sourceLabel.toLowerCase() === "pathwai") return "PW";

  const initials = sourceLabel
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.slice(0, 1).toUpperCase())
    .join("");
  return initials || "PW";
}

function buildRequestCardTitle(request: PortfolioFounderRequest) {
  return request.questionnaire?.title?.trim() || request.title.trim();
}

function countQuestionnaireBlocks(request: PortfolioFounderRequest) {
  const sections = request.questionnaire?.sections ?? [];
  return sections.reduce<number>((total, section) => total + section.blocks.length, 0);
}

function countRequiredQuestionnaireBlocks(request: PortfolioFounderRequest) {
  const sections = request.questionnaire?.sections ?? [];
  return sections.reduce<number>((total, section) => (
    total + section.blocks.reduce<number>((sectionTotal, block) => {
      if (block.kind === "question") return sectionTotal + (block.field.required ? 1 : 0);
      return sectionTotal + (block.required ? 1 : 0);
    }, 0)
  ), 0);
}

function pluralize(value: number, singular: string, plural = `${singular}s`) {
  return `${value} ${value === 1 ? singular : plural}`;
}

function buildCadenceDetail(args: {
  cadenceLabel: string | null;
  request: PortfolioFounderRequest;
}) {
  if (args.cadenceLabel) {
    return `${args.cadenceLabel} cycle`;
  }

  if (args.request.purpose === "founder_help_request") {
    return "Founder help request";
  }

  if (isDocumentRequestQuestionnaire(args.request.questionnaire)) {
    return "Document request";
  }

  if (args.request.questionnaire) {
    return "One-time questionnaire";
  }

  if (args.request.suggestedKind === "document") {
    return "Document request";
  }

  return "One-time update";
}

function buildRequestKindLabel(request: PortfolioFounderRequest) {
  if (isDocumentRequestQuestionnaire(request.questionnaire)) return "Document";
  if (request.questionnaire) return "Questionnaire";
  if (request.suggestedKind === "document") return "Document";
  if (request.suggestedKind === "context") return "Context";
  if (request.suggestedKind === "update") return "Update";
  return "Request";
}

function buildProgressLabel(entry: PathwaiAwaitingRequestEntry) {
  if (entry.displayStatus === "in_progress") {
    return `${Math.round(entry.progress * 100)}% complete`;
  }

  if (entry.displayStatus === "review_needed") {
    return "Ready for review";
  }

  return "Awaiting response";
}

function formatInboxDueLabel(value: string | null) {
  if (!value) {
    return { label: null, toneClassName: "text-[#8B857E]" };
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { label: null, toneClassName: "text-[#8B857E]" };
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDue = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfDue.getTime() - startOfToday.getTime()) / 86_400_000);

  if (diffDays < 0) return { label: "Overdue", toneClassName: "text-[#B14A4A]" };
  if (diffDays === 0) return { label: "Today", toneClassName: "text-[#8B857E]" };
  if (diffDays <= 2) return { label: `in ${diffDays}d`, toneClassName: "text-[#9B6A14]" };
  if (diffDays < 7) {
    return {
      label: new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date),
      toneClassName: "text-[#8B857E]",
    };
  }

  return { label: formatRequestDate(value), toneClassName: "text-[#8B857E]" };
}

function buildRequestCardModel(entry: PathwaiAwaitingRequestEntry): RequestCardModel {
  const cadence = buildRequestCadenceMeta(entry.request);
  const sourceLabel = buildRequestSourceLabel(entry.request, cadence?.label ?? null);
  const dueMeta = formatInboxDueLabel(entry.request.dueAt);
  const title = buildRequestCardTitle(entry.request);
  const description = entry.request.description?.trim() ?? null;
  const questionCount = countQuestionnaireBlocks(entry.request);
  const requiredCount = countRequiredQuestionnaireBlocks(entry.request);
  const cadenceDetail = buildCadenceDetail({
    cadenceLabel: cadence?.label ?? null,
    request: entry.request,
  });
  const kindLabel = buildRequestKindLabel(entry.request);
  const progressLabel = buildProgressLabel(entry);
  const hasUrgentDueLabel = dueMeta.label === "Today" || Boolean(dueMeta.label?.startsWith("in "));
  const emphasis = entry.displayStatus === "in_progress"
    || entry.request.status === "review_needed"
    || hasUrgentDueLabel
    ? "active"
    : "idle";
  const detailChips = [
    questionCount > 0 ? pluralize(questionCount, "block") : null,
    requiredCount > 0 ? pluralize(requiredCount, "required field", "required fields") : null,
    cadenceDetail,
  ].filter((value): value is string => Boolean(value));

  return {
    ...entry,
    cadenceDetail,
    cadenceLabel: cadence?.label ?? null,
    cadenceTone: cadence?.tone ?? "neutral",
    detailChips,
    description,
    dueLabel: dueMeta.label,
    dueToneClassName: dueMeta.toneClassName,
    emphasis,
    kindLabel,
    progressLabel,
    questionCount,
    requiredCount,
    searchText: [
      title,
      description,
      sourceLabel,
      cadence?.label ?? null,
      cadenceDetail,
      kindLabel,
      progressLabel,
      detailChips.join(" "),
      entry.request.title,
      entry.request.questionnaire?.title ?? null,
    ].filter((value): value is string => Boolean(value)).join(" ").toLowerCase(),
    sourceInitials: buildSourceInitials(sourceLabel),
    sourceLabel,
    title,
  };
}
