import type { Dispatch, SetStateAction } from "react";
import type {
  FounderCampaignConsolePreset,
} from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type { FounderNotificationCampaignChannel } from "@/lib/accelerator/notifications/founder-campaigns";
import type { FounderQuestionnaireDefinition } from "@/lib/accelerator/portfolio";
import {
  submitCampaignStudioRun,
  updateCampaignStudioTemplate,
  type CampaignStudioTransport,
} from "./campaigns-client";
import { buildScheduledAtValue } from "./campaign-workflow-definitions";
import type { AudienceMode, CampaignNodeKey } from "./campaign-workflow-types";
import { humanizeCampaignStatus } from "./format";
import type {
  CampaignAction,
  FounderCampaignConsoleResponse,
} from "./types";

type SetState<T> = Dispatch<SetStateAction<T>>;

export function useCampaignStudioActions({
  activePreset,
  attachedAutomationPreset,
  attachedQuestionnaire,
  attachedQuestionnaireTemplateId,
  attachedQuestionnaireTemplateSlug,
  attachedQuestionnaireTemplateTitle,
  audienceMode,
  body,
  deliveryChannel,
  scheduledDate,
  scheduledTime,
  selectedPortalIds,
  selectedTemplateKey,
  presetMap,
  setPresets,
  setResult,
  setSelectedNode,
  setStatusMessage,
  setStatusTone,
  setSubmittingAction,
  setUpdatingTemplateKey,
  subject,
  transport,
}: {
  activePreset: FounderCampaignConsolePreset | null;
  attachedAutomationPreset: "weekly" | "quarterly" | "readiness_threshold" | "goal_completion" | null;
  attachedQuestionnaire: FounderQuestionnaireDefinition | null;
  attachedQuestionnaireTemplateId: string | null;
  attachedQuestionnaireTemplateSlug: string | null;
  attachedQuestionnaireTemplateTitle: string | null;
  audienceMode: AudienceMode;
  body: string;
  deliveryChannel: FounderNotificationCampaignChannel;
  scheduledDate: string;
  scheduledTime: string;
  selectedPortalIds: readonly string[];
  selectedTemplateKey: string;
  presetMap: ReadonlyMap<string, FounderCampaignConsolePreset>;
  setPresets: SetState<FounderCampaignConsolePreset[]>;
  setResult: SetState<FounderCampaignConsoleResponse | null>;
  setSelectedNode: SetState<CampaignNodeKey | null>;
  setStatusMessage: SetState<string | null>;
  setStatusTone: SetState<"error" | "success" | null>;
  setSubmittingAction: SetState<CampaignAction | null>;
  setUpdatingTemplateKey: SetState<string | null>;
  subject: string;
  transport: CampaignStudioTransport;
}) {
  function setPreset(
    templateKey: string,
    updater: (preset: FounderCampaignConsolePreset) => FounderCampaignConsolePreset,
  ) {
    setPresets((current) => current.map((preset) => (
      preset.templateKey === templateKey ? updater(preset) : preset
    )));
  }

  async function updateCampaignTemplateEnabled(args: {
    enabled: boolean;
    templateKey?: string;
  }) {
    const templateKey = args.templateKey ?? selectedTemplateKey;
    const preset = presetMap.get(templateKey) ?? null;
    if (!preset) return;

    const isSelectedTemplate = templateKey === selectedTemplateKey;
    const audience = isSelectedTemplate && audienceMode === "specific"
      ? "specific_portals"
      : preset.audience;
    const targetPortalIds = audience === "specific_portals"
      ? isSelectedTemplate
        ? [...selectedPortalIds]
        : [...preset.targetPortalIds]
      : [];
    const nextSubject = isSelectedTemplate ? subject : preset.subject;
    const nextBody = isSelectedTemplate ? body : preset.body;
    const nextDeliveryChannel = isSelectedTemplate ? deliveryChannel : preset.deliveryChannel;

    setUpdatingTemplateKey(templateKey);
    setStatusMessage(null);
    setStatusTone(null);

    try {
      const template = await updateCampaignStudioTemplate({
        audience,
        body: nextBody,
        deliveryChannel: nextDeliveryChannel,
        enabled: args.enabled,
        subject: nextSubject,
        targetPortalIds,
        templateKey,
        transport,
      });

      setPreset(templateKey, (current) => ({
        ...current,
        templateId: template.id ?? current.templateId,
        templateKey: template.templateKey ?? current.templateKey,
        audience: template.audience ?? current.audience,
        isActive: template.status !== "inactive",
        deliveryChannel: template.deliveryChannel,
        targetPortalIds: [...template.targetPortalIds],
        subject: template.subject,
        body: template.body,
      }));
      setResult(null);
      setStatusMessage(args.enabled ? "Campaign template activated." : "Campaign template deactivated.");
      setStatusTone("success");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to update the campaign template.");
      setStatusTone("error");
    } finally {
      setUpdatingTemplateKey(null);
    }
  }

  async function handleSubmit(
    action: CampaignAction,
    options?: { activateTemplate?: boolean },
  ) {
    if (!activePreset) return;
    if (audienceMode === "specific" && selectedPortalIds.length === 0) {
      setStatusMessage("Select at least one founder before running this campaign.");
      setStatusTone("error");
      return;
    }

    const scheduledAt = buildScheduledAtValue(scheduledDate, scheduledTime);
    if (action === "schedule" && !scheduledAt) {
      setStatusMessage("Choose a valid date and time before scheduling this workflow.");
      setStatusTone("error");
      setSelectedNode("outcome");
      return;
    }

    setSubmittingAction(action);
    setStatusMessage(null);
    setStatusTone(null);
    setResult(null);

    try {
      const audience = audienceMode === "specific" ? "specific_portals" : activePreset.audience;
      const payload = await submitCampaignStudioRun({
        action,
        audience,
        automationPreset: activePreset.purpose === "update_request" ? attachedAutomationPreset : null,
        body,
        deliveryChannel,
        purpose: activePreset.purpose,
        questionnaire: activePreset.purpose === "update_request" ? attachedQuestionnaire : null,
        questionnaireTemplateId: activePreset.purpose === "update_request" ? attachedQuestionnaireTemplateId : null,
        questionnaireTemplateSlug: activePreset.purpose === "update_request" ? attachedQuestionnaireTemplateSlug : null,
        questionnaireTemplateTitle: activePreset.purpose === "update_request" ? attachedQuestionnaireTemplateTitle : null,
        scheduledAt: action === "schedule" ? scheduledAt : null,
        subject,
        targetPortalIds: audienceMode === "specific" ? [...selectedPortalIds] : [],
        templateDescription: activePreset.description,
        templateEnabled: options?.activateTemplate ? true : activePreset.isActive,
        templateKey: activePreset.templateKey,
        templateSource: activePreset.source,
        templateTitle: activePreset.title,
        transport,
      });

      const runSummary = {
        id: payload.campaign.id,
        purpose: payload.campaign.purpose,
        status: payload.campaign.status,
        deliveryChannel: payload.campaign.deliveryChannel,
        targetCount: payload.targets.length,
        scheduledAt: payload.campaign.scheduledAt ?? null,
        sentAt: payload.campaign.sentAt ?? null,
        createdAt: payload.campaign.sentAt ?? payload.campaign.scheduledAt ?? new Date().toISOString(),
        templateKey: payload.template?.templateKey ?? activePreset.templateKey,
        source: activePreset.purpose === "update_request" && attachedQuestionnaireTemplateSlug
          ? "request_builder"
          : activePreset.source,
        questionnaireTemplateId: attachedQuestionnaireTemplateId,
        questionnaireTemplateSlug: attachedQuestionnaireTemplateSlug,
        questionnaireTemplateTitle: attachedQuestionnaireTemplateTitle,
        requestType: attachedAutomationPreset ? "recurring" : null,
        cycleKey: null,
        cycleLabel: null,
      };

      setPreset(activePreset.templateKey, (current) => ({
        ...current,
        templateId: payload.template?.id ?? current.templateId,
        templateKey: payload.template?.templateKey ?? current.templateKey,
        audience: payload.campaign.audience,
        isActive: payload.template ? payload.template.status !== "inactive" : current.isActive,
        deliveryChannel,
        targetPortalIds: payload.campaign.audience === "specific_portals"
          ? [...payload.campaign.targetPortalIds]
          : current.targetPortalIds,
        subject,
        body,
        targetCount: payload.targets.length > 0 ? payload.targets.length : current.targetCount,
        previewTargets: payload.targets.slice(0, 4),
        recentRuns: [
          runSummary,
          ...current.recentRuns.filter((run) => run.id !== runSummary.id),
        ].slice(0, 5),
      }));
      setResult(payload);
      setSelectedNode("outcome");
      setStatusMessage(`${humanizeCampaignStatus(payload.campaign.status)} for ${payload.targets.length} founder portal${payload.targets.length === 1 ? "" : "s"}.`);
      setStatusTone("success");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to run founder campaign.");
      setStatusTone("error");
      setSelectedNode("outcome");
    } finally {
      setSubmittingAction(null);
    }
  }

  return {
    handleSubmit,
    updateCampaignTemplateEnabled,
  };
}
