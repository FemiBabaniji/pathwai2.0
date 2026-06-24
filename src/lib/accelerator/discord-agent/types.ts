import type {
  PortfolioContextVisibilityScope,
  PortfolioFounderRequestPurpose,
} from "@/lib/accelerator/portfolio/schema";

export type AcceleratorDiscordAgentReplyMode =
  | "mention"
  | "slash_command"
  | "mention_and_slash";

export type AcceleratorDiscordAgentIdentityResolution = {
  allowPortalSlugLookup: boolean;
  allowFounderNameMatch: boolean;
  allowStartupNameMatch: boolean;
  discordUserPortalMap: Readonly<Record<string, string>>;
};

export type AcceleratorDiscordAgentCapabilities = {
  profileSummary: boolean;
  startupHelp: boolean;
  networkingSearch: boolean;
  founderMatching: boolean;
  mentorMatching: boolean;
  introRecommendations: boolean;
  updateRequestHandling: boolean;
};

export type AcceleratorDiscordAgentTrustPolicy = {
  audience: "tenant_member";
  usePublishedDataOnly: true;
  allowContactShare: false;
  allowScheduleShare: false;
  escalateAmbiguousIdentity: boolean;
  escalateSensitiveRequests: boolean;
};

export type AcceleratorDiscordAgentUpdateRequestSettings = {
  enabled: boolean;
  allowedPurposes: readonly PortfolioFounderRequestPurpose[];
  defaultVisibilityScope: PortfolioContextVisibilityScope;
  requireFounderConfirmation: boolean;
  requireOperatorReviewForSensitiveFields: boolean;
};

export type AcceleratorDiscordAgentPromptOverrides = {
  persona: string | null;
  answerStyle: string | null;
  escalationCopy: string | null;
};

export type AcceleratorDiscordAgentCommandRegistration = {
  status: "not_requested" | "registered" | "failed";
  guildId: string | null;
  registeredAt: string | null;
  lastError: string | null;
  commandNames: readonly string[];
};

export type AcceleratorDiscordAgentLiveReadiness = {
  operatorConnectionReady: boolean;
  founderLinkReady: boolean;
  botCredentialsReady: boolean;
  commandRegistrationReady: boolean;
  liveReady: boolean;
  lastCheckedAt: string | null;
};

export type AcceleratorDiscordAgentConfig = {
  enabled: boolean;
  tenantSlug: string | null;
  guildId: string | null;
  channelIds: readonly string[];
  linkedDiscordUserId: string | null;
  linkedDiscordUsername: string | null;
  linkedDiscordDisplayName: string | null;
  linkedDiscordAvatarUrl: string | null;
  linkedDiscordAt: string | null;
  replyMode: AcceleratorDiscordAgentReplyMode;
  commandNames: readonly string[];
  mentionTriggers: readonly string[];
  requireExplicitProfileForSelfQueries: boolean;
  identityResolution: AcceleratorDiscordAgentIdentityResolution;
  capabilities: AcceleratorDiscordAgentCapabilities;
  trustPolicy: AcceleratorDiscordAgentTrustPolicy;
  updateRequests: AcceleratorDiscordAgentUpdateRequestSettings;
  promptOverrides: AcceleratorDiscordAgentPromptOverrides;
  commandRegistration: AcceleratorDiscordAgentCommandRegistration;
  liveReadiness: AcceleratorDiscordAgentLiveReadiness;
};

export type TenantDiscordConnectionStatus =
  | "not_connected"
  | "connected"
  | "reconnect_required";

export type TenantDiscordInstallStatus = {
  guildId: string | null;
  guildName: string | null;
  ready: boolean;
  checkedAt: string | null;
  error: string | null;
  channelCount: number;
};

export type TenantDiscordConnectionSettings = {
  connectionStatus: TenantDiscordConnectionStatus;
  operatorUserId: string | null;
  operatorDiscordUserId: string | null;
  operatorDiscordUsername: string | null;
  operatorDiscordDisplayName: string | null;
  operatorDiscordAvatarUrl: string | null;
  operatorConnectedAt: string | null;
  selectedGuildId: string | null;
  selectedGuildName: string | null;
  installStatus: TenantDiscordInstallStatus;
};

export type TenantDiscordConnectionSummary = {
  id: string | null;
  tenantId: string;
  status: TenantDiscordConnectionStatus;
  lifecycleState: string | null;
  isEnabled: boolean;
  operatorDiscordUserId: string | null;
  operatorDiscordUsername: string | null;
  operatorDiscordDisplayName: string | null;
  operatorDiscordAvatarUrl: string | null;
  operatorConnectedAt: string | null;
  selectedGuildId: string | null;
  selectedGuildName: string | null;
  installReady: boolean;
  installCheckedAt: string | null;
  installError: string | null;
  installChannelCount: number;
  readinessReasons: readonly string[];
};
