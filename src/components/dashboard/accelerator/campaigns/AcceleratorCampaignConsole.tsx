"use client";

import { useMemo, useState } from "react";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import type {
  FounderNotificationCampaignAudience,
  FounderNotificationCampaignChannel,
  FounderNotificationCampaignPurpose,
} from "@/lib/accelerator/notifications/founder-campaigns";
import type { FounderCampaignConsoleData } from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type { FounderQuestionnaireDefinition } from "@/lib/accelerator/portfolio";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import {
  DEFAULT_CAMPAIGN_STUDIO_TRANSPORT,
  submitCampaignStudioRun,
  type CampaignStudioTransport,
} from "./campaigns-client";
import { CampaignConsoleComposerPanel } from "./CampaignConsoleComposerPanel";
import { CampaignConsoleHeader } from "./CampaignConsoleHeader";
import { CampaignConsolePreviewPanel } from "./CampaignConsolePreviewPanel";
import {
  buildLocalScheduledValue,
  buildPresetMap,
  humanizeCampaignStatus,
  resolveDefaultDeliveryChannel,
} from "./format";
import type { CampaignAction, FounderCampaignConsoleResponse } from "./types";

export function AcceleratorCampaignConsole({
  seed,
  presentation = "standalone",
  transport = DEFAULT_CAMPAIGN_STUDIO_TRANSPORT,
}: {
  seed: FounderCampaignConsoleData;
  presentation?: "standalone" | "embedded";
  transport?: CampaignStudioTransport;
}) {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "xs" || breakpoint === "sm";
  const presetMap = useMemo(() => buildPresetMap(seed.presets), [seed.presets]);
  const defaultPreset = seed.presets[0];
  const [purpose, setPurpose] = useState<FounderNotificationCampaignPurpose>(defaultPreset?.purpose ?? "portal_ready");
  const [audience, setAudience] = useState<FounderNotificationCampaignAudience>(defaultPreset?.audience ?? "all_founders");
  const [action, setAction] = useState<CampaignAction>("send");
  const [deliveryChannel, setDeliveryChannel] = useState<FounderNotificationCampaignChannel>(
    resolveDefaultDeliveryChannel(
      defaultPreset?.supportedDeliveryChannels ?? ["email"],
      defaultPreset?.deliveryChannel ?? null,
    ),
  );
  const [subject, setSubject] = useState(defaultPreset?.subject ?? "");
  const [body, setBody] = useState(defaultPreset?.body ?? "");
  const [scheduledAt, setScheduledAt] = useState("");
  const [selectedPortalIds, setSelectedPortalIds] = useState<string[]>([...(defaultPreset?.targetPortalIds ?? [])]);
  const [questionnaire, setQuestionnaire] = useState<FounderQuestionnaireDefinition | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [result, setResult] = useState<FounderCampaignConsoleResponse | null>(null);

  const activePreset = presetMap.get(purpose) ?? null;
  const previewTargets = useMemo(() => (
    audience === "specific_portals"
      ? seed.portalOptions
          .filter((option) => selectedPortalIds.includes(option.portalId))
          .map((option) => ({
            portalId: option.portalId,
            portalSlug: option.portalSlug,
            founderName: option.founderName,
            founderEmail: option.founderEmail,
            startupName: option.startupName,
            rationale: null,
            discordDeliverable: option.discordDeliveryByPurpose[purpose]?.deliverable ?? false,
            discordValidationReason: option.discordDeliveryByPurpose[purpose]?.reason ?? null,
          }))
      : (activePreset?.previewTargets ?? []).map((target) => ({
          portalId: target.portalId,
          portalSlug: target.portalSlug,
          founderName: target.founderName,
          founderEmail: target.founderEmail,
          startupName: target.startupName,
          rationale: target.rationale ?? null,
          discordDeliverable: target.discordDeliverable ?? false,
          discordValidationReason: target.discordValidationReason ?? null,
        }))
  ), [activePreset?.previewTargets, audience, purpose, seed.portalOptions, selectedPortalIds]);

  function applyPreset(nextPurpose: FounderNotificationCampaignPurpose) {
    const preset = presetMap.get(nextPurpose);
    setPurpose(nextPurpose);
    if (!preset) return;
    setAudience(preset.audience);
    setDeliveryChannel(resolveDefaultDeliveryChannel(preset.supportedDeliveryChannels, preset.deliveryChannel));
    setSubject(preset.subject);
    setBody(preset.body);
    setSelectedPortalIds([...preset.targetPortalIds]);
    setStatusMessage(null);
    setResult(null);
  }

  async function handleSubmit() {
    setSubmitting(true);
    setStatusMessage(null);
    setResult(null);

    try {
      const payload = await submitCampaignStudioRun({
        action,
        audience,
        automationPreset: null,
        body,
        deliveryChannel,
        purpose,
        questionnaire: purpose === "update_request" && questionnaire?.questions.length
          ? questionnaire
          : null,
        questionnaireTemplateId: null,
        questionnaireTemplateSlug: null,
        questionnaireTemplateTitle: questionnaire?.title ?? null,
        scheduledAt: action === "schedule" ? buildLocalScheduledValue(scheduledAt) : null,
        subject,
        targetPortalIds: audience === "specific_portals" ? selectedPortalIds : [],
        templateDescription: activePreset?.description ?? null,
        templateEnabled: activePreset?.isActive ?? true,
        templateKey: activePreset?.templateKey ?? purpose,
        templateSource: activePreset?.source ?? "manual",
        templateTitle: activePreset?.title ?? purpose,
        transport,
      });

      setResult(payload);
      setStatusMessage(`Campaign ${humanizeCampaignStatus(payload.campaign.status)} for ${payload.targets.length} founder portal${payload.targets.length === 1 ? "" : "s"}.`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to run founder campaign.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      style={{
        minHeight: presentation === "standalone" ? "100vh" : undefined,
        background: presentation === "standalone" ? pathwaiStyle.palette.canvas : "transparent",
        padding: presentation === "standalone" ? (isMobile ? "20px 16px 40px" : "24px 24px 48px") : 0,
        display: "grid",
        gap: 16,
      }}
    >
      <CampaignConsoleHeader
        seed={seed}
        presentation={presentation}
        selectedPurpose={purpose}
        onSelectPreset={applyPreset}
      />

      <div
        style={{
          display: "grid",
          gap: 16,
          gridTemplateColumns: isMobile
            ? "1fr"
            : presentation === "standalone"
              ? "minmax(0, 1.15fr) minmax(320px, 0.85fr)"
              : "minmax(0, 1fr) minmax(300px, 0.8fr)",
          alignItems: "start",
        }}
      >
        <CampaignConsoleComposerPanel
          purpose={purpose}
          audience={audience}
          action={action}
          deliveryChannel={deliveryChannel}
          subject={subject}
          body={body}
          scheduledAt={scheduledAt}
          questionnaire={questionnaire}
          selectedPortalIds={selectedPortalIds}
          portalOptions={seed.portalOptions}
          activePreset={activePreset}
          statusMessage={statusMessage}
          submitting={submitting}
          onPurposeChange={applyPreset}
          onAudienceChange={setAudience}
          onDeliveryChannelChange={setDeliveryChannel}
          onActionChange={setAction}
          onSubjectChange={setSubject}
          onBodyChange={setBody}
          onQuestionnaireChange={setQuestionnaire}
          onScheduledAtChange={setScheduledAt}
          onResetTargets={() => setSelectedPortalIds([...(activePreset?.targetPortalIds ?? [])])}
          onTogglePortal={(portalId, checked) => setSelectedPortalIds((current) => (
            checked
              ? current.filter((currentPortalId) => currentPortalId !== portalId)
              : [...current, portalId].sort((left, right) => left.localeCompare(right))
          ))}
          onSubmit={() => {
            void handleSubmit();
          }}
        />

        <CampaignConsolePreviewPanel
          activePreset={activePreset}
          audience={audience}
          deliveryChannel={deliveryChannel}
          previewTargets={previewTargets}
          selectedPortalIds={selectedPortalIds}
          result={result}
          questionnaire={questionnaire}
        />
      </div>
    </div>
  );
}
