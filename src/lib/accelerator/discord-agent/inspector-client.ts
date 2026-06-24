import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";
import { normalizeAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/schema";
import type {
  PortfolioChangeTimelineItem,
  PortfolioEnrichmentProposal,
  PortfolioFounderRequest,
} from "@/lib/accelerator/portfolio/schema";

export type DiscordAgentConnectionStatus = "not_connected" | "draft" | "live" | "needs_attention";
export type DiscordAgentInspectorTone = "neutral" | "success" | "warning" | "critical";

export type FounderDiscordAgentInspectorItem = {
  id: string;
  at: string | null;
  title: string;
  description: string;
  tone: DiscordAgentInspectorTone;
  statusLabel: string;
};

export type FounderDiscordAgentInspectorSummary = {
  status: DiscordAgentConnectionStatus;
  statusLabel: string;
  statusTone: DiscordAgentInspectorTone;
  description: string;
  guildId: string | null;
  channelCount: number;
  persistenceLabel: string;
  liveCapabilities: readonly string[];
  pendingReviewCount: number;
  openRequestCount: number;
  draftNotice: string | null;
  items: readonly FounderDiscordAgentInspectorItem[];
};

function unique<T>(values: readonly T[]) {
  return [...new Set(values)];
}

function compareIsoDesc(left: string | null | undefined, right: string | null | undefined) {
  return new Date(right ?? 0).getTime() - new Date(left ?? 0).getTime();
}

function truncate(value: string | null | undefined, maxLength: number) {
  if (!value) return null;
  if (value.length <= maxLength) return value;
  return `${value.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

function readCapabilityLabels(config: AcceleratorDiscordAgentConfig) {
  const labels: string[] = [];
  if (config.capabilities.networkingSearch) labels.push("directory search");
  if (config.capabilities.founderMatching) labels.push("founder matching");
  if (config.capabilities.startupHelp) labels.push("startup help");
  if (config.capabilities.updateRequestHandling) labels.push("update requests");
  if (config.capabilities.profileSummary) labels.push("founder summaries");
  if (config.capabilities.mentorMatching) labels.push("mentor matching");
  if (config.capabilities.introRecommendations) labels.push("intro recommendations");
  return labels;
}

function isConfigLiveReady(config: AcceleratorDiscordAgentConfig) {
  const liveReadiness = config.liveReadiness;

  return liveReadiness.liveReady
    || (
      config.enabled
      && Boolean(config.guildId)
      && config.channelIds.length > 0
      && Boolean(config.linkedDiscordUserId)
      && config.commandRegistration.status === "registered"
    );
}

function readFoundingStatus(args: {
  draftConfig: AcceleratorDiscordAgentConfig;
  publishedConfig: AcceleratorDiscordAgentConfig;
  dirty: boolean;
}) {
  const liveConfig = args.publishedConfig;

  if (args.dirty) {
    return {
      status: "draft" as const,
      statusLabel: "Draft",
      statusTone: "warning" as const,
      description: "Discord settings are saved in draft but not live yet. Publish to activate the agent.",
    };
  }

  if (isConfigLiveReady(liveConfig)) {
    return {
      status: "live" as const,
      statusLabel: "Live",
      statusTone: "success" as const,
      description: "Discord agent is live. Members can ask for BFN search, startup help, and update-request support.",
    };
  }

  if (liveConfig.enabled || liveConfig.guildId || liveConfig.channelIds.length > 0) {
    return {
      status: "needs_attention" as const,
      statusLabel: "Needs attention",
      statusTone: "critical" as const,
      description: "Discord agent needs attention before members can use it safely. Review channels, identity rules, or publish state.",
    };
  }

  void args.draftConfig;
  return {
    status: "not_connected" as const,
    statusLabel: "Not connected",
    statusTone: "neutral" as const,
    description: "Connect Discord to let members ask BFN for networking and startup help where they already chat.",
  };
}

function mapFounderRequestTone(status: PortfolioFounderRequest["status"]): DiscordAgentInspectorTone {
  switch (status) {
    case "review_needed":
      return "warning";
    case "due":
      return "critical";
    case "submitted":
    case "done":
      return "success";
    default:
      return "neutral";
  }
}

function buildFounderRequestStatusLabel(status: PortfolioFounderRequest["status"]) {
  switch (status) {
    case "review_needed":
      return "Review needed";
    case "due":
      return "Due";
    case "submitted":
      return "Submitted";
    case "done":
      return "Done";
    default:
      return "Requested";
  }
}

function isDiscordFounderRequest(request: PortfolioFounderRequest) {
  return request.purpose === "context_refresh"
    || request.purpose === "update_request"
    || request.purpose === "stale_profile_nudge"
    || request.purpose === "proposal_review"
    || Boolean(request.campaignId);
}

function isDiscordProposal(proposal: PortfolioEnrichmentProposal | null | undefined) {
  return Boolean(proposal && proposal.metadata?.source === "discord_agent");
}

export function buildFounderDiscordAgentInspectorSummary(args: {
  draftConfig: AcceleratorDiscordAgentConfig | null | undefined;
  publishedConfig: AcceleratorDiscordAgentConfig | null | undefined;
  dirty: boolean;
  persistenceScope: "session" | "local_browser";
  requestInbox: readonly PortfolioFounderRequest[];
  pendingProposal: PortfolioEnrichmentProposal | null;
  changeTimeline: readonly PortfolioChangeTimelineItem[];
}): FounderDiscordAgentInspectorSummary {
  const draftConfig = normalizeAcceleratorDiscordAgentConfig(args.draftConfig);
  const publishedConfig = normalizeAcceleratorDiscordAgentConfig(args.publishedConfig);
  const status = readFoundingStatus({
    draftConfig,
    publishedConfig,
    dirty: args.dirty,
  });
  const discordRequests = args.requestInbox.filter(isDiscordFounderRequest);
  const pendingDiscordProposal = isDiscordProposal(args.pendingProposal)
    && (args.pendingProposal?.status === "proposed" || args.pendingProposal?.status === "edited")
      ? args.pendingProposal
      : null;
  const timelineLookup = new Map(
    args.changeTimeline.map((item) => [item.proposalId, item] as const),
  );
  const requestItems = discordRequests.map((request) => ({
    id: request.id,
    at: request.createdAt,
    title: request.title,
    description: request.description ?? "Discord agent activity is waiting on your response or review.",
    tone: mapFounderRequestTone(request.status),
    statusLabel: buildFounderRequestStatusLabel(request.status),
  }));

  const proposalItems = pendingDiscordProposal
    ? [{
        id: pendingDiscordProposal.id,
        at: timelineLookup.get(pendingDiscordProposal.id)?.at ?? pendingDiscordProposal.createdAt,
        title: "Discord update draft ready for review",
        description: truncate(
          pendingDiscordProposal.activitySummary
          ?? pendingDiscordProposal.summary,
          160,
        ) ?? "Review the Discord-origin founder update before anything public changes.",
        tone: "warning" as const,
        statusLabel: pendingDiscordProposal.status === "edited" ? "Edited draft" : "Draft ready",
      }]
    : [];

  const items = [...requestItems, ...proposalItems]
    .sort((left, right) => compareIsoDesc(left.at, right.at) || left.id.localeCompare(right.id))
    .slice(0, 4);

  const pendingReviewCount = unique([
    ...discordRequests
      .filter((request) => request.status === "review_needed")
      .map((request) => request.proposalId ?? `request:${request.id}`),
    ...(pendingDiscordProposal ? [pendingDiscordProposal.id] : []),
  ]).length;

  return {
    status: status.status,
    statusLabel: status.statusLabel,
    statusTone: status.statusTone,
    description: status.description,
    guildId: publishedConfig.guildId,
    channelCount: publishedConfig.channelIds.length,
    persistenceLabel: args.persistenceScope === "local_browser" ? "Saved in this browser" : "Saved in this session",
    liveCapabilities: readCapabilityLabels(publishedConfig),
    pendingReviewCount,
    openRequestCount: discordRequests.filter((request) => request.status !== "done").length,
    draftNotice: args.dirty
      ? "Draft settings are ahead of the live Discord agent. Publish when you are ready to change member behavior."
      : null,
    items,
  };
}
