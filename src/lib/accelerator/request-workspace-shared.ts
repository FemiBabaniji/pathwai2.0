import type { FounderCampaignDeliveryRecord } from "@/lib/accelerator/notifications/founder-campaign-deliveries";
import type { FounderNotificationCampaignRecord } from "@/lib/accelerator/notifications/founder-campaign-records";
import type { AcceleratorQuestionnaireTemplateRecord } from "@/lib/accelerator/questionnaire-templates";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import { readTemplateBlocks } from "@/lib/accelerator/request-workspace-template-blocks";
import type {
  AcceleratorRequestFounderOption,
  AcceleratorRequestRecipientState,
  AcceleratorRequestRecipientStatus,
  PortalRow,
} from "./request-workspace-types";

type JsonRecord = Record<string, unknown>;

export function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

export function compareIso(left: string | null | undefined, right: string | null | undefined) {
  return new Date(right ?? 0).getTime() - new Date(left ?? 0).getTime();
}

export function normalizePortals(data: unknown) {
  if (!Array.isArray(data)) return [] as PortalRow[];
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
      } satisfies PortalRow;
    });
}

export function buildFounderOptions(indexRecords: readonly {
  portalId: string;
  portalSlug: string;
  founderName: string | null;
  startupName: string;
  stage?: string | null;
  cohort?: string | null;
}[]) {
  return indexRecords
    .map((record) => ({
      portalId: record.portalId,
      portalSlug: record.portalSlug,
      founderName: record.founderName,
      startupName: record.startupName,
      stage: record.stage ?? null,
      cohort: record.cohort ?? null,
    } satisfies AcceleratorRequestFounderOption))
    .sort((left, right) => (
      (left.startupName || "").localeCompare(right.startupName || "")
      || (left.founderName || "").localeCompare(right.founderName || "")
    ));
}

export function readCampaignMetadataCampaignId(payload: JsonRecord) {
  return readString(payload.campaignId) ?? readString(asRecord(payload.campaign).id);
}

function readQuestionnaireEntryLegacyCampaignId(args: {
  requestId: string;
  metadata?: Record<string, unknown>;
}) {
  return readString(args.metadata?.requestId) ?? args.requestId;
}

export function campaignMatchesQuestionnaireTemplate(
  campaign: FounderNotificationCampaignRecord,
  template: AcceleratorQuestionnaireTemplateRecord,
) {
  return readString(campaign.metadata.questionnaireTemplateId) === template.id
    || readString(campaign.metadata.questionnaireTemplateSlug) === template.questionnaireSlug;
}

export function responseMatchesQuestionnaireCampaign(args: {
  questionnaireId: string;
  campaignId: string | null;
  requestId: string;
  metadata?: Record<string, unknown>;
}, template: AcceleratorQuestionnaireTemplateRecord, campaign: FounderNotificationCampaignRecord) {
  return args.questionnaireId === template.id && (
    args.campaignId === campaign.id
    || readString(args.metadata?.campaignId) === campaign.id
    || readQuestionnaireEntryLegacyCampaignId(args) === campaign.id
  );
}

export function draftMatchesQuestionnaireCampaign(args: {
  questionnaireId: string;
  campaignId: string | null;
  requestId: string;
  metadata?: Record<string, unknown>;
}, template: AcceleratorQuestionnaireTemplateRecord, campaign: FounderNotificationCampaignRecord) {
  return args.questionnaireId === template.id && (
    args.campaignId === campaign.id
    || readString(args.metadata?.campaignId) === campaign.id
    || readQuestionnaireEntryLegacyCampaignId(args) === campaign.id
  );
}

export function countQuestions(template: AcceleratorQuestionnaireTemplateRecord) {
  const blocks = readTemplateBlocks(template);
  return {
    questionCount: blocks.length,
    requiredCount: blocks.filter((block) => (
      block.kind === "question" ? block.field.required : block.required
    )).length,
  };
}

export function deriveDueAt(args: {
  campaign: FounderNotificationCampaignRecord;
}) {
  const explicit = readString(args.campaign.metadata.dueAt);
  if (explicit) return explicit;
  return readString(asRecord(args.campaign.metadata.scheduleSnapshot).scheduledAt)
    ?? args.campaign.sentAt
    ?? args.campaign.scheduledAt
    ?? null;
}

export function buildStatusCounts(recipients: readonly AcceleratorRequestRecipientState[]) {
  return recipients.reduce<Record<AcceleratorRequestRecipientStatus, number>>((counts, recipient) => ({
    ...counts,
    [recipient.status]: counts[recipient.status] + 1,
  }), {
    not_sent: 0,
    sent: 0,
    opened: 0,
    in_progress: 0,
    submitted: 0,
    overdue: 0,
  });
}

function isOverdue(dueAt: string | null) {
  return dueAt ? Date.parse(dueAt) < Date.now() : false;
}

export function computeRecipientStatus(args: {
  campaign: FounderNotificationCampaignRecord;
  responseAt: string | null;
  openAt: string | null;
  draftAt: string | null;
  delivery: FounderCampaignDeliveryRecord | null;
  dueAt: string | null;
}): AcceleratorRequestRecipientStatus {
  if (args.responseAt) {
    return "submitted";
  }
  if (args.draftAt) {
    return isOverdue(args.dueAt) ? "overdue" : "in_progress";
  }
  if (args.openAt) {
    return isOverdue(args.dueAt) ? "overdue" : "opened";
  }
  if (!args.delivery || args.campaign.status === "scheduled") {
    return "not_sent";
  }
  if (isOverdue(args.dueAt)) {
    return "overdue";
  }
  return "sent";
}
