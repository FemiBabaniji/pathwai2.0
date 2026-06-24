import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildFounderQuestionnaireDefinitionFromTemplate,
  buildQuestionnaireCampaignTemplateKey,
  type AcceleratorQuestionnaireTemplateRecord,
} from "@/lib/accelerator/questionnaire-templates";
import {
  deleteFounderNotificationCampaignTemplate,
  upsertFounderNotificationCampaignTemplate,
} from "@/lib/accelerator/notifications/founder-campaign-templates";
import {
  buildAcceleratorRequestTemplateAudience,
  isAcceleratorRequestTemplate,
  readAcceleratorRequestConfigForTemplate,
} from "@/lib/accelerator/requests-shared";

export async function syncAcceleratorRequestCampaignTemplate(args: {
  db: SupabaseClient;
  tenantId: string;
  actorUserId: string;
  template: AcceleratorQuestionnaireTemplateRecord;
}) {
  const templateKey = buildQuestionnaireCampaignTemplateKey(args.template.questionnaireSlug);
  const questionnaire = buildFounderQuestionnaireDefinitionFromTemplate(args.template);

  if (!isAcceleratorRequestTemplate(args.template) || !questionnaire) {
    await deleteFounderNotificationCampaignTemplate({
      db: args.db,
      tenantId: args.tenantId,
      templateKey,
    });
    return null;
  }

  const config = readAcceleratorRequestConfigForTemplate(args.template);
  return upsertFounderNotificationCampaignTemplate({
    db: args.db,
    tenantId: args.tenantId,
    actorUserId: args.actorUserId,
    templateKey,
    purpose: "update_request",
    audience: buildAcceleratorRequestTemplateAudience(config),
    status: args.template.status === "live" ? "active" : "inactive",
    title: args.template.title,
    description: args.template.description,
    deliveryChannel: "portal",
    targetPortalIds: config.targetMode === "specific_portals" ? [...config.targetPortalIds] : [],
    subject: args.template.title,
    body: args.template.description,
    questionnaire,
    metadata: {
      questionnaireTemplateId: args.template.id,
      questionnaireTemplateSlug: args.template.questionnaireSlug,
      questionnaireTemplateTitle: args.template.title,
      source: "request_builder",
      requestType: config.requestType,
      launchMode: config.launchMode,
      targetMode: config.targetMode,
      scheduleSnapshot: config.schedule,
      reminders: config.reminders,
      automationFlags: config.automationFlags,
    },
  });
}
