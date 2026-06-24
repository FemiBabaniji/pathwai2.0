"use client";

import { ArrowLeft, ChevronDown, Mail, SendHorizontal } from "lucide-react";
import { useState } from "react";
import {
  SettingsUtilityAnchor,
  SettingsUtilityButton,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import type { FounderCampaignConsolePreset } from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type { FounderNotificationCampaignChannel } from "@/lib/accelerator/notifications/founder-campaigns";
import type { FounderQuestionnaireDefinition } from "@/lib/accelerator/portfolio";
import CampaignAttachedQuestionnairePanel from "./CampaignAttachedQuestionnairePanel";
import CampaignNodeDrawer from "./CampaignNodeDrawer";
import { CanvasNode } from "./CampaignWorkflowPrimitives";
import { buildCampaignActionLabel } from "./format";
import { formatCount, readAutomationPresetLabel, readDeliveryChannelLabel } from "./campaign-workflow-helpers";
import type { CampaignNodeKey, PortalListItem } from "./campaign-workflow-types";
import type { WorkflowDefinition, WorkflowStatusTone } from "./campaign-workflow-definitions";
import type { CampaignAction, FounderCampaignConsoleResponse } from "./types";

type Props = {
  activeDefinition: WorkflowDefinition;
  activePreset: FounderCampaignConsolePreset;
  attachedAutomationPreset: "weekly" | "quarterly" | "readiness_threshold" | "goal_completion" | null;
  attachedQuestionnaire: FounderQuestionnaireDefinition | null;
  attachedQuestionnaireTemplateSlug: string | null;
  attachedQuestionnaireTemplateTitle: string | null;
  audienceMode: "preset" | "specific";
  body: string;
  campaignEnabled: boolean;
  deliveryChannel: FounderNotificationCampaignChannel;
  directoryHref: string | null;
  manualList: readonly PortalListItem[];
  onAudienceModeChange: (mode: "preset" | "specific") => void;
  onBackToLibrary: () => void;
  onBodyChange: (value: string) => void;
  onCampaignEnabledChange: (enabled: boolean) => void;
  onClearSelectedPortals: () => void;
  onCloseNode: () => void;
  onDeliveryChannelChange: (value: FounderNotificationCampaignChannel) => void;
  onOpenNode: (node: CampaignNodeKey) => void;
  onPortalQueryChange: (value: string) => void;
  onScheduledDateChange: (value: string) => void;
  onSelectVisiblePortals: () => void;
  onScheduledTimeChange: (value: string) => void;
  onShowAllRecipientsToggle: () => void;
  onSubmit: (action: CampaignAction, options?: { activateTemplate?: boolean }) => void;
  onSubjectChange: (value: string) => void;
  onTogglePortal: (portalId: string) => void;
  portalQuery: string;
  previewTargets: readonly PortalListItem[];
  recipientCount: number;
  result: FounderCampaignConsoleResponse | null;
  requestsHref: string | null;
  scheduledDate: string;
  scheduledTime: string;
  selectedNode: CampaignNodeKey | null;
  selectedPortalSet: ReadonlySet<string>;
  showAllRecipients: boolean;
  statusMessage: string | null;
  subject: string;
  submittingAction: CampaignAction | null;
  templateUpdating: boolean;
  visiblePortalOptionsCount: number;
  workflowStatusTone: WorkflowStatusTone;
};

export default function CampaignWorkflowEditor(props: Props) {
  const [showActivityLog, setShowActivityLog] = useState(false);
  const [showRunMenu, setShowRunMenu] = useState(false);
  const deliverySummary = readDeliveryChannelLabel(props.deliveryChannel);
  const automationPresetLabel = readAutomationPresetLabel(props.attachedAutomationPreset);
  const showAttachedQuestionnaire = Boolean(props.attachedQuestionnaire);
  const showCustomAudienceWarning = props.audienceMode === "specific" && props.recipientCount === 0;

  return (
    <>
      <div className="flex h-full min-h-0 flex-col">
        <EditorChrome {...props} showActivityLog={showActivityLog} showRunMenu={showRunMenu} setShowActivityLog={setShowActivityLog} setShowRunMenu={setShowRunMenu} />
        <div className="relative min-h-[680px] flex-1 overflow-hidden">
          {showActivityLog ? <ActivityLog activePreset={props.activePreset} requestsHref={props.requestsHref} /> : null}
          {!props.campaignEnabled ? <NoticeBar value="This campaign is inactive. Founders won&apos;t be added or advanced until it&apos;s set to active." /> : null}
          {showCustomAudienceWarning ? <NoticeBar value="Select at least one founder before running this campaign." /> : null}
          {showAttachedQuestionnaire && props.attachedQuestionnaire ? (
            <CampaignAttachedQuestionnairePanel
              automationPresetLabel={automationPresetLabel}
              questionnaire={props.attachedQuestionnaire}
              templateSlug={props.attachedQuestionnaireTemplateSlug}
              templateTitle={props.attachedQuestionnaireTemplateTitle}
            />
          ) : null}
          <div className="h-full min-h-[680px] overflow-auto" style={{ backgroundColor: "var(--color-bfn-bg)", backgroundImage: "radial-gradient(circle, rgba(27,27,24,0.07) 0.7px, transparent 0.7px)", backgroundPosition: "0 0", backgroundSize: "18px 18px" }}>
            <div className="mx-auto flex min-h-full max-w-[980px] flex-col items-center px-10 pb-[120px] pt-[60px]">
              <CanvasNode icon={props.activeDefinition.triggerIcon} label="Trigger" value={props.activeDefinition.triggerLabel} selected={props.selectedNode === "trigger"} onClick={() => props.onOpenNode("trigger")} statLeft={{ label: props.audienceMode === "specific" ? "Selected founders" : "Suggested founders", value: props.recipientCount.toLocaleString("en-US") }} />
              <div className="h-8 w-px" style={{ background: "var(--color-bfn-line-2)" }} />
              <CanvasNode icon={Mail} label="Action" value={props.activeDefinition.messageLabel} selected={props.selectedNode === "action"} onClick={() => props.onOpenNode("action")} statLeft={{ label: "Subject", value: props.subject || "Untitled campaign" }} statRight={{ label: "Delivery", value: deliverySummary }} />
              <div className="h-8 w-px" style={{ background: "var(--color-bfn-line-2)" }} />
              <CanvasNode icon={props.activeDefinition.outcomeIcon} label="Outcome" tone="magic" value={props.activeDefinition.outcomeLabel} selected={props.selectedNode === "outcome"} onClick={() => props.onOpenNode("outcome")} statLeft={{ label: "Launch status", value: props.workflowStatusTone.label }} statRight={{ label: "Recipients", value: props.recipientCount.toLocaleString("en-US") }} />
            </div>
          </div>
        </div>
      </div>
      <CampaignNodeDrawer {...props} node={props.selectedNode} onClose={props.onCloseNode} />
    </>
  );
}

function EditorChrome(
  props: Props & {
    setShowActivityLog: (updater: (current: boolean) => boolean) => void;
    setShowRunMenu: (updater: (current: boolean) => boolean) => void;
    showActivityLog: boolean;
    showRunMenu: boolean;
  },
) {
  return (
    <div className="shrink-0">
      <div className="sticky top-0 z-30 flex items-center justify-between border-b px-7 py-3" style={{ background: "var(--color-bfn-bg)", borderColor: "var(--color-bfn-line)" }}>
        <div className="flex items-center gap-2 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
          <button type="button" onClick={props.onBackToLibrary} className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5" style={{ color: "var(--color-bfn-ink-3)" }}>
            <ArrowLeft size={11} strokeWidth={2} />
            Campaigns
          </button>
          <span style={{ color: "var(--color-bfn-ink-4)" }}>/</span>
          <span className="font-medium" style={{ color: "var(--color-bfn-ink)" }}>{props.activePreset.title}</span>
        </div>
        <button type="button" onClick={() => props.setShowActivityLog((current) => !current)} className="inline-flex h-7 items-center rounded-[6px] px-3 text-[13px]" style={{ color: "var(--color-bfn-ink-2)" }}>
          Activity log{props.activePreset.recentRuns.length > 0 ? ` (${props.activePreset.recentRuns.length})` : ""}
        </button>
      </div>

      <div className="flex items-center justify-between gap-4 border-b px-7 py-2.5" style={{ background: "var(--color-bfn-bg)", borderColor: "var(--color-bfn-line)" }}>
        <div className="flex min-w-0 items-center gap-3 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
          <span><b style={{ color: "var(--color-bfn-ink)", fontWeight: 500 }}>{props.recipientCount.toLocaleString("en-US")}</b> total subscribers</span>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <ActiveToggle enabled={props.campaignEnabled} disabled={props.templateUpdating} onChange={props.onCampaignEnabledChange} />
          <SettingsUtilityButton disabled={Boolean(props.submittingAction) || props.templateUpdating} onClick={() => props.onSubmit("create")}>
            {props.submittingAction === "create" ? "Saving..." : buildCampaignActionLabel("create")}
          </SettingsUtilityButton>
          <SettingsUtilityButton disabled={Boolean(props.submittingAction) || props.templateUpdating} onClick={() => props.onSubmit("schedule")}>
            {props.submittingAction === "schedule" ? "Scheduling..." : buildCampaignActionLabel("schedule")}
          </SettingsUtilityButton>
          <div className="relative">
            <button type="button" disabled={Boolean(props.submittingAction) || props.templateUpdating} onClick={() => props.setShowRunMenu((current) => !current)} className="inline-flex h-7 items-center gap-2 rounded-[6px] px-3 text-[13px]" style={{ background: "var(--color-bfn-ink)", color: "#FFFFFF", opacity: props.submittingAction || props.templateUpdating ? 0.72 : 1 }}>
              <SendHorizontal size={14} />
              {props.submittingAction === "send" ? "Running..." : "Run"}
              {props.submittingAction === "send" ? null : <ChevronDown size={13} />}
            </button>
            {props.showRunMenu && !props.submittingAction && !props.templateUpdating ? (
              <div className="absolute right-0 top-[calc(100%+8px)] z-40 min-w-[240px] rounded-[10px] border p-2 shadow-[0_8px_24px_rgba(0,0,0,0.12)]" style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line)" }}>
                <button
                  type="button"
                  onClick={() => {
                    props.setShowRunMenu(() => false);
                    props.onSubmit("send", props.campaignEnabled ? undefined : { activateTemplate: true });
                  }}
                  className="flex w-full flex-col items-start rounded-[8px] px-3 py-2 text-left"
                  style={{ color: "var(--color-bfn-ink)" }}
                >
                  <span className="text-[13px] font-medium">{props.campaignEnabled ? "Run now" : "Activate and run now"}</span>
                  <span className="mt-1 text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    {props.campaignEnabled ? "Create founder requests now using the selected prompt option." : "Turn this campaign on, then create founder requests now using the selected prompt option."}
                  </span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function ActiveToggle({ disabled, enabled, onChange }: { disabled: boolean; enabled: boolean; onChange: (enabled: boolean) => void }) {
  return (
    <div className="inline-flex items-center gap-2">
      <span className="text-[12.5px]" style={{ color: enabled ? "var(--color-bfn-ink)" : "var(--color-bfn-ink-3)", fontWeight: enabled ? 500 : 450 }}>{enabled ? "Active" : "Inactive"}</span>
      <label className="relative inline-block h-4 w-7" aria-label="Toggle campaign active state">
        <input type="checkbox" checked={enabled} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="peer sr-only" />
        <span className="absolute inset-0 rounded-full transition" style={{ background: enabled ? "var(--color-bfn-ok)" : "#DBD9D2" }} />
        <span className="absolute left-[2px] top-[2px] h-3 w-3 rounded-full bg-white transition peer-checked:translate-x-3" style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.18)" }} />
      </label>
    </div>
  );
}

function ActivityLog({ activePreset, requestsHref }: { activePreset: FounderCampaignConsolePreset; requestsHref: string | null }) {
  return (
    <div className="border-b px-7 py-3 text-[12.5px]" style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink-2)" }}>
      {activePreset.recentRuns.length === 0 ? (
        <div>No campaign runs recorded yet.</div>
      ) : (
        <div className="grid gap-2">
          {activePreset.recentRuns.slice(0, 5).map((run) => (
            <div key={run.id} className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {run.source === "request_builder" ? <span className="inline-flex items-center rounded-full border px-2 py-[2px] text-[10.5px] font-[500] uppercase tracking-[0.04em]" style={{ background: "rgba(91,63,204,0.08)", borderColor: "rgba(91,63,204,0.18)", color: "#5B3FCC" }}>Request cycle</span> : null}
                {run.status.replace(/_/g, " ")} via {readDeliveryChannelLabel(run.deliveryChannel).toLowerCase()} · {formatCount(run.targetCount, "founder portal")}
                {requestsHref && run.source === "request_builder" && run.questionnaireTemplateSlug ? (
                  <SettingsUtilityAnchor href={`${requestsHref}?request=${encodeURIComponent(run.questionnaireTemplateSlug)}${run.cycleKey ? `&cycle=${encodeURIComponent(run.cycleKey)}` : ""}`}>Open request</SettingsUtilityAnchor>
                ) : null}
              </div>
              <div style={{ color: "var(--color-bfn-ink-3)" }}>{run.sentAt ?? run.scheduledAt ?? run.createdAt ?? "Undated"}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function NoticeBar({ value }: { value: string }) {
  return (
    <div className="border-b px-7 py-2 text-[12.5px]" style={{ background: "var(--color-bfn-warn-soft)", borderColor: "rgba(176,115,0,0.18)", color: "#6E4900" }}>
      {value}
    </div>
  );
}
