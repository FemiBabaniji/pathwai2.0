"use client";

import { DEFAULT_ACCELERATOR_DISCORD_AGENT_ALLOWED_UPDATE_PURPOSES } from "@/lib/accelerator/discord-agent/defaults";
import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";
import {
  SettingsBadge,
  SettingsGroup,
  SettingsRow,
  SettingsSegmentedControl,
  SettingsSelect,
  SettingsTextInput,
  SettingsToggle,
  SettingsUtilityButton,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import { summarizeCapabilities } from "./discord-settings-helpers";
import type { DiscordChannelEntry, DiscordGuildEntry, DiscordLiveSummary, DiscordSetupPortalEntry } from "./discord-settings-types";

export default function DiscordRuntimeSettingsSection({
  allowedPurposes,
  capabilities,
  channels,
  commandNamesText,
  connectDiscord,
  guilds,
  liveSummary,
  loading,
  mentionTriggersText,
  onAllowedPurposesChange,
  onCapabilitiesChange,
  onCommandNamesTextChange,
  onGuildChange,
  onMentionTriggersTextChange,
  onPortalChange,
  onPublish,
  onReplyModeChange,
  onRuntimeEnabledChange,
  onSelectedChannelIdChange,
  onUpdateRequestsEnabledChange,
  portals,
  publishing,
  refreshingChannels,
  refreshingGuilds,
  replyMode,
  runtimeEnabled,
  selectedChannelId,
  selectedGuildId,
  selectedPortal,
  selectedPortalId,
  updateRequestsEnabled,
}: {
  allowedPurposes: string[];
  capabilities: AcceleratorDiscordAgentConfig["capabilities"] | null;
  channels: DiscordChannelEntry[];
  commandNamesText: string;
  connectDiscord: () => void;
  guilds: DiscordGuildEntry[];
  liveSummary: DiscordLiveSummary;
  loading: boolean;
  mentionTriggersText: string;
  onAllowedPurposesChange: (updater: (current: string[]) => string[]) => void;
  onCapabilitiesChange: (updater: (current: AcceleratorDiscordAgentConfig["capabilities"] | null) => AcceleratorDiscordAgentConfig["capabilities"] | null) => void;
  onCommandNamesTextChange: (value: string) => void;
  onGuildChange: (value: string) => void;
  onMentionTriggersTextChange: (value: string) => void;
  onPortalChange: (value: string) => void;
  onPublish: () => Promise<void>;
  onReplyModeChange: (value: AcceleratorDiscordAgentConfig["replyMode"]) => void;
  onRuntimeEnabledChange: (value: boolean) => void;
  onSelectedChannelIdChange: (value: string) => void;
  onUpdateRequestsEnabledChange: (value: boolean) => void;
  portals: DiscordSetupPortalEntry[];
  publishing: boolean;
  refreshingChannels: boolean;
  refreshingGuilds: boolean;
  replyMode: AcceleratorDiscordAgentConfig["replyMode"];
  runtimeEnabled: boolean;
  selectedChannelId: string;
  selectedGuildId: string;
  selectedPortal: DiscordSetupPortalEntry | null;
  selectedPortalId: string;
  updateRequestsEnabled: boolean;
}) {
  return (
    <>
      <SettingsGroup title="Portal">
        <SettingsRow label="Founder portal" control={<SettingsSelect value={selectedPortalId} onChange={onPortalChange} disabled={loading || portals.length === 0}>{portals.length === 0 ? <option value="">No founder portals available</option> : portals.map((portal) => <option key={portal.portalId} value={portal.portalId}>{portal.startupName}{portal.founderName ? ` · ${portal.founderName}` : ""}</option>)}</SettingsSelect>} />
        <SettingsRow label="Guild" description={liveSummary.tenantConnection?.status === "connected" ? "Choose the Discord server that should receive founder runtime updates." : "Connect Discord before selecting a guild."} control={<SettingsSelect value={selectedGuildId} onChange={onGuildChange} disabled={liveSummary.tenantConnection?.status !== "connected" || refreshingGuilds || guilds.length === 0}><option value="">{refreshingGuilds ? "Loading guilds…" : liveSummary.tenantConnection?.status === "connected" ? "Select a guild" : "Connect Discord first"}</option>{guilds.map((guild) => <option key={guild.id} value={guild.id}>{guild.name}</option>)}</SettingsSelect>} />
        <SettingsRow label="Channel" description={selectedGuildId ? "Choose the founder-facing channel that should mirror live runtime events." : "Select a guild before choosing a channel."} control={<SettingsSelect value={selectedChannelId} onChange={onSelectedChannelIdChange} disabled={liveSummary.tenantConnection?.status !== "connected" || !selectedGuildId || refreshingChannels || channels.length === 0}><option value="">{refreshingChannels ? "Loading channels…" : selectedGuildId ? "Select a channel" : "Select a guild first"}</option>{channels.map((channel) => <option key={channel.id} value={channel.id}>#{channel.name}</option>)}</SettingsSelect>} />
      </SettingsGroup>

      <SettingsGroup title="Runtime">
        <SettingsRow label="Operator connection" description={liveSummary.tenantConnection?.operatorDiscordUsername ? `Connected as ${liveSummary.tenantConnection.operatorDiscordUsername}.` : "Connect the workspace before publishing a founder runtime."} control={<SettingsBadge tone={liveSummary.connectionBadge.tone} value={liveSummary.connectionBadge.label} />} />
        <SettingsRow label="Founder link" description={selectedPortal?.config.linkedDiscordUsername ? `Linked to ${selectedPortal.config.linkedDiscordUsername}.` : "This founder still needs a Discord identity link before runtime is fully ready."} control={<SettingsBadge tone={selectedPortal?.config.liveReadiness.founderLinkReady ? "success" : "warning"} value={selectedPortal?.config.liveReadiness.founderLinkReady ? "Ready" : "Pending"} />} />
        <SettingsRow label="Live runtime" description={selectedPortal ? summarizeCapabilities(liveSummary.selectedCapabilities) : "Select a founder portal to inspect live Discord behavior."} control={<SettingsBadge tone={liveSummary.portalStatus.tone} value={liveSummary.portalStatus.label} />} />
        <SettingsRow label="Runtime enabled" description="Turn the founder-facing Discord runtime on or off without clearing the saved guild and channel." control={<SettingsToggle checked={runtimeEnabled} onChange={onRuntimeEnabledChange} />} />
        <SettingsRow label="Reply mode" description="Choose whether founders talk to the bot by mention, slash command, or both." control={<SettingsSegmentedControl value={replyMode} options={[{ label: "Mention", value: "mention" }, { label: "Slash", value: "slash_command" }, { label: "Both", value: "mention_and_slash" }]} onChange={(value) => onReplyModeChange(value as AcceleratorDiscordAgentConfig["replyMode"])} />} />
        <SettingsRow label="Slash commands" description="Comma-separated command names to register for this guild." control={<SettingsTextInput value={commandNamesText} onChange={onCommandNamesTextChange} placeholder="bfn, intro, update" />} />
        <SettingsRow label="Mention triggers" description="Comma-separated words the bot should respond to in mentions." control={<SettingsTextInput value={mentionTriggersText} onChange={onMentionTriggersTextChange} placeholder="bfn, pathwai" />} />
        <SettingsRow label="Update requests" description="Allow founders to turn Discord replies into proposal-first profile updates." control={<SettingsToggle checked={updateRequestsEnabled} onChange={onUpdateRequestsEnabledChange} />} />
        <SettingsRow
          label="Allowed update purposes"
          description="Choose which request types can create proposal-first founder updates."
          control={(
            <div className="flex flex-wrap gap-2">
              {DEFAULT_ACCELERATOR_DISCORD_AGENT_ALLOWED_UPDATE_PURPOSES.map((purpose) => {
                const checked = allowedPurposes.includes(purpose);
                return (
                  <label key={purpose} className="inline-flex items-center gap-2 text-[12px]" style={{ color: "var(--color-bfn-ink-2)" }}>
                    <input type="checkbox" checked={checked} onChange={(event) => onAllowedPurposesChange((current) => event.target.checked ? [...new Set([...current, purpose])] : current.filter((entry) => entry !== purpose))} />
                    {purpose.replace(/_/g, " ")}
                  </label>
                );
              })}
            </div>
          )}
        />
        {capabilities ? <CapabilityRows capabilities={capabilities} onCapabilitiesChange={onCapabilitiesChange} /> : null}
        <SettingsRow label="Connect Discord" description="Refresh the workspace OAuth connection before choosing guilds and channels." control={<SettingsUtilityButton onClick={connectDiscord}>{liveSummary.tenantConnection?.status === "connected" ? "Reconnect Discord" : "Connect Discord"}</SettingsUtilityButton>} />
        <SettingsRow label="Publish live runtime" description="Save the selected guild, channel, commands, and policy toggles into the live founder portal configuration." control={<SettingsUtilityButton disabled={!selectedPortal || publishing || liveSummary.tenantConnection?.status !== "connected" || (runtimeEnabled && (!selectedGuildId || !selectedChannelId))} onClick={() => void onPublish()}>{publishing ? "Publishing..." : runtimeEnabled ? "Publish live runtime" : "Disable live runtime"}</SettingsUtilityButton>} />
      </SettingsGroup>
    </>
  );
}

function CapabilityRows({
  capabilities,
  onCapabilitiesChange,
}: {
  capabilities: AcceleratorDiscordAgentConfig["capabilities"];
  onCapabilitiesChange: (updater: (current: AcceleratorDiscordAgentConfig["capabilities"] | null) => AcceleratorDiscordAgentConfig["capabilities"] | null) => void;
}) {
  return (
    <>
      <SettingsRow label="Directory search" control={<SettingsToggle checked={capabilities.networkingSearch} onChange={(checked) => onCapabilitiesChange((current) => current ? { ...current, networkingSearch: checked } : current)} />} />
      <SettingsRow label="Founder matching" control={<SettingsToggle checked={capabilities.founderMatching} onChange={(checked) => onCapabilitiesChange((current) => current ? { ...current, founderMatching: checked } : current)} />} />
      <SettingsRow label="Mentor matching" control={<SettingsToggle checked={capabilities.mentorMatching} onChange={(checked) => onCapabilitiesChange((current) => current ? { ...current, mentorMatching: checked } : current)} />} />
    </>
  );
}
