"use client";

import { Mail } from "lucide-react";
import { SettingsBadge } from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import type { FounderCampaignConsolePreset } from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type { CampaignWorkspaceUiConfig } from "./campaigns-ui";
import CampaignCardShell from "./CampaignCardShell";
import { readCampaignDefinition, buildCardStatus, readAutomationPresetLabel, readDeliveryChannelLabel } from "./campaign-workflow-helpers";
import { SmallWorkflowNode } from "./CampaignWorkflowPrimitives";
import type { FounderCampaignConsoleResponse } from "./types";

function CardMetaRow({ preset }: { preset: FounderCampaignConsolePreset }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 text-[11px]" style={{ color: "var(--color-bfn-ink-3)" }}>
      <span><b style={{ color: "var(--color-bfn-ink-2)", fontWeight: 500 }}>{preset.targetCount.toLocaleString("en-US")}</b> in audience</span>
      <span><b style={{ color: "var(--color-bfn-ink-2)", fontWeight: 500 }}>{preset.previewTargets.length.toLocaleString("en-US")}</b> previewing</span>
    </div>
  );
}

export default function CampaignWorkflowCard({
  menuOpen,
  onMenuToggle,
  onSelect,
  onToggleActive,
  preset,
  result,
  selected,
  templateUpdating,
  uiConfig,
}: {
  menuOpen: boolean;
  onMenuToggle: () => void;
  onSelect: () => void;
  onToggleActive: (enabled: boolean) => void;
  preset: FounderCampaignConsolePreset;
  result: FounderCampaignConsoleResponse | null;
  selected: boolean;
  templateUpdating: boolean;
  uiConfig: CampaignWorkspaceUiConfig;
}) {
  const definition = readCampaignDefinition({ preset, uiConfig });
  const status = buildCardStatus({ preset, result });
  const automationPresetLabel = readAutomationPresetLabel(preset.automationPreset);
  const deliveryBadgeTone = preset.deliveryChannel === "portal" ? "warning" : "neutral";
  const badgeValues = [
    {
      tone: deliveryBadgeTone as "neutral" | "warning",
      value: readDeliveryChannelLabel(preset.deliveryChannel),
    },
    ...(preset.source === "questionnaire_automation"
      ? [{ tone: "neutral" as const, value: "Questionnaire automation" }]
      : []),
    ...(automationPresetLabel
      ? [{ tone: "neutral" as const, value: automationPresetLabel }]
      : []),
  ];

  return (
    <CampaignCardShell
      badges={(
        <div className="flex flex-wrap gap-1.5">
          {badgeValues.map((badge) => (
            <SettingsBadge key={`${preset.templateKey}-${badge.value}`} tone={badge.tone} value={badge.value} />
          ))}
        </div>
      )}
      menu={(
        <div className="relative">
          <button
            type="button"
            aria-label={`${preset.title} menu`}
            onClick={(event) => {
              event.stopPropagation();
              onMenuToggle();
            }}
            className="grid h-5 w-5 place-items-center rounded-[6px]"
            style={{ color: "var(--color-bfn-ink-3)" }}
          >
            <svg style={{ width: 14, height: 14 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="6" cy="12" r="1" />
              <circle cx="12" cy="12" r="1" />
              <circle cx="18" cy="12" r="1" />
            </svg>
          </button>
          {menuOpen ? (
            <div
              className="absolute right-0 top-7 z-20 min-w-[160px] rounded-[8px] border p-1"
              style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line-2)", boxShadow: "0 8px 24px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.04)" }}
              onClick={(event) => event.stopPropagation()}
            >
              <MenuAction label="Edit" onClick={() => { onSelect(); onMenuToggle(); }} />
              <MenuAction
                disabled={templateUpdating}
                label={templateUpdating ? "Saving..." : preset.isActive ? "Set inactive" : "Set active"}
                onClick={() => { onToggleActive(!preset.isActive); onMenuToggle(); }}
              />
            </div>
          ) : null}
        </div>
      )}
      meta={<CardMetaRow preset={preset} />}
      onSelect={onSelect}
      selected={selected}
      statusActive={status.active}
      statusLabel={status.label}
      summary={definition.cardSummary}
      title={preset.title}
    >
      <div className="flex flex-col items-center">
        <SmallWorkflowNode icon={definition.triggerIcon} label="Trigger" value={definition.triggerLabel} />
        <div className="h-3 w-px" style={{ background: "var(--color-bfn-line-2)" }} />
        <SmallWorkflowNode icon={Mail} label="Action" value={definition.messageLabel} />
        <div className="h-3 w-px" style={{ background: "var(--color-bfn-line-2)" }} />
        <SmallWorkflowNode icon={definition.outcomeIcon} label="Outcome" tone="magic" value={definition.outcomeLabel} />
      </div>
    </CampaignCardShell>
  );
}

function MenuAction({
  disabled = false,
  label,
  onClick,
}: {
  disabled?: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex w-full items-center rounded-[4px] px-2.5 py-1.5 text-left text-[12.5px]"
      style={{ color: "var(--color-bfn-ink-2)", opacity: disabled ? 0.6 : 1 }}
    >
      {label}
    </button>
  );
}
