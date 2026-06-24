import type { AcceleratorPortalIntakeReviewRecord } from "@/lib/accelerator/intake-review";
import type { FounderNotificationCampaignRecord } from "@/lib/accelerator/notifications/founder-campaign-records";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import type { FounderQuestionnaireResponse } from "@/lib/accelerator/portfolio/schema";
import type { AcceleratorQuestionnaireTemplateRecord } from "@/lib/accelerator/questionnaire-templates";
import type {
  AcceleratorQuestionnaireWorkspaceResponseRow,
  AcceleratorQuestionnaireWorkspaceResponseSummary,
  AcceleratorQuestionnaireWorkspaceTemplate,
  QuestionnairePortalRow,
} from "@/lib/accelerator/questionnaire-workspace-types";

type QuestionnaireResponseProfile = {
  responses: readonly FounderQuestionnaireResponse[];
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function compareIso(left: string | null | undefined, right: string | null | undefined) {
  return new Date(right ?? 0).getTime() - new Date(left ?? 0).getTime();
}

export function normalizePortalRows(data: unknown): QuestionnairePortalRow[] {
  if (!Array.isArray(data)) {
    return [];
  }

  return data
    .filter((entry) => entry && typeof entry === "object" && !Array.isArray(entry))
    .map((entry) => {
      const record = entry as Record<string, unknown>;
      return {
        id: String(record.id),
        slug: readString(record.slug),
        name: readString(record.name),
        portalState: loadPortalStateForViewer({
          portalState: record.portal_state,
          portalStateGated: record.portal_state_gated,
          viewer: {
            actorClass: "operator_owner",
          },
        }),
      } satisfies QuestionnairePortalRow;
    });
}

function campaignMatchesQuestionnaireTemplate(
  campaign: FounderNotificationCampaignRecord,
  template: AcceleratorQuestionnaireTemplateRecord,
) {
  return readString(campaign.metadata.questionnaireTemplateId) === template.id
    || readString(campaign.metadata.questionnaireTemplateSlug) === template.questionnaireSlug;
}

function responseMatchesQuestionnaireCampaign(args: {
  questionnaireId: string;
  campaignId: string | null;
  requestId: string;
  metadata?: Record<string, unknown>;
}, template: AcceleratorQuestionnaireTemplateRecord, campaign: FounderNotificationCampaignRecord) {
  const legacyCampaignId = readString(args.metadata?.requestId) ?? args.requestId;
  return args.questionnaireId === template.id && (
    args.campaignId === campaign.id
    || readString(args.metadata?.campaignId) === campaign.id
    || legacyCampaignId === campaign.id
  );
}

function buildResponseSummary(
  rows: readonly AcceleratorQuestionnaireWorkspaceResponseRow[],
): AcceleratorQuestionnaireWorkspaceResponseSummary {
  const responded = rows.filter((row) => row.status === "submitted" || row.status === "approved").length;
  const pending = rows.filter((row) => row.status === "pending" || row.status === "sent" || row.status === "scheduled").length;
  const inReview = rows.filter((row) => row.status === "in_review" || row.status === "needs_changes").length;
  const total = rows.length;
  return {
    responded,
    total,
    pending,
    inReview,
    responseRate: total > 0 ? Math.round((responded / total) * 100) : null,
  };
}

export function buildAcceleratorQuestionnaireWorkspaceTemplate(args: {
  template: AcceleratorQuestionnaireTemplateRecord;
  livePublicIntake: AcceleratorQuestionnaireTemplateRecord | null;
  intakeReviews: readonly AcceleratorPortalIntakeReviewRecord[];
  founderCampaignRecords: readonly FounderNotificationCampaignRecord[];
  portalsById: ReadonlyMap<string, QuestionnairePortalRow>;
  questionnaireStateByPortalId: ReadonlyMap<string, QuestionnaireResponseProfile>;
}): AcceleratorQuestionnaireWorkspaceTemplate {
  const responseRows: AcceleratorQuestionnaireWorkspaceResponseRow[] = [];
  const responseIds = new Set<string>();

  if (
    args.template.kind === "public_intake"
    && args.livePublicIntake
    && args.livePublicIntake.questionnaireSlug === args.template.questionnaireSlug
  ) {
    for (const review of args.intakeReviews) {
      const portal = args.portalsById.get(review.portalId);
      responseRows.push({
        id: review.id,
        templateId: args.template.id,
        templateSlug: args.template.questionnaireSlug,
        portalId: review.portalId,
        portalSlug: portal?.slug ?? null,
        founderName: readString(review.metadata.founderName),
        founderEmail: readString(review.metadata.founderEmail),
        startupName: readString(review.metadata.startupName) ?? portal?.name ?? null,
        status: review.status === "approved"
          ? "approved"
          : review.status === "needs_changes"
            ? "needs_changes"
            : review.status === "rejected"
              ? "rejected"
              : "in_review",
        source: "public_intake",
        sourceLabel: review.sourceKind,
        createdAt: review.createdAt,
        updatedAt: review.updatedAt,
        latestNotificationAt: null,
        latestAnswerAt: review.updatedAt,
        note: review.reviewNote,
      });
      responseIds.add(review.id);
    }
  }

  const matchingCampaigns = args.founderCampaignRecords.filter((record) => (
    campaignMatchesQuestionnaireTemplate(record, args.template)
  ));

  for (const campaign of matchingCampaigns) {
    for (const portalId of campaign.targetPortalIds) {
      const portal = args.portalsById.get(portalId);
      const latestResponse = (args.questionnaireStateByPortalId.get(portalId)?.responses ?? [])
        .filter((response) => responseMatchesQuestionnaireCampaign(response, args.template, campaign))
        .sort((left, right) => compareIso(left.submittedAt, right.submittedAt))[0] ?? null;
      const rowId = `${campaign.id}:${portalId}`;
      if (responseIds.has(rowId)) {
        continue;
      }

      responseRows.push({
        id: rowId,
        templateId: args.template.id,
        templateSlug: args.template.questionnaireSlug,
        portalId,
        portalSlug: portal?.slug ?? null,
        founderName: readString(latestResponse?.metadata?.founderName) ?? null,
        founderEmail: null,
        startupName: portal?.name ?? null,
        status: latestResponse
          ? "submitted"
          : campaign.status === "scheduled"
            ? "scheduled"
            : campaign.status === "sent"
              ? "pending"
              : "draft",
        source: "portal_request",
        sourceLabel: campaign.purpose,
        createdAt: campaign.createdAt,
        updatedAt: campaign.updatedAt,
        latestNotificationAt: campaign.sentAt ?? campaign.scheduledAt ?? campaign.createdAt,
        latestAnswerAt: latestResponse?.submittedAt ?? null,
        note: readString(campaign.metadata.action),
      });
      responseIds.add(rowId);
    }
  }

  const sortedRows = responseRows.sort((left, right) => (
    compareIso(
      left.latestAnswerAt ?? left.updatedAt ?? left.createdAt,
      right.latestAnswerAt ?? right.updatedAt ?? right.createdAt,
    )
  ));

  return {
    template: args.template,
    questionCount: args.template.sections.reduce((count, section) => count + section.blocks.length, 0),
    responseSummary: buildResponseSummary(sortedRows),
    responseRows: sortedRows,
  };
}
