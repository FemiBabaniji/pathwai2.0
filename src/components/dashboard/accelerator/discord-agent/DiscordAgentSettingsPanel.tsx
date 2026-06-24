"use client";

import {
  type SettingsDrawerView,
  SettingsInlineMessage,
  SettingsPageIntro,
  SettingsStatusStrip,
  SettingsUtilityLink,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import type { DiscordAgentOperatorSummary } from "@/lib/accelerator/discord-agent/inspector";
import DiscordRuntimeSettingsSection from "./DiscordRuntimeSettingsSection";
import { openProposalsDrawer, openRosterDrawer, openRuntimeDrawer } from "./discord-settings-drawers";
import { useDiscordSettingsController } from "./useDiscordSettingsController";

export default function DiscordAgentSettingsPanel({
  onOpenDrawer,
  summary,
}: {
  onOpenDrawer?: (view: SettingsDrawerView) => void;
  summary: DiscordAgentOperatorSummary | null;
}) {
  const controller = useDiscordSettingsController(summary);

  return (
    <>
      <SettingsPageIntro title="Discord" subtitle="Where founder match runtime gets published." />
      {controller.statusMessage ? <div className="mb-4"><SettingsInlineMessage tone="success">{controller.statusMessage}</SettingsInlineMessage></div> : null}
      {controller.errorMessage ? <div className="mb-4"><SettingsInlineMessage tone="error">{controller.errorMessage}</SettingsInlineMessage></div> : null}
      {controller.loading ? <div className="mb-4 text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>Loading founder Discord setup…</div> : null}
      <DiscordRuntimeSettingsSection
        allowedPurposes={controller.allowedPurposes}
        capabilities={controller.capabilities}
        channels={controller.channels}
        commandNamesText={controller.commandNamesText}
        connectDiscord={controller.connectDiscord}
        guilds={controller.guilds}
        liveSummary={controller.liveSummary}
        loading={controller.loading}
        mentionTriggersText={controller.mentionTriggersText}
        onAllowedPurposesChange={controller.setAllowedPurposes}
        onCapabilitiesChange={controller.setCapabilities}
        onCommandNamesTextChange={controller.setCommandNamesText}
        onGuildChange={(value) => {
          controller.setSelectedGuildId(value);
          controller.setSelectedChannelId("");
        }}
        onMentionTriggersTextChange={controller.setMentionTriggersText}
        onPortalChange={(value) => {
          controller.setSelectedPortalId(value);
          controller.setSelectedGuildId("");
          controller.setSelectedChannelId("");
        }}
        onPublish={controller.publishLiveConfig}
        onReplyModeChange={controller.setReplyMode}
        onRuntimeEnabledChange={controller.setRuntimeEnabled}
        onSelectedChannelIdChange={controller.setSelectedChannelId}
        onUpdateRequestsEnabledChange={controller.setUpdateRequestsEnabled}
        portals={controller.portals}
        publishing={controller.publishing}
        refreshingChannels={controller.refreshingChannels}
        refreshingGuilds={controller.refreshingGuilds}
        replyMode={controller.replyMode}
        runtimeEnabled={controller.runtimeEnabled}
        selectedChannelId={controller.selectedChannelId}
        selectedGuildId={controller.selectedGuildId}
        selectedPortal={controller.selectedPortal}
        selectedPortalId={controller.selectedPortalId}
        updateRequestsEnabled={controller.updateRequestsEnabled}
      />
      {controller.liveSummary.missingFounderLinks > 0 ? <SettingsStatusStrip value={`${controller.liveSummary.missingFounderLinks} founder${controller.liveSummary.missingFounderLinks === 1 ? "" : "s"} missing Discord link`} actionLabel="Resolve" onAction={onOpenDrawer ? () => openRosterDrawer({ missingFounderLinks: controller.liveSummary.missingFounderLinks, onOpenDrawer, summary }) : undefined} /> : summary && summary.needsAttentionCount > 0 ? <SettingsStatusStrip value={`${summary.needsAttentionCount} portal${summary.needsAttentionCount === 1 ? "" : "s"} need attention`} actionLabel="Review" onAction={onOpenDrawer ? () => openRuntimeDrawer({ liveSummary: controller.liveSummary, onOpenDrawer, selectedPortal: controller.selectedPortal, summary }) : undefined} /> : null}
      <div className="flex flex-wrap gap-5 pt-1">
        <SettingsUtilityLink onClick={onOpenDrawer ? () => openRosterDrawer({ missingFounderLinks: controller.liveSummary.missingFounderLinks, onOpenDrawer, summary }) : undefined}>View connection roster</SettingsUtilityLink>
        <SettingsUtilityLink onClick={onOpenDrawer ? () => openProposalsDrawer({ onOpenDrawer, summary }) : undefined}>Pending proposals{summary ? ` (${summary.pendingReviewCount})` : ""}</SettingsUtilityLink>
        <SettingsUtilityLink onClick={onOpenDrawer ? () => openRuntimeDrawer({ liveSummary: controller.liveSummary, onOpenDrawer, selectedPortal: controller.selectedPortal, summary }) : undefined}>View runtime details</SettingsUtilityLink>
      </div>
    </>
  );
}
