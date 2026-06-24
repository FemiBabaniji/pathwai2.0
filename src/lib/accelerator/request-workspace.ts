import type { SupabaseClient } from "@supabase/supabase-js";
import {
  loadFounderNotificationCampaignDeliveries,
} from "@/lib/accelerator/notifications/founder-campaign-deliveries";
import {
  loadFounderNotificationCampaignRecords,
} from "@/lib/accelerator/notifications/founder-campaign-records";
import { loadFounderNotificationCampaignTemplates } from "@/lib/accelerator/notifications/founder-campaign-templates";
import {
  readFounderQuestionnaireProfileFromPortalState,
} from "@/lib/accelerator/questionnaires";
import {
  loadAcceleratorQuestionnaireTemplates,
} from "@/lib/accelerator/questionnaire-templates";
import {
  computeAcceleratorRequestNextRunAt,
  formatAcceleratorRequestCadenceLabel,
} from "@/lib/accelerator/request-config";
import { buildAcceleratorRequestAnswerPreview } from "@/lib/accelerator/request-workspace-answer-preview";
import { isAcceleratorRequestTemplate, readAcceleratorRequestConfigForTemplate } from "@/lib/accelerator/requests";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";
import { buildTemplateOnlyRequestWorkspaceItems } from "./request-workspace-builders";
import {
  asRecord,
  buildFounderOptions,
  buildStatusCounts,
  campaignMatchesQuestionnaireTemplate,
  compareIso,
  computeRecipientStatus,
  countQuestions,
  deriveDueAt,
  draftMatchesQuestionnaireCampaign,
  normalizePortals,
  readCampaignMetadataCampaignId,
  readString,
  readStringArray,
  responseMatchesQuestionnaireCampaign,
} from "./request-workspace-shared";
import type {
  AcceleratorRequestCycle,
  AcceleratorRequestRecipientState,
  AcceleratorRequestWorkspace,
  AcceleratorRequestWorkspaceItem,
  PortalRow,
  TelemetryEvent,
} from "./request-workspace-types";

type QueryableDb = SupabaseClient;

export type {
  AcceleratorRequestCycle, AcceleratorRequestFounderOption, AcceleratorRequestRecipientState,
  AcceleratorRequestRecipientStatus, AcceleratorRequestWorkspace, AcceleratorRequestWorkspaceItem,
} from "./request-workspace-types";

const REQUEST_WORKSPACE_TTL_MS = 15 * 1000;

export async function loadAcceleratorRequestWorkspace(args: {
  db: QueryableDb;
  tenantId: string;
}): Promise<AcceleratorRequestWorkspace> {
  return readThroughRuntimeCache(
    buildRuntimeCacheKey(["accelerator-request-workspace", args.tenantId]),
    REQUEST_WORKSPACE_TTL_MS,
    async () => {
      const [templates, campaignTemplates, campaignRecords, index] = await Promise.all([
        loadAcceleratorQuestionnaireTemplates({ db: args.db, tenantId: args.tenantId }),
        loadFounderNotificationCampaignTemplates({ db: args.db, tenantId: args.tenantId }),
        loadFounderNotificationCampaignRecords({ db: args.db, tenantId: args.tenantId, limit: 500 }),
        loadTenantPortfolioIndex({
          db: args.db,
          tenantId: args.tenantId,
          requireRawDataPack: false,
          skipSlowRuntimeBackfill: true,
        }),
      ]);

      if (!index) {
        throw new Error("Failed to load tenant founder index for requests.");
      }

      const founders = buildFounderOptions(index.records);
      const requestTemplates = templates.filter(isAcceleratorRequestTemplate);
      if (requestTemplates.length === 0) {
        return {
          requests: [],
          founderCount: index.records.length,
          founders,
        };
      }

      const hasRequestCampaignRuns = requestTemplates.some((template) => (
        campaignRecords.some((record) => campaignMatchesQuestionnaireTemplate(record, template))
      ));
      if (!hasRequestCampaignRuns) {
        return {
          requests: buildTemplateOnlyRequestWorkspaceItems({
            templates: requestTemplates,
            campaignTemplates,
            founderCount: index.records.length,
          }),
          founderCount: index.records.length,
          founders,
        };
      }

      const portalsResult = await args.db
        .from("engagements")
        .select("id, slug, name, portal_state, portal_state_gated")
        .eq("tenant_id", args.tenantId)
        .neq("phase", "archived");
      if (portalsResult.error) {
        throw new Error(portalsResult.error.message || "Failed to load request workspace portals.");
      }

      const runIds = campaignRecords.map((record) => record.id);
      const deliveries = runIds.length > 0
        ? await loadFounderNotificationCampaignDeliveries({
            db: args.db,
            tenantId: args.tenantId,
            campaignIds: runIds,
          })
        : [];
      const portals = normalizePortals(portalsResult.data);
      const portalIds = portals.map((portal) => portal.id);
      const eventsResult = portalIds.length > 0
        ? await args.db
            .from("engagement_events")
            .select("engagement_id, event_type, payload, created_at")
            .in("engagement_id", portalIds)
            .in("event_type", ["founder_request_opened"])
        : { data: [], error: null };
      if (eventsResult.error) {
        throw new Error(eventsResult.error.message || "Failed to load request workspace telemetry.");
      }

      const portalsById = new Map(portals.map((portal) => [portal.id, portal] as const));
      const questionnaireStateByPortalId = new Map(
        portals.map((portal) => [portal.id, readFounderQuestionnaireProfileFromPortalState(portal.portalState)] as const),
      );
      const deliveriesByCampaignAndPortal = new Map(deliveries.map((delivery) => [`${delivery.campaignId}:${delivery.portalId}`, delivery] as const));
      const telemetryByCampaignAndPortal = new Map<string, TelemetryEvent[]>();

      for (const row of Array.isArray(eventsResult.data) ? eventsResult.data : []) {
        const record = row as Record<string, unknown>;
        const payload = asRecord(record.payload);
        const campaignId = readCampaignMetadataCampaignId(payload);
        const portalId = readString(record.engagement_id);
        if (!campaignId || !portalId) continue;
        const key = `${campaignId}:${portalId}`;
        telemetryByCampaignAndPortal.set(key, [
          ...(telemetryByCampaignAndPortal.get(key) ?? []),
          {
            portalId,
            eventType: readString(record.event_type),
            createdAt: readString(record.created_at),
            payload,
          },
        ]);
      }

      const founderByPortalId = new Map(index.records.map((record) => [record.portalId, record] as const));
      const requests = requestTemplates.map((template) => {
        const config = readAcceleratorRequestConfigForTemplate(template);
        const templateKey = `questionnaire:${template.questionnaireSlug}`;
        const campaignTemplate = campaignTemplates.find((entry) => entry.templateKey === templateKey) ?? null;
        const templateRuns = campaignRecords
          .filter((record) => campaignMatchesQuestionnaireTemplate(record, template))
          .sort((left, right) => compareIso(left.sentAt ?? left.scheduledAt ?? left.createdAt, right.sentAt ?? right.scheduledAt ?? right.createdAt));
        const cycles = templateRuns.map((campaign) => {
          const dueAt = deriveDueAt({ campaign });
          const targetPortalIds = campaign.targetPortalIds.length > 0
            ? campaign.targetPortalIds
            : readStringArray(campaign.metadata.targetPortalIds);
          const recipients = targetPortalIds.map((portalId) => {
            const founder = founderByPortalId.get(portalId) ?? null;
            const portal: PortalRow | null = portalsById.get(portalId) ?? null;
            const questionnaireState = questionnaireStateByPortalId.get(portalId);
            const response = (questionnaireState?.responses ?? [])
              .filter((entry) => responseMatchesQuestionnaireCampaign(entry, template, campaign))
              .sort((left, right) => compareIso(left.submittedAt, right.submittedAt))[0] ?? null;
            const draft = (questionnaireState?.drafts ?? [])
              .filter((entry) => draftMatchesQuestionnaireCampaign(entry, template, campaign))
              .sort((left, right) => compareIso(left.updatedAt, right.updatedAt))[0] ?? null;
            const telemetry = telemetryByCampaignAndPortal.get(`${campaign.id}:${portalId}`) ?? [];
            const openAt = telemetry
              .filter((entry) => entry.eventType === "founder_request_opened")
              .sort((left, right) => compareIso(left.createdAt, right.createdAt))[0]?.createdAt ?? null;
            const delivery = deliveriesByCampaignAndPortal.get(`${campaign.id}:${portalId}`) ?? null;
            const status = computeRecipientStatus({
              campaign,
              responseAt: response?.submittedAt ?? null,
              openAt,
              draftAt: draft?.updatedAt ?? null,
              delivery,
              dueAt,
            });
            const answerPreview = buildAcceleratorRequestAnswerPreview({
              draft,
              response,
              template,
            });

            return {
              answerPreview: answerPreview?.preview ?? null,
              answerPrompt: answerPreview?.prompt ?? null,
              answerSource: answerPreview?.source ?? null,
              portalId,
              portalSlug: portal?.slug ?? founder?.portalSlug ?? null,
              founderName: founder?.founderName ?? null,
              startupName: founder?.startupName ?? portal?.name ?? null,
              status,
              lastActivityAt: response?.submittedAt ?? draft?.updatedAt ?? openAt ?? delivery?.sentAt ?? delivery?.scheduledFor ?? campaign.sentAt ?? campaign.createdAt ?? null,
              submittedAt: response?.submittedAt ?? null,
              reminderCount: 0,
            } satisfies AcceleratorRequestRecipientState;
          });
          const statusCounts = buildStatusCounts(recipients);

          return {
            id: readString(campaign.metadata.cycleKey) ?? campaign.id,
            campaignId: campaign.id,
            cycleKey: readString(campaign.metadata.cycleKey) ?? campaign.id,
            cycleLabel: readString(campaign.metadata.cycleLabel) ?? campaign.subject,
            createdAt: campaign.createdAt ?? null,
            scheduledAt: campaign.scheduledAt ?? null,
            sentAt: campaign.sentAt ?? null,
            dueAt,
            targetCount: recipients.length,
            submittedCount: statusCounts.submitted,
            statusCounts,
            recipients,
          } satisfies AcceleratorRequestCycle;
        });

        const { questionCount, requiredCount } = countQuestions(template);
        const nextScheduledCycle = cycles.find((cycle) => (
          cycle.scheduledAt && Date.parse(cycle.scheduledAt) > Date.now()
        )) ?? null;

        return {
          template,
          requestType: config.requestType,
          cadenceLabel: formatAcceleratorRequestCadenceLabel(config),
          questionCount,
          requiredCount,
          recipientCount: config.targetMode === "specific_portals"
            ? config.targetPortalIds.length
            : cycles[0]?.targetCount ?? index.records.length,
          nextSendAt: nextScheduledCycle?.scheduledAt ?? computeAcceleratorRequestNextRunAt({ config })?.toISOString() ?? null,
          campaignTemplateId: campaignTemplate?.id ?? null,
          cycles,
        } satisfies AcceleratorRequestWorkspaceItem;
      }).sort((left, right) => compareIso(left.nextSendAt ?? left.template.updatedAt, right.nextSendAt ?? right.template.updatedAt));

      return {
        requests,
        founderCount: index.records.length,
        founders,
      };
    },
  );
}
