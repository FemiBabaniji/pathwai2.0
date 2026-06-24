import type {
  AcceleratorRequestFounderOption,
  AcceleratorRequestWorkspaceItem,
} from "@/lib/accelerator/request-workspace";
import type { FounderNotificationCampaignRecord } from "@/lib/accelerator/notifications/founder-campaign-records";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import type {
  OperatorFeedFilter,
  OperatorFeedItem,
  OperatorFeedItemLink,
  RequestCycleLookup,
} from "./results-workspace-types";

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export function compareIsoDesc(left: string | null | undefined, right: string | null | undefined) {
  return new Date(right ?? 0).getTime() - new Date(left ?? 0).getTime();
}

export function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

export function formatDateTime(value: string | null) {
  if (!value) return "Undated";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Undated";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function founderLabel(founder: AcceleratorRequestFounderOption | null) {
  return founder?.founderName ?? founder?.startupName ?? "Founder";
}

function buildCampaignHref(args: {
  tenantSlug: string;
  campaign: FounderNotificationCampaignRecord;
}) {
  const paths = buildAcceleratorWorkspacePaths(args.tenantSlug);
  const params = new URLSearchParams({
    open: "1",
    purpose: args.campaign.purpose,
  });
  const questionnaireSlug = readString(args.campaign.metadata.questionnaireTemplateSlug);
  if (questionnaireSlug) {
    params.set("questionnaire", questionnaireSlug);
  }
  return `${paths.campaigns}?${params.toString()}`;
}

function buildRequestHref(args: {
  tenantSlug: string;
  requestSlug: string | null;
  cycleKey?: string | null;
}) {
  if (!args.requestSlug) return null;
  const paths = buildAcceleratorWorkspacePaths(args.tenantSlug);
  const params = new URLSearchParams({
    request: args.requestSlug,
  });
  if (args.cycleKey) {
    params.set("cycle", args.cycleKey);
  }
  return `${paths.requests}?${params.toString()}`;
}

export function buildRequestCycleLookup(
  requests: readonly AcceleratorRequestWorkspaceItem[],
) {
  const lookup = new Map<string, RequestCycleLookup>();
  for (const request of requests) {
    for (const cycle of request.cycles) {
      lookup.set(cycle.campaignId, {
        request,
        cycle,
      });
    }
  }
  return lookup;
}

export function buildFounderLookup(founders: readonly AcceleratorRequestFounderOption[]) {
  return new Map(founders.map((founder) => [founder.portalId, founder] as const));
}

export function buildRequestOriginTags(requestSlug: string | null): readonly OperatorFeedFilter[] {
  return requestSlug ? ["all", "requests"] : ["all", "campaigns"];
}

export function buildFailureTags(requestSlug: string | null): readonly OperatorFeedFilter[] {
  return requestSlug ? ["all", "requests", "failures"] : ["all", "campaigns", "failures"];
}

export function buildSubmissionTags(requestSlug: string | null): readonly OperatorFeedFilter[] {
  return requestSlug ? ["all", "requests", "submissions"] : ["all", "submissions"];
}

export function buildCampaignLinks(args: {
  tenantSlug: string;
  campaign: FounderNotificationCampaignRecord;
  requestSlug: string | null;
  cycleKey?: string | null;
}) {
  const links: OperatorFeedItemLink[] = [];
  const requestHref = buildRequestHref({
    tenantSlug: args.tenantSlug,
    requestSlug: args.requestSlug,
    cycleKey: args.cycleKey ?? null,
  });
  if (requestHref) {
    links.push({
      href: requestHref,
      label: args.cycleKey ? "Open cycle" : "Open request",
    });
  }
  links.push({
    href: buildCampaignHref({
      tenantSlug: args.tenantSlug,
      campaign: args.campaign,
    }),
    label: "Open campaign",
  });
  return links;
}

export function buildCycleProgressItems(args: {
  requests: readonly AcceleratorRequestWorkspaceItem[];
  tenantSlug: string;
  campaignsById: ReadonlyMap<string, FounderNotificationCampaignRecord>;
}) {
  const items: OperatorFeedItem[] = [];

  for (const request of args.requests) {
    for (const cycle of request.cycles) {
      const requestSlug = request.template.questionnaireSlug;
      const percent = cycle.targetCount > 0
        ? Math.round((cycle.submittedCount / cycle.targetCount) * 100)
        : 0;
      const hasProgress = cycle.submittedCount > 0
        || cycle.statusCounts.in_progress > 0
        || cycle.statusCounts.opened > 0;
      const requestHref = buildRequestHref({
        tenantSlug: args.tenantSlug,
        requestSlug,
        cycleKey: cycle.cycleKey,
      });
      const campaign = args.campaignsById.get(cycle.campaignId) ?? null;

      if (hasProgress) {
        items.push({
          id: `cycle-progress:${cycle.cycleKey}`,
          at: cycle.recipients.map((recipient) => recipient.lastActivityAt).sort(compareIsoDesc)[0]
            ?? cycle.sentAt
            ?? cycle.createdAt,
          category: "cycle_progress",
          summary: `${request.template.title} · ${cycle.cycleLabel}: ${cycle.submittedCount} of ${cycle.targetCount} founders submitted`,
          detail: `${percent}% response rate · ${cycle.statusCounts.in_progress} in progress · ${cycle.statusCounts.opened} opened`,
          filterTags: ["all", "requests"],
          links: [
            ...(requestHref ? [{ href: requestHref, label: "Open cycle" }] : []),
            ...(campaign ? [{ href: buildCampaignHref({ tenantSlug: args.tenantSlug, campaign }), label: "Open campaign" }] : []),
          ],
          campaignId: cycle.campaignId,
          requestSlug,
          cycleKey: cycle.cycleKey,
          founderPortalId: null,
          founderName: null,
          startupName: null,
        });
      }

      if (cycle.dueAt && Date.parse(cycle.dueAt) < Date.now()) {
        items.push({
          id: `cycle-closed:${cycle.cycleKey}`,
          at: cycle.dueAt,
          category: "cycle_closed",
          summary: `${request.template.title} · ${cycle.cycleLabel} closed at ${percent}% response rate`,
          detail: `${cycle.submittedCount} of ${cycle.targetCount} founders submitted before close`,
          filterTags: ["all", "requests"],
          links: requestHref ? [{ href: requestHref, label: "Open cycle" }] : [],
          campaignId: cycle.campaignId,
          requestSlug,
          cycleKey: cycle.cycleKey,
          founderPortalId: null,
          founderName: null,
          startupName: null,
        });
      }
    }
  }

  return items;
}

export function dedupeOperatorFeedItems(items: readonly OperatorFeedItem[]) {
  return [...new Map(
    [...items]
      .sort((left, right) => compareIsoDesc(left.at, right.at))
      .map((item) => [item.id, item] as const),
  ).values()].slice(0, 120);
}

export function buildOperatorFeedCounts(items: readonly OperatorFeedItem[]) {
  return {
    all: items.length,
    campaigns: items.filter((item) => item.filterTags.includes("campaigns")).length,
    requests: items.filter((item) => item.filterTags.includes("requests")).length,
    submissions: items.filter((item) => item.filterTags.includes("submissions")).length,
    failures: items.filter((item) => item.filterTags.includes("failures")).length,
  } satisfies Record<OperatorFeedFilter, number>;
}
