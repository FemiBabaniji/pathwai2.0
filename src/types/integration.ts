// ════════════════════════════════════════════════════════════════════════════
// Integration Types
// Type definitions for OAuth integrations and sync operations
// ════════════════════════════════════════════════════════════════════════════

// ── Provider Types ───────────────────────────────────────────────────────────

export type IntegrationProvider =
  | "gmail"
  | "outlook"
  | "slack"
  | "discord"
  | "zoom"
  | "meeting"
  | "whatsapp"
  | "notion"; // Generic meeting type in DB

export type ConnectionStatus =
  | "connected"
  | "disconnected"
  | "error"
  | "pending"
  | "syncing";

export type EmailIntegrationLifecycleState =
  | "draft"
  | "awaiting_authorization"
  | "authorized"
  | "identity_unresolved"
  | "scope_incomplete"
  | "ready_to_sync"
  | "syncing"
  | "degraded"
  | "revoked";

export type EmailIntegrationReadinessReason =
  | "source_disabled"
  | "authorization_pending"
  | "authorization_missing"
  | "provider_connection_error"
  | "realtime_trigger_unhealthy"
  | "mailbox_identity_missing"
  | "engagement_start_date_missing"
  | "communication_scope_empty"
  | "communication_scope_unconfirmed"
  | "token_refresh_required";

export type EmailCursorStatus = "uninitialized" | "initialized";
export type EmailTokenStatus = "healthy" | "reconnect_required" | "unknown";

// ── Database Row Types ───────────────────────────────────────────────────────

export type IntegrationRow = {
  id: string;
  engagement_id: string;
  integration_type: IntegrationProvider;
  is_enabled: boolean;
  credentials: string | null; // Encrypted JSON string
  settings: IntegrationSettings;
  client_domains: string[];
  auto_ingest: boolean;
  last_sync_at: string | null;
  sync_cursor?: Record<string, unknown> | null;
  lifecycle_state?: EmailIntegrationLifecycleState | null;
  readiness_reasons?: EmailIntegrationReadinessReason[] | string[] | null;
  provider_account_email?: string | null;
  provider_account_id?: string | null;
  identity_resolved_at?: string | null;
  auth_completed_at?: string | null;
  last_successful_sync_at?: string | null;
  last_failed_sync_at?: string | null;
  last_failure_code?: string | null;
  last_failure_message?: string | null;
  needs_reconsent?: boolean;
  created_at: string;
  updated_at: string;
};

export type IngestionQueueRow = {
  id: string;
  engagement_id: string;
  integration_id: string;
  source_type: "email" | "meeting" | "slack" | "discord" | "document";
  source_id: string;
  source_data: Record<string, unknown>;
  suggested_room: string | null;
  suggested_block: SuggestedBlock | null;
  summary: string | null;
  status: "pending" | "approved" | "rejected" | "auto_ingested";
  processed_at: string | null;
  processed_by: string | null;
  created_at: string;
};

// ── Settings Types ───────────────────────────────────────────────────────────

import type { StoredSourcePolicy } from "@/types/source-policy";

export type IntegrationSettings = {
  // Connection status
  connectionStatus?: ConnectionStatus;
  connectedEmail?: string;
  userEmail?: string;
  connectedName?: string;
  connectedAt?: string;
  lastError?: string;
  lastErrorAt?: string;
  healthStatus?: string;
  healthError?: string;
  lastHealthCheck?: string;

  // Provider-specific settings
  // Slack
  slackTeamId?: string;
  slackTeamName?: string;
  slackChannelIds?: string[];
  slackChannelNames?: Record<string, string>; // channelId -> name

  // Discord
  discordGuildId?: string;
  discordGuildName?: string;
  discordChannelIds?: string[];
  discordChannelNames?: Record<string, string>;

  // Zoom
  zoomUserId?: string;
  zoomAccountId?: string;

  // Notion
  notionWorkspaceId?: string;
  notionWorkspaceName?: string;
  notionWorkspaceIcon?: string;
  notionPageIds?: string[];
  notionDatabaseIds?: string[];

  // Sync cursor for incremental sync
  syncCursor?: string;
  lastMessageId?: string;
  lastEmailId?: string;

  // Ingestion relevance and routing
  ingestionConfig?: IngestionConfig;
  sourcePolicy?: StoredSourcePolicy;
};

export type EmailScopeRow = {
  id: string;
  integration_id: string;
  engagement_id: string;
  mailbox_owner_email: string | null;
  mailbox_owner_provider_id: string | null;
  communication_scope_participant_emails: string[];
  since_date: string | null;
  until_date: string | null;
  allowed_senders: string[];
  allowed_domains: string[];
  confirmed_by: string | null;
  confirmed_at: string | null;
  readiness_state: "scope_incomplete" | "ready_to_sync" | "degraded" | "revoked";
  readiness_reasons: EmailIntegrationReadinessReason[] | string[];
  created_at: string;
  updated_at: string;
};

export type IngestionConfig = {
  focusTopics?: string[];
  ignoreTopics?: string[];
  allowedSenders?: string[];
  suggestedRoom?: "scope" | "meetings" | "research" | "outcomes" | "deliverables";
  suggestedBlockType?: string;
  minimumContentLength?: number;
  requireReview?: boolean;
};

export type SuggestedBlock = {
  type: string;
  title?: string;
  content: string;
  metadata?: Record<string, unknown>;
};

// ── Sync Result Types ────────────────────────────────────────────────────────

export type SyncResult = {
  success: boolean;
  itemsFound: number;
  itemsQueued: number;
  itemsAutoIngested: number;
  errors: string[];
  syncedAt: string;
};

// ── Email Types ──────────────────────────────────────────────────────────────

export type EmailMessage = {
  id: string;
  threadId?: string;
  subject: string;
  from: EmailAddress;
  to: EmailAddress[];
  cc?: EmailAddress[];
  date: string;
  snippet: string;
  body: string;
  bodyHtml?: string;
};

export type EmailAddress = {
  email: string;
  name?: string;
};

// ── Chat Message Types ───────────────────────────────────────────────────────

export type ChatMessage = {
  id: string;
  channelId: string;
  channelName?: string;
  author: {
    id: string;
    name: string;
    avatar?: string;
  };
  content: string;
  timestamp: string;
  threadId?: string;
  replyCount?: number;
};

// ── Meeting Types ────────────────────────────────────────────────────────────

export type MeetingRecording = {
  id: string;
  meetingId: string;
  topic: string;
  startTime: string;
  duration: number; // minutes
  hostEmail?: string;
  participants?: string[];
  transcript?: string;
  recordingUrl?: string;
};

// ── API Response Types ───────────────────────────────────────────────────────

export type IntegrationResponse = {
  id: string;
  type: IntegrationProvider;
  isEnabled: boolean;
  autoIngest: boolean;
  clientDomains: string[];
  settings: IntegrationSettings;
  lastSyncAt: string | null;
  lifecycleState?: EmailIntegrationLifecycleState | null;
  readinessReasons?: EmailIntegrationReadinessReason[] | string[];
  providerAccountEmail?: string | null;
  providerAccountId?: string | null;
  identityResolvedAt?: string | null;
  tokenStatus?: EmailTokenStatus;
  cursorStatus?: EmailCursorStatus;
  communicationScopeCount?: number;
  engagementStartDate?: string | null;
  createdAt: string;
};

export type QueueItemResponse = {
  id: string;
  sourceType: "email" | "meeting" | "slack" | "discord" | "document";
  sourceId: string;
  sourceData: {
    subject?: string;
    from?: string;
    preview?: string;
    meetingTitle?: string;
    author?: string;
    channelName?: string;
  };
  suggestedRoom: string | null;
  suggestedBlock: SuggestedBlock | null;
  summary: string | null;
  status: "pending" | "approved" | "rejected" | "auto_ingested";
  createdAt: string;
};

// ── OAuth Provider Config ────────────────────────────────────────────────────

export type OAuthProviderConfig = {
  authUrl: string;
  tokenUrl: string;
  scopes: string[];
  clientIdEnv: string;
  clientSecretEnv: string;
  revokeUrl?: string;
  userInfoUrl?: string;
};

// ── Webhook Trigger Types ───────────────────────────────────────────────────

export type TriggerStatus = "active" | "paused" | "error" | "deleted";

export type IntegrationTriggerRow = {
  id: string;
  integration_id: string;
  trigger_id: string;
  trigger_type: string;
  provider: string;
  status: TriggerStatus;
  config: Record<string, unknown>;
  last_event_at: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
};

// ── Background Job Types ────────────────────────────────────────────────────

export type JobStatus = "pending" | "processing" | "completed" | "failed" | "dead_letter";
export type JobType =
  | "summarize"
  | "summarize_and_ingest"
  | "create_block"
  | "sync"
  | "ingestion.summarize"
  | "ingestion.summarize-and-ingest"
  | "engagement.create-block"
  | "live-deal-room.observation-followup"
  | "live-deal-room.runtime"
  | "automation-events.runtime";

export type BackgroundJobRow = {
  id: string;
  job_type: JobType;
  status: JobStatus;
  payload: Record<string, unknown>;
  result: Record<string, unknown> | null;
  error_message: string | null;
  attempts: number;
  max_attempts: number;
  locked_at: string | null;
  locked_by: string | null;
  scheduled_for: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

// ── Webhook Event Types ─────────────────────────────────────────────────────

export type WebhookEventRow = {
  id: string;
  provider: string;
  event_type: string;
  trigger_id: string | null;
  integration_id: string | null;
  payload: Record<string, unknown>;
  processed: boolean;
  processing_result: Record<string, unknown> | null;
  idempotency_key: string | null;
  received_at: string;
};

// ── Sync Cursor Types ───────────────────────────────────────────────────────

export type SyncCursor = {
  lastEmailId?: string;
  lastEmailDate?: string;
  lastSlackTs?: string;
  lastDiscordId?: string;
  lastZoomRecordingId?: string;
  lastZoomDate?: string;
};
