import {
  buildDefaultAcceleratorRequestConfig,
  computeAcceleratorRequestNextRunAt,
  formatAcceleratorRequestCadenceLabel,
  isRecurringAcceleratorRequest,
  normalizeAcceleratorRequestConfig,
  type AcceleratorRequestConfig,
  type AcceleratorRequestTargetMode,
} from "@/lib/accelerator/request-config";
import type { AcceleratorQuestionnaireTemplateRecord } from "@/lib/accelerator/questionnaire-templates";
import type { FounderNotificationCampaignTarget } from "@/lib/accelerator/notifications/founder-campaigns";

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function isAcceleratorRequestTemplate(
  template: AcceleratorQuestionnaireTemplateRecord,
) {
  return template.deliveryMode === "portal_request" && template.kind !== "public_intake";
}

export function readAcceleratorRequestConfigForTemplate(
  template: AcceleratorQuestionnaireTemplateRecord,
) {
  return normalizeAcceleratorRequestConfig({
    distribution: template.distribution,
    defaultRequestType: template.kind === "recurring_check_in" ? "recurring" : "one_time",
  }) ?? buildDefaultAcceleratorRequestConfig(
    template.kind === "recurring_check_in" ? "recurring" : "one_time",
  );
}

export function buildAcceleratorRequestTemplateAudience(
  config: AcceleratorRequestConfig,
): AcceleratorRequestTargetMode {
  return config.targetMode;
}

export function buildAcceleratorRequestScheduleSummary(
  config: AcceleratorRequestConfig,
) {
  if (config.requestType === "one_time") {
    return config.schedule.scheduledAt
      ? `One-time · ${config.schedule.scheduledAt}`
      : "One-time";
  }

  const label = formatAcceleratorRequestCadenceLabel(config);
  const sendTime = config.schedule.sendTime ?? "09:00";
  const dueDay = config.schedule.dueDay ?? 1;
  return `${label} · due ${dueDay} · ${sendTime}`;
}

export function buildAcceleratorRequestCycleWindow(
  template: AcceleratorQuestionnaireTemplateRecord,
) {
  const config = readAcceleratorRequestConfigForTemplate(template);
  return {
    config,
    recurring: isRecurringAcceleratorRequest(config),
    nextRunAt: computeAcceleratorRequestNextRunAt({ config }),
  };
}

export function buildRequestRecipientLookup(
  targets: readonly FounderNotificationCampaignTarget[],
) {
  return new Map(targets.map((target) => [target.portalId, target] as const));
}
