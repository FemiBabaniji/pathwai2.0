"use client";

import { useEffect, useMemo, useState } from "react";
import type { DiscordAgentOperatorSummary } from "@/lib/accelerator/discord-agent/inspector";
import type { AcceleratorDiscordAgentConfig, TenantDiscordConnectionSummary } from "@/lib/accelerator/discord-agent/types";
import { formatConnectionBadge, formatPortalStatus, parseCsvList, readCapabilityLabels, readString } from "./discord-settings-helpers";
import type { DiscordChannelEntry, DiscordGuildEntry, DiscordLiveSummary, DiscordSetupPortalEntry } from "./discord-settings-types";

export function useDiscordSettingsController(summary: DiscordAgentOperatorSummary | null) {
  const [portals, setPortals] = useState<DiscordSetupPortalEntry[]>([]);
  const [selectedPortalId, setSelectedPortalId] = useState("");
  const [guilds, setGuilds] = useState<DiscordGuildEntry[]>([]);
  const [channels, setChannels] = useState<DiscordChannelEntry[]>([]);
  const [tenantConnection, setTenantConnection] = useState<TenantDiscordConnectionSummary | null>(null);
  const [selectedGuildId, setSelectedGuildId] = useState("");
  const [selectedChannelId, setSelectedChannelId] = useState("");
  const [runtimeEnabled, setRuntimeEnabled] = useState(true);
  const [replyMode, setReplyMode] = useState<AcceleratorDiscordAgentConfig["replyMode"]>("mention");
  const [commandNamesText, setCommandNamesText] = useState("");
  const [mentionTriggersText, setMentionTriggersText] = useState("");
  const [updateRequestsEnabled, setUpdateRequestsEnabled] = useState(false);
  const [allowedPurposes, setAllowedPurposes] = useState<string[]>([]);
  const [capabilities, setCapabilities] = useState<AcceleratorDiscordAgentConfig["capabilities"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [refreshingGuilds, setRefreshingGuilds] = useState(false);
  const [refreshingChannels, setRefreshingChannels] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedPortal = useMemo(() => portals.find((portal) => portal.portalId === selectedPortalId) ?? portals[0] ?? null, [portals, selectedPortalId]);
  const liveSummary = useMemo<DiscordLiveSummary>(() => {
    const selectedCapabilities = selectedPortal ? readCapabilityLabels(selectedPortal.config) : [];
    const selectedGuildName = guilds.find((guild) => guild.id === selectedGuildId)?.name ?? selectedPortal?.integration?.discordGuildName ?? tenantConnection?.selectedGuildName ?? selectedGuildId;
    const selectedChannelName = channels.find((channel) => channel.id === selectedChannelId)?.name ?? readString(selectedPortal?.integration?.discordChannelNames?.[selectedChannelId]) ?? selectedChannelId;
    return {
      connectionBadge: formatConnectionBadge(tenantConnection?.status),
      missingFounderLinks: summary?.connections.filter((connection) => !connection.founderLinked).length ?? 0,
      portalStatus: formatPortalStatus(selectedPortal),
      selectedCapabilities,
      selectedChannelName,
      selectedGuildName,
      tenantConnection,
    };
  }, [channels, guilds, selectedChannelId, selectedGuildId, selectedPortal, summary?.connections, tenantConnection]);

  async function loadSetupState() {
    setLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/accelerator/discord-agent/portals", { credentials: "same-origin" });
      const payload = await response.json().catch(() => null) as { error?: string; portals?: DiscordSetupPortalEntry[]; tenantConnection?: TenantDiscordConnectionSummary | null } | null;
      if (!response.ok) throw new Error(payload?.error || "Failed to load Discord setup.");
      const nextPortals = payload?.portals ?? [];
      setTenantConnection(payload?.tenantConnection ?? null);
      setPortals(nextPortals);
      setSelectedPortalId((current) => current && nextPortals.some((entry) => entry.portalId === current) ? current : nextPortals[0]?.portalId ?? "");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to load Discord setup.");
    } finally {
      setLoading(false);
    }
  }

  useDiscordSelectionEffects({
    loadSetupState,
    selectedPortal,
    selectedGuildId,
    tenantConnection,
    setAllowedPurposes,
    setCapabilities,
    setChannels,
    setCommandNamesText,
    setErrorMessage,
    setGuilds,
    setMentionTriggersText,
    setRefreshingChannels,
    setRefreshingGuilds,
    setReplyMode,
    setRuntimeEnabled,
    setSelectedChannelId,
    setSelectedGuildId,
    setTenantConnection,
    setUpdateRequestsEnabled,
  });

  async function publishLiveConfig() {
    if (!selectedPortal) return;
    if (tenantConnection?.status !== "connected") {
      setErrorMessage("Connect Discord for this tenant first.");
      return;
    }

    setPublishing(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/accelerator/discord-agent/portals/${selectedPortal.portalId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: runtimeEnabled,
          guildId: selectedGuildId,
          guildName: liveSummary.selectedGuildName,
          channelIds: selectedChannelId ? [selectedChannelId] : [],
          channelNames: selectedChannelId && liveSummary.selectedChannelName ? { [selectedChannelId]: liveSummary.selectedChannelName } : {},
          replyMode,
          commandNames: parseCsvList(commandNamesText),
          mentionTriggers: parseCsvList(mentionTriggersText),
          capabilities: capabilities ?? selectedPortal.config.capabilities,
          updateRequests: { enabled: updateRequestsEnabled, allowedPurposes },
        }),
      });
      const payload = await response.json().catch(() => null) as { error?: string; warning?: string | null; tenantConnection?: TenantDiscordConnectionSummary | null } | null;
      if (!response.ok) throw new Error(payload?.error || "Failed to publish the Discord runtime config.");
      if (payload?.tenantConnection) setTenantConnection(payload.tenantConnection);
      await loadSetupState();
      setStatusMessage(payload?.warning ? `Live config saved, but Discord still needs attention: ${payload.warning}` : "Live Discord runtime published.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to publish the Discord runtime config.");
    } finally {
      setPublishing(false);
    }
  }

  function connectDiscord() {
    const returnUrl = window.location.pathname;
    const url = new URL("/api/accelerator/discord-agent/connection/start", window.location.origin);
    url.searchParams.set("returnUrl", returnUrl);
    window.location.assign(url.toString());
  }

  return {
    allowedPurposes,
    capabilities,
    channels,
    commandNamesText,
    connectDiscord,
    errorMessage,
    guilds,
    liveSummary,
    loading,
    mentionTriggersText,
    portals,
    publishLiveConfig,
    publishing,
    refreshingChannels,
    refreshingGuilds,
    replyMode,
    runtimeEnabled,
    selectedChannelId,
    selectedGuildId,
    selectedPortal,
    selectedPortalId,
    setAllowedPurposes,
    setCapabilities,
    setCommandNamesText,
    setMentionTriggersText,
    setReplyMode,
    setRuntimeEnabled,
    setSelectedChannelId,
    setSelectedGuildId,
    setSelectedPortalId,
    setUpdateRequestsEnabled,
    statusMessage,
    updateRequestsEnabled,
  };
}

function useDiscordSelectionEffects(args: {
  loadSetupState: () => Promise<void>;
  selectedPortal: DiscordSetupPortalEntry | null;
  selectedGuildId: string;
  setAllowedPurposes: (value: string[]) => void;
  setCapabilities: (value: AcceleratorDiscordAgentConfig["capabilities"] | null) => void;
  setChannels: (value: DiscordChannelEntry[]) => void;
  setCommandNamesText: (value: string) => void;
  setErrorMessage: (value: string | null) => void;
  setGuilds: (value: DiscordGuildEntry[]) => void;
  setMentionTriggersText: (value: string) => void;
  setRefreshingChannels: (value: boolean) => void;
  setRefreshingGuilds: (value: boolean) => void;
  setReplyMode: (value: AcceleratorDiscordAgentConfig["replyMode"]) => void;
  setRuntimeEnabled: (value: boolean) => void;
  setSelectedChannelId: (value: string | ((current: string) => string)) => void;
  setSelectedGuildId: (value: string | ((current: string) => string)) => void;
  setTenantConnection: (value: TenantDiscordConnectionSummary | null) => void;
  setUpdateRequestsEnabled: (value: boolean) => void;
  tenantConnection: TenantDiscordConnectionSummary | null;
}) {
  const {
    loadSetupState,
    selectedGuildId,
    selectedPortal,
    setAllowedPurposes,
    setCapabilities,
    setChannels,
    setCommandNamesText,
    setErrorMessage,
    setGuilds,
    setMentionTriggersText,
    setRefreshingChannels,
    setRefreshingGuilds,
    setReplyMode,
    setRuntimeEnabled,
    setSelectedChannelId,
    setSelectedGuildId,
    setTenantConnection,
    setUpdateRequestsEnabled,
    tenantConnection,
  } = args;

  useEffect(() => { void loadSetupState(); }, [loadSetupState]);

  useEffect(() => {
    if (!selectedPortal) {
      setGuilds([]);
      setChannels([]);
      setSelectedGuildId("");
      setSelectedChannelId("");
      return;
    }
    const fallbackGuildId = selectedPortal.integration?.discordGuildId ?? selectedPortal.config.guildId ?? tenantConnection?.selectedGuildId ?? "";
    const fallbackChannelId = selectedPortal.integration?.discordChannelIds?.[0] ?? selectedPortal.config.channelIds?.[0] ?? "";
    setSelectedGuildId((current) => current || fallbackGuildId);
    setSelectedChannelId((current) => current || fallbackChannelId);
    setRuntimeEnabled(selectedPortal.config.enabled);
    setReplyMode(selectedPortal.config.replyMode);
    setCommandNamesText(selectedPortal.config.commandNames.join(", "));
    setMentionTriggersText(selectedPortal.config.mentionTriggers.join(", "));
    setUpdateRequestsEnabled(selectedPortal.config.updateRequests.enabled);
    setAllowedPurposes([...selectedPortal.config.updateRequests.allowedPurposes]);
    setCapabilities({ ...selectedPortal.config.capabilities });
  }, [selectedPortal, tenantConnection?.selectedGuildId, setAllowedPurposes, setCapabilities, setChannels, setCommandNamesText, setGuilds, setMentionTriggersText, setReplyMode, setRuntimeEnabled, setSelectedChannelId, setSelectedGuildId, setUpdateRequestsEnabled]);

  useEffect(() => {
    if (tenantConnection?.status !== "connected") {
      setGuilds([]);
      setChannels([]);
      return;
    }
    const abortController = new AbortController();
    async function loadGuilds() {
      setRefreshingGuilds(true);
      try {
        const response = await fetch("/api/accelerator/discord-agent/guilds", { credentials: "same-origin", signal: abortController.signal });
        const payload = await response.json().catch(() => null) as { error?: string; guilds?: DiscordGuildEntry[]; selectedGuildId?: string | null } | null;
        if (!response.ok) throw new Error(payload?.error || "Failed to load Discord guilds.");
        const nextGuilds = payload?.guilds ?? [];
        setGuilds(nextGuilds);
        setSelectedGuildId((current) => current && nextGuilds.some((entry) => entry.id === current) ? current : payload?.selectedGuildId ?? selectedPortal?.integration?.discordGuildId ?? selectedPortal?.config.guildId ?? nextGuilds[0]?.id ?? "");
      } catch (error) {
        if (!abortController.signal.aborted) setErrorMessage(error instanceof Error ? error.message : "Failed to load Discord guilds.");
      } finally {
        if (!abortController.signal.aborted) setRefreshingGuilds(false);
      }
    }
    void loadGuilds();
    return () => abortController.abort();
  }, [selectedPortal?.config.guildId, selectedPortal?.integration?.discordGuildId, setChannels, setErrorMessage, setGuilds, setRefreshingGuilds, setSelectedGuildId, tenantConnection?.status]);

  useEffect(() => {
    if (tenantConnection?.status !== "connected" || !selectedGuildId) {
      setChannels([]);
      return;
    }
    const abortController = new AbortController();
    async function loadChannels() {
      setRefreshingChannels(true);
      try {
        const response = await fetch(`/api/accelerator/discord-agent/guilds/${encodeURIComponent(selectedGuildId)}/channels`, { credentials: "same-origin", signal: abortController.signal });
        const payload = await response.json().catch(() => null) as { error?: string; channels?: DiscordChannelEntry[]; tenantConnection?: TenantDiscordConnectionSummary | null } | null;
        if (payload?.tenantConnection) setTenantConnection(payload.tenantConnection);
        if (!response.ok) throw new Error(payload?.error || "Failed to load Discord channels.");
        const nextChannels = payload?.channels ?? [];
        setChannels(nextChannels);
        setSelectedChannelId((current) => current && nextChannels.some((entry) => entry.id === current) ? current : selectedPortal?.integration?.discordChannelIds?.[0] ?? selectedPortal?.config.channelIds?.[0] ?? nextChannels[0]?.id ?? "");
      } catch (error) {
        if (!abortController.signal.aborted) {
          setChannels([]);
          setErrorMessage(error instanceof Error ? error.message : "Failed to load Discord channels.");
        }
      } finally {
        if (!abortController.signal.aborted) setRefreshingChannels(false);
      }
    }
    void loadChannels();
    return () => abortController.abort();
  }, [selectedGuildId, selectedPortal?.config.channelIds, selectedPortal?.integration?.discordChannelIds, setChannels, setErrorMessage, setRefreshingChannels, setSelectedChannelId, setTenantConnection, tenantConnection?.status]);
}
