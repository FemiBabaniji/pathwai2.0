import {
  computeAcceleratorRequestNextRunAt,
  formatAcceleratorRequestCadenceLabel,
} from "@/lib/accelerator/request-config";
import type { FounderNotificationCampaignTemplateRecord } from "@/lib/accelerator/notifications/founder-campaign-templates";
import { readAcceleratorRequestConfigForTemplate } from "@/lib/accelerator/requests";
import type { AcceleratorQuestionnaireTemplateRecord } from "@/lib/accelerator/questionnaire-templates";
import { compareIso, countQuestions } from "./request-workspace-shared";
import type { AcceleratorRequestWorkspaceItem } from "./request-workspace-types";

export function buildTemplateOnlyRequestWorkspaceItems(args: {
  templates: readonly AcceleratorQuestionnaireTemplateRecord[];
  campaignTemplates: readonly FounderNotificationCampaignTemplateRecord[];
  founderCount: number;
}) {
  return args.templates.map((template) => {
    const config = readAcceleratorRequestConfigForTemplate(template);
    const templateKey = `questionnaire:${template.questionnaireSlug}`;
    const campaignTemplate = args.campaignTemplates.find((entry) => entry.templateKey === templateKey) ?? null;
    const { questionCount, requiredCount } = countQuestions(template);

    return {
      template,
      requestType: config.requestType,
      cadenceLabel: formatAcceleratorRequestCadenceLabel(config),
      questionCount,
      requiredCount,
      recipientCount: config.targetMode === "specific_portals"
        ? config.targetPortalIds.length
        : args.founderCount,
      nextSendAt: computeAcceleratorRequestNextRunAt({ config })?.toISOString() ?? null,
      campaignTemplateId: campaignTemplate?.id ?? null,
      cycles: [],
    } satisfies AcceleratorRequestWorkspaceItem;
  }).sort((left, right) => compareIso(left.nextSendAt ?? left.template.updatedAt, right.nextSendAt ?? right.template.updatedAt));
}
