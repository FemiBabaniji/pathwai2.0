"use client";

import { Mail, Search } from "lucide-react";
import { useEffect } from "react";
import {
  SettingsBadge,
  SettingsSegmentedControl,
  SettingsStatusStrip,
  SettingsTextInput,
  SettingsUtilityButton,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import { buildAudienceLabel } from "./format";
import { DrawerField, DrawerHeader, DrawerInlineInput, DrawerStatCard, DrawerTextarea } from "./CampaignNodeDrawerPrimitives";
import { FounderList } from "./CampaignWorkflowPrimitives";
import { formatCount, readDeliveryChannelLabel } from "./campaign-workflow-helpers";
import type { AudienceMode, CampaignNodeKey, PortalListItem } from "./campaign-workflow-types";
import type { WorkflowDefinition, WorkflowStatusTone } from "./campaign-workflow-definitions";
import type { FounderCampaignConsolePreset } from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type { FounderNotificationCampaignChannel } from "@/lib/accelerator/notifications/founder-campaigns";
import type { FounderCampaignConsoleResponse } from "./types";

type Props = {
  activeDefinition: WorkflowDefinition;
  activePreset: FounderCampaignConsolePreset;
  audienceMode: AudienceMode;
  body: string;
  deliveryChannel: FounderNotificationCampaignChannel;
  directoryHref: string | null;
  manualList: readonly PortalListItem[];
  node: CampaignNodeKey | null;
  onAudienceModeChange: (mode: AudienceMode) => void;
  onBodyChange: (value: string) => void;
  onClearSelectedPortals: () => void;
  onClose: () => void;
  onDeliveryChannelChange: (value: FounderNotificationCampaignChannel) => void;
  onPortalQueryChange: (value: string) => void;
  onScheduledDateChange: (value: string) => void;
  onSelectVisiblePortals: () => void;
  onScheduledTimeChange: (value: string) => void;
  onShowAllRecipientsToggle: () => void;
  onSubjectChange: (value: string) => void;
  onTogglePortal: (portalId: string) => void;
  portalQuery: string;
  previewTargets: readonly PortalListItem[];
  recipientCount: number;
  result: FounderCampaignConsoleResponse | null;
  scheduledDate: string;
  scheduledTime: string;
  selectedPortalSet: ReadonlySet<string>;
  showAllRecipients: boolean;
  statusMessage: string | null;
  subject: string;
  visiblePortalOptionsCount: number;
  workflowStatusTone: WorkflowStatusTone;
};

export default function CampaignNodeDrawer(props: Props) {
  const { node, onClose } = props;

  useEffect(() => {
    if (!node) return undefined;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [node, onClose]);

  if (!node) {
    return null;
  }

  const drawer = node === "trigger"
    ? { icon: props.activeDefinition.triggerIcon, label: "Trigger", title: props.activeDefinition.triggerLabel, tone: "default" as const }
    : node === "action"
      ? { icon: Mail, label: "Action", title: props.activeDefinition.messageLabel, tone: "default" as const }
      : { icon: props.activeDefinition.outcomeIcon, label: "Outcome", title: props.activeDefinition.outcomeLabel, tone: "magic" as const };

  return (
    <>
      <button type="button" aria-label="Close drawer" onClick={props.onClose} className="fixed inset-0 z-40" style={{ background: "rgba(20, 20, 18, 0.18)", backdropFilter: "blur(2px)" }} />
      <aside className="fixed inset-y-0 right-0 z-50 flex w-[min(440px,92vw)] flex-col border-l" style={{ background: "var(--color-bfn-bg)", borderColor: "var(--color-bfn-line-2)", boxShadow: "-16px 0 40px rgba(0,0,0,0.06)" }}>
        <DrawerHeader icon={drawer.icon} label={drawer.label} onClose={props.onClose} title={drawer.title} tone={drawer.tone} />
        <div className="min-h-0 flex-1 overflow-auto px-[18px] py-[18px]">
          {props.node === "trigger" ? <TriggerDrawerBody {...props} /> : null}
          {props.node === "action" ? <ActionDrawerBody {...props} /> : null}
          {props.node === "outcome" ? <OutcomeDrawerBody {...props} /> : null}
        </div>
        <div className="flex items-center justify-between gap-2 border-t px-[18px] py-[10px]" style={{ background: "var(--color-bfn-bg)", borderColor: "var(--color-bfn-line)" }}>
          <button type="button" disabled className="inline-flex h-7 items-center rounded-[6px] px-3 text-[13px]" style={{ color: "var(--color-bfn-ink-4)", opacity: 0.7 }}>Remove step</button>
          <div className="flex items-center gap-2">
            <button type="button" onClick={props.onClose} className="inline-flex h-7 items-center rounded-[6px] px-3 text-[13px]" style={{ color: "var(--color-bfn-ink-2)" }}>Cancel</button>
            <button type="button" onClick={props.onClose} className="inline-flex h-7 items-center rounded-[6px] px-3 text-[13px]" style={{ background: "var(--color-bfn-ink)", color: "#FFFFFF" }}>Save</button>
          </div>
        </div>
      </aside>
    </>
  );
}

function TriggerDrawerBody(props: Props) {
  const presetAudienceLabel = props.activePreset.audience === "all_founders"
    ? "All founders"
    : "Suggested segment";
  const presetAudienceHint = props.activePreset.audience === "all_founders"
    ? "Start with every founder in this workspace, or switch to Pick segment for a smaller group."
    : props.activeDefinition.audienceNote;
  const selectAllLabel = props.portalQuery.trim()
    ? `Select all ${props.visiblePortalOptionsCount.toLocaleString("en-US")} matches`
    : `Select all ${props.visiblePortalOptionsCount.toLocaleString("en-US")} founders`;

  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-[10px]">
        <DrawerStatCard label={props.audienceMode === "specific" ? "Selected founders" : "Suggested founders"} value={props.recipientCount.toLocaleString("en-US")} />
        <DrawerStatCard label="Audience" value={buildAudienceLabel(props.audienceMode === "specific" ? "specific_portals" : props.activePreset.audience)} />
      </div>
      <DrawerField label="Audience" hint={presetAudienceHint}>
        <SettingsSegmentedControl value={props.audienceMode} options={[{ label: presetAudienceLabel, value: "preset" }, { label: "Pick segment", value: "specific" }]} onChange={(value) => props.onAudienceModeChange(value as AudienceMode)} />
      </DrawerField>
      {props.audienceMode === "specific" ? (
        <>
          <DrawerField label="Choose founders" hint="Search the directory, then build a custom segment for this campaign.">
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: "var(--color-bfn-ink-3)" }} />
              <div className="pl-6">
                <SettingsTextInput value={props.portalQuery} onChange={props.onPortalQueryChange} placeholder="Search founders or startups" />
              </div>
            </div>
          </DrawerField>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <SettingsUtilityButton onClick={props.onSelectVisiblePortals} disabled={props.visiblePortalOptionsCount === 0}>
              {selectAllLabel}
            </SettingsUtilityButton>
            <SettingsUtilityButton onClick={props.onClearSelectedPortals} disabled={props.selectedPortalSet.size === 0}>
              Clear selection
            </SettingsUtilityButton>
            <span className="text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
              {props.selectedPortalSet.size.toLocaleString("en-US")} selected
            </span>
          </div>
          <FounderList directoryHref={props.directoryHref} interactive items={props.manualList} onToggle={props.onTogglePortal} selectedPortalSet={props.selectedPortalSet} />
          {props.visiblePortalOptionsCount > 12 ? (
            <div className="mt-3">
              <SettingsUtilityButton onClick={props.onShowAllRecipientsToggle}>
                {props.showAllRecipients ? "Show fewer founders" : `Browse all ${props.visiblePortalOptionsCount.toLocaleString("en-US")} founders`}
              </SettingsUtilityButton>
            </div>
          ) : null}
        </>
      ) : (
        <DrawerField label="Included founders" hint={presetAudienceHint}>
          <FounderList directoryHref={props.directoryHref} items={props.previewTargets} />
        </DrawerField>
      )}
    </>
  );
}

function ActionDrawerBody(props: Props) {
  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-[10px]">
        <DrawerStatCard label="Recipients" value={props.recipientCount.toLocaleString("en-US")} />
        <DrawerStatCard label="Notification" value={readDeliveryChannelLabel(props.deliveryChannel)} />
      </div>
      <DrawerField label="Subject" hint="Keep the subject clear and founder-facing.">
        <SettingsTextInput value={props.subject} onChange={props.onSubjectChange} placeholder="Campaign subject" />
      </DrawerField>
      <DrawerField label="Message" hint="Use the existing founder profile language so the campaign stays aligned with the network directory.">
        <DrawerTextarea value={props.body} onChange={props.onBodyChange} placeholder="Write the founder message" />
      </DrawerField>
      <DrawerField label="Founder prompt">
        <SettingsSegmentedControl
          value={props.deliveryChannel}
          options={props.activePreset.supportedDeliveryChannels.map((channel) => ({ label: channel === "discord" ? "Discord DM" : channel === "portal" ? "In portal only" : "Email + portal", value: channel }))}
          onChange={(value) => props.onDeliveryChannelChange(value as FounderNotificationCampaignChannel)}
        />
      </DrawerField>
      <DrawerField label="Prompt options">
        <div className="flex flex-wrap gap-2">
          {props.activePreset.supportedDeliveryChannels.map((channel) => (
            <SettingsBadge key={channel} tone={channel === "discord" || channel === "portal" ? "warning" : "neutral"} value={channel === "discord" ? "Discord agent" : channel === "portal" ? "In portal only" : "Email + portal"} />
          ))}
        </div>
      </DrawerField>
    </>
  );
}

function OutcomeDrawerBody(props: Props) {
  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-[10px]">
        <DrawerStatCard label="Ready now" value={props.recipientCount.toLocaleString("en-US")} />
        <DrawerStatCard label="Status" value={props.workflowStatusTone.label} />
      </div>
      {props.result ? <div className="mb-5"><SettingsStatusStrip tone="quiet" value={`${props.workflowStatusTone.label} for ${formatCount(props.result.targets.length, "founder portal")}.`} /></div> : null}
      {props.statusMessage && !props.result ? <div className="mb-5"><SettingsStatusStrip tone="warn" value={props.statusMessage} /></div> : null}
      <DrawerField label="Schedule" hint="Only required when you schedule the campaign.">
        <div className="grid grid-cols-2 gap-2">
          <DrawerInlineInput type="date" value={props.scheduledDate} onChange={props.onScheduledDateChange} />
          <DrawerInlineInput type="time" value={props.scheduledTime} onChange={props.onScheduledTimeChange} />
        </div>
      </DrawerField>
      <DrawerField label="Launch summary">
        <div className="rounded-[8px] border" style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line)" }}>
          {[
            ["Workflow", props.activePreset.title],
            ["Audience", buildAudienceLabel(props.audienceMode === "specific" ? "specific_portals" : props.activePreset.audience)],
            ["Delivery", readDeliveryChannelLabel(props.deliveryChannel)],
            ["Recipients", formatCount(props.recipientCount, "founder")],
          ].map(([label, value]) => (
            <div key={label} className="grid gap-2 border-t px-4 py-3 first:border-t-0 md:grid-cols-[110px_minmax(0,1fr)]" style={{ borderColor: "var(--color-bfn-line)" }}>
              <div className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>{label}</div>
              <div className="text-[12.5px]" style={{ color: "var(--color-bfn-ink)" }}>{value}</div>
            </div>
          ))}
        </div>
      </DrawerField>
      <DrawerField label="Current runtime">
        <div className="text-[12.5px] leading-6" style={{ color: "var(--color-bfn-ink-2)" }}>
          This redesign keeps the existing founder campaign runtime. Sending, scheduling, and drafting still post through the same API and target resolution flow.
        </div>
      </DrawerField>
    </>
  );
}
