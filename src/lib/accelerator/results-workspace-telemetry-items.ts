import type {
  AcceleratorRequestFounderOption,
} from "@/lib/accelerator/request-workspace";
import type { FounderNotificationCampaignRecord } from "@/lib/accelerator/notifications/founder-campaign-records";
import {
  asRecord,
  buildCampaignLinks,
  buildSubmissionTags,
  founderLabel,
  readNumber,
  readString,
} from "./results-workspace-shared";
import type {
  OperatorFeedItem,
  RequestCycleLookup,
  TelemetryEventRow,
} from "./results-workspace-types";

export function buildTelemetryFeedItems(args: {
  rows: readonly TelemetryEventRow[];
  tenantSlug: string;
  founderByPortalId: ReadonlyMap<string, AcceleratorRequestFounderOption>;
  cycleLookupByCampaignId: ReadonlyMap<string, RequestCycleLookup>;
  campaignsById: ReadonlyMap<string, FounderNotificationCampaignRecord>;
}) {
  const items: OperatorFeedItem[] = [];

  for (const row of args.rows) {
    const payload = asRecord(row.payload);
    const campaignId = readString(payload.campaignId);
    const cycleLookup = campaignId ? args.cycleLookupByCampaignId.get(campaignId) ?? null : null;
    const campaign = campaignId ? args.campaignsById.get(campaignId) ?? null : null;
    const requestSlug = cycleLookup?.request.template.questionnaireSlug
      ?? readString(payload.questionnaireTemplateSlug)
      ?? readString(payload.requestSlug)
      ?? readString(campaign?.metadata.questionnaireTemplateSlug);
    const requestTitle = readString(payload.requestTitle)
      ?? readString(payload.questionnaireTitle)
      ?? cycleLookup?.request.template.title
      ?? campaign?.subject
      ?? "request";
    const founder = row.engagement_id ? args.founderByPortalId.get(row.engagement_id) ?? null : null;
    const links = campaign
      ? buildCampaignLinks({
          tenantSlug: args.tenantSlug,
          campaign,
          requestSlug,
          cycleKey: cycleLookup?.cycle.cycleKey ?? null,
        })
      : [];

    if (row.event_type === "founder_request_opened") {
      items.push({
        id: `request-opened:${campaignId ?? "unknown"}:${row.engagement_id ?? "unknown"}:${row.created_at ?? "unknown"}`,
        at: row.created_at,
        category: "request_opened",
        summary: `${founderLabel(founder)} opened ${requestTitle}`,
        detail: "Founder viewed the request from the portal inbox.",
        filterTags: ["all", "requests"],
        links,
        campaignId,
        requestSlug,
        cycleKey: cycleLookup?.cycle.cycleKey ?? null,
        founderPortalId: row.engagement_id,
        founderName: founder?.founderName ?? null,
        startupName: founder?.startupName ?? null,
      });
    }

    if (row.event_type === "founder_questionnaire_draft_saved") {
      const answerCount = readNumber(payload.answerCount);
      items.push({
        id: `request-draft:${campaignId ?? "unknown"}:${row.engagement_id ?? "unknown"}:${row.created_at ?? "unknown"}`,
        at: row.created_at,
        category: "request_draft_saved",
        summary: `${founderLabel(founder)} saved progress on ${requestTitle}`,
        detail: `${answerCount} answer${answerCount === 1 ? "" : "s"} saved in draft.`,
        filterTags: ["all", "requests"],
        links,
        campaignId,
        requestSlug,
        cycleKey: cycleLookup?.cycle.cycleKey ?? null,
        founderPortalId: row.engagement_id,
        founderName: founder?.founderName ?? null,
        startupName: founder?.startupName ?? null,
      });
    }

    if (row.event_type !== "founder_questionnaire_submitted") {
      continue;
    }

    items.push({
      id: `submission:${campaignId ?? "unknown"}:${row.engagement_id ?? "unknown"}:${row.created_at ?? "unknown"}`,
      at: row.created_at,
      category: "submission_received",
      summary: `${founderLabel(founder)} submitted ${requestTitle}`,
      detail: "The founder response is now available for operator review.",
      filterTags: buildSubmissionTags(requestSlug),
      links,
      campaignId,
      requestSlug,
      cycleKey: cycleLookup?.cycle.cycleKey ?? null,
      founderPortalId: row.engagement_id,
      founderName: founder?.founderName ?? null,
      startupName: founder?.startupName ?? null,
    });

    const changedPaths = Array.isArray(payload.changedCanonicalPaths)
      ? payload.changedCanonicalPaths.filter((value) => typeof value === "string" && value.trim().length > 0)
      : [];
    const mappedDraftKeys = Array.isArray(payload.mappedDraftKeys)
      ? payload.mappedDraftKeys.filter((value) => typeof value === "string" && value.trim().length > 0)
      : [];
    const changedCount = changedPaths.length + mappedDraftKeys.length;

    if (changedCount > 0) {
      items.push({
        id: `profile-updated:${campaignId ?? "unknown"}:${row.engagement_id ?? "unknown"}:${row.created_at ?? "unknown"}`,
        at: row.created_at,
        category: "profile_updated_from_submission",
        summary: `${founderLabel(founder)} profile updated from ${requestTitle}`,
        detail: `${changedCount} mapped field${changedCount === 1 ? "" : "s"} changed.`,
        filterTags: buildSubmissionTags(requestSlug),
        links,
        campaignId,
        requestSlug,
        cycleKey: cycleLookup?.cycle.cycleKey ?? null,
        founderPortalId: row.engagement_id,
        founderName: founder?.founderName ?? null,
        startupName: founder?.startupName ?? null,
      });
    }
  }

  return items;
}
