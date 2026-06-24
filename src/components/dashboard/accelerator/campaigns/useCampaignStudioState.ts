import { useMemo, useState } from "react";
import type {
  FounderCampaignConsoleData,
  FounderCampaignConsolePreset,
} from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type { FounderNotificationCampaignChannel } from "@/lib/accelerator/notifications/founder-campaigns";
import type { FounderQuestionnaireDefinition } from "@/lib/accelerator/portfolio";
import {
  DEFAULT_CAMPAIGN_STUDIO_TRANSPORT,
  type CampaignStudioTransport,
} from "./campaigns-client";
import {
  DEFAULT_CAMPAIGN_WORKSPACE_UI_CONFIG,
  type CampaignWorkspaceUiConfig,
} from "./campaigns-ui";
import {
  readWorkflowDefinition,
  readStatusTone,
} from "./campaign-workflow-definitions";
import type {
  AudienceMode,
  CampaignNodeKey,
  CampaignView,
} from "./campaign-workflow-types";
import {
  buildPresetMap,
  resolveDefaultDeliveryChannel,
} from "./format";
import type {
  CampaignAction,
  FounderCampaignConsoleResponse,
} from "./types";
import {
  clonePreset,
  resolveInitialTemplateKey,
  toPortalListItems,
} from "./campaign-studio-state-helpers";
import { useCampaignStudioActions } from "./useCampaignStudioActions";

export type CampaignStudioInitialDraft = {
  initialNode?: CampaignNodeKey | null;
  openWorkflow?: boolean;
  purpose: FounderCampaignConsolePreset["purpose"];
  templateKey?: string | null;
  targetPortalIds?: readonly string[];
  questionnaire?: FounderQuestionnaireDefinition | null;
  questionnaireTemplateId?: string | null;
  questionnaireTemplateSlug?: string | null;
  questionnaireTemplateTitle?: string | null;
  automationPreset?: "weekly" | "quarterly" | "readiness_threshold" | "goal_completion" | null;
};

export function useCampaignStudioState(
  seed: FounderCampaignConsoleData,
  initialDraft?: CampaignStudioInitialDraft | null,
  options?: {
    transport?: CampaignStudioTransport;
    uiConfig?: CampaignWorkspaceUiConfig;
  },
) {
  const transport = options?.transport ?? DEFAULT_CAMPAIGN_STUDIO_TRANSPORT;
  const uiConfig = options?.uiConfig ?? DEFAULT_CAMPAIGN_WORKSPACE_UI_CONFIG;
  const [presets, setPresets] = useState<FounderCampaignConsolePreset[]>(() => (
    seed.presets.map(clonePreset)
  ));
  const presetMap = useMemo(() => buildPresetMap(presets), [presets]);
  const defaultPreset = presets[0] ?? null;
  const initialTemplateKey = resolveInitialTemplateKey({
    defaultPreset,
    initialDraft,
    presets,
  });
  const initialActivePreset = presetMap.get(initialTemplateKey) ?? defaultPreset;
  const [selectedTemplateKey, setSelectedTemplateKey] = useState(initialTemplateKey);
  const [audienceMode, setAudienceMode] = useState<AudienceMode>(
    (initialDraft?.targetPortalIds?.length ?? 0) > 0 ? "specific" : "preset",
  );
  const [portalQuery, setPortalQuery] = useState("");
  const [subject, setSubject] = useState(initialActivePreset?.subject ?? "");
  const [body, setBody] = useState(initialActivePreset?.body ?? "");
  const [deliveryChannel, setDeliveryChannel] = useState<FounderNotificationCampaignChannel>(
    resolveDefaultDeliveryChannel(
      initialActivePreset?.supportedDeliveryChannels ?? ["email"],
      initialActivePreset?.deliveryChannel,
    ),
  );
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("10:00");
  const initialTargetPortalIds = (initialDraft?.targetPortalIds ?? [])
    .filter((portalId) => seed.portalOptions.some((option) => option.portalId === portalId));
  const [selectedPortalIds, setSelectedPortalIds] = useState<string[]>([
    ...(initialTargetPortalIds.length > 0 ? initialTargetPortalIds : (initialActivePreset?.targetPortalIds ?? [])),
  ]);
  const [viewMode, setViewMode] = useState<CampaignView>(
    initialDraft?.openWorkflow ? "canvas" : "index",
  );
  const [selectedNode, setSelectedNode] = useState<CampaignNodeKey | null>(
    initialDraft?.openWorkflow ? initialDraft.initialNode ?? null : null,
  );
  const [showAllRecipients, setShowAllRecipients] = useState(false);
  const [result, setResult] = useState<FounderCampaignConsoleResponse | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<"error" | "success" | null>(null);
  const [submittingAction, setSubmittingAction] = useState<CampaignAction | null>(null);
  const [updatingTemplateKey, setUpdatingTemplateKey] = useState<string | null>(null);
  const activePreset = presetMap.get(selectedTemplateKey) ?? defaultPreset;
  const selectedPurpose = activePreset?.purpose ?? defaultPreset?.purpose ?? "portal_ready";
  const activeDefinition = activePreset ? readWorkflowDefinition(activePreset, uiConfig) : null;
  const selectedPortalSet = useMemo(() => new Set(selectedPortalIds), [selectedPortalIds]);
  const workflowStatusTone = readStatusTone(result?.campaign.status ?? null);
  const attachedQuestionnaire = activePreset?.questionnaire ?? initialDraft?.questionnaire ?? null;
  const attachedQuestionnaireTemplateId = activePreset?.questionnaireTemplateId
    ?? initialDraft?.questionnaireTemplateId
    ?? null;
  const attachedQuestionnaireTemplateSlug = activePreset?.questionnaireTemplateSlug
    ?? initialDraft?.questionnaireTemplateSlug
    ?? null;
  const attachedQuestionnaireTemplateTitle = activePreset?.questionnaireTemplateTitle
    ?? initialDraft?.questionnaireTemplateTitle
    ?? attachedQuestionnaire?.title
    ?? null;
  const attachedAutomationPreset = activePreset?.automationPreset ?? initialDraft?.automationPreset ?? null;
  const {
    handleSubmit,
    updateCampaignTemplateEnabled,
  } = useCampaignStudioActions({
    activePreset,
    attachedAutomationPreset,
    attachedQuestionnaire,
    attachedQuestionnaireTemplateId,
    attachedQuestionnaireTemplateSlug,
    attachedQuestionnaireTemplateTitle,
    audienceMode,
    body,
    deliveryChannel,
    presetMap,
    scheduledDate,
    scheduledTime,
    selectedPortalIds,
    selectedTemplateKey,
    setPresets,
    setResult,
    setSelectedNode,
    setStatusMessage,
    setStatusTone,
    setSubmittingAction,
    setUpdatingTemplateKey,
    subject,
    transport,
  });

  const visiblePortalOptions = useMemo(() => {
    const normalizedQuery = portalQuery.trim().toLowerCase();
    if (!normalizedQuery) return seed.portalOptions;

    return seed.portalOptions.filter((option) => {
      const haystack = [
        option.startupName,
        option.founderName ?? "",
        option.founderEmail ?? "",
        option.portalSlug,
      ].join(" ").toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [portalQuery, seed.portalOptions]);

  const selectedPortalRecords = useMemo(() => (
    seed.portalOptions.filter((option) => selectedPortalSet.has(option.portalId))
  ), [seed.portalOptions, selectedPortalSet]);

  const previewTargets = useMemo(() => {
    if (audienceMode === "specific") {
      return toPortalListItems(selectedPortalRecords.slice(0, 6));
    }

    return toPortalListItems((activePreset?.previewTargets ?? []).slice(0, 6));
  }, [activePreset?.previewTargets, audienceMode, selectedPortalRecords]);

  const manualList = useMemo(() => (
    toPortalListItems(showAllRecipients ? visiblePortalOptions : visiblePortalOptions.slice(0, 12))
  ), [showAllRecipients, visiblePortalOptions]);

  const recipientCount = audienceMode === "specific"
    ? selectedPortalIds.length
    : activePreset?.targetCount ?? 0;

  function resetCurrentDraft() {
    if (!activePreset) return;
    setAudienceMode("preset");
    setPortalQuery("");
    setSubject(activePreset.subject);
    setBody(activePreset.body);
    setDeliveryChannel(activePreset.deliveryChannel);
    setScheduledDate("");
    setScheduledTime("10:00");
    setSelectedPortalIds([...activePreset.targetPortalIds]);
    setShowAllRecipients(false);
    setStatusMessage(null);
    setStatusTone(null);
    setResult(null);
    setSelectedNode(null);
  }

  function openWorkflow(templateKey: string) {
    const preset = presetMap.get(templateKey) ?? defaultPreset;
    if (!preset) return;

    setSelectedTemplateKey(preset.templateKey);
    setAudienceMode("preset");
    setScheduledDate("");
    setScheduledTime("10:00");
    setPortalQuery("");
    setSubject(preset.subject);
    setBody(preset.body);
    setDeliveryChannel(
      resolveDefaultDeliveryChannel(
        preset.supportedDeliveryChannels,
        preset.deliveryChannel,
      ),
    );
    setSelectedPortalIds([...preset.targetPortalIds]);
    setViewMode("canvas");
    setSelectedNode(null);
    setShowAllRecipients(false);
    setStatusMessage(null);
    setStatusTone(null);
    setResult(null);
  }

  function returnToIndex() {
    setViewMode("index");
    setSelectedNode(null);
  }

  function openNode(node: CampaignNodeKey) {
    setSelectedNode(node);
  }

  function closeNode() {
    setSelectedNode(null);
  }

  function toggleSelectedPortal(portalId: string) {
    setSelectedPortalIds((current) => (
      current.includes(portalId)
        ? current.filter((currentPortalId) => currentPortalId !== portalId)
        : [...current, portalId].sort((left, right) => left.localeCompare(right))
    ));
  }

  function replaceSelectedPortals(portalIds: readonly string[]) {
    const nextSelectedPortalIds = Array.from(new Set(portalIds))
      .filter((portalId) => seed.portalOptions.some((option) => option.portalId === portalId))
      .sort((left, right) => left.localeCompare(right));
    setSelectedPortalIds(nextSelectedPortalIds);
  }



  return {
    activeDefinition,
    activePreset,
    attachedAutomationPreset,
    attachedQuestionnaire,
    attachedQuestionnaireTemplateSlug,
    attachedQuestionnaireTemplateTitle,
    audienceMode,
    body,
    campaignEnabled: activePreset?.isActive ?? true,
    closeNode,
    defaultPreset,
    deliveryChannel,
    handleSubmit,
    manualList,
    openNode,
    openWorkflow,
    portalQuery,
    presets,
    previewTargets,
    recipientCount,
    resetCurrentDraft,
    result,
    returnToIndex,
    scheduledDate,
    scheduledTime,
    selectedNode,
    selectedPortalSet,
    selectedPurpose,
    selectedTemplateKey,
    setAudienceMode,
    setBody,
    setCampaignEnabled: (enabled: boolean) => {
      void updateCampaignTemplateEnabled({ enabled });
    },
    setDeliveryChannel,
    setPortalQuery,
    setScheduledDate,
    setScheduledTime,
    setShowAllRecipients,
    setSubject,
    showAllRecipients,
    statusMessage,
    statusTone,
    subject,
    submittingAction,
    clearSelectedPortals: () => replaceSelectedPortals([]),
    selectVisiblePortals: () => replaceSelectedPortals(visiblePortalOptions.map((option) => option.portalId)),
    toggleCampaignEnabled: (templateKey: string, enabled: boolean) => {
      void updateCampaignTemplateEnabled({ templateKey, enabled });
    },
    toggleSelectedPortal,
    updatingTemplateKey,
    viewMode,
    visiblePortalOptionsCount: visiblePortalOptions.length,
    workflowStatusTone,
  };
}
