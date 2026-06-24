// ════════════════════════════════════════════════════════════════════════════
// Sync Orchestrator (Composio-powered)
// Coordinates syncing content from integrations to ingestion queue
// Uses Composio's unified API for all provider interactions
// ════════════════════════════════════════════════════════════════════════════

import { SupabaseClient } from "@supabase/supabase-js";
import {
  fetchEmails,
  fetchSlackMessages,
  fetchDiscordMessages,
  fetchZoomRecordings,
  getConnectionStatus,
} from "@/lib/composio/client";
import type {
  IntegrationRow,
  SyncResult,
  SuggestedBlock,
  IngestionConfig,
} from "@/types/integration";
import { generateJsonCompletion } from "@/lib/ai/client";
import { getLogger, serializeError } from "@/lib/observability/logger";
import { withRetry } from "./retry";
import { getValidCredentials } from "./token-refresh";
import { fetchNotionSyncItems } from "./notion";
import {
  buildEngagementEmailScope,
  emailMatchesEngagementScope,
  type EngagementEmailScope,
  validateEngagementEmailScope,
} from "./email-scope";
import {
  evaluateEmailIntegrationReadiness,
  getEmailReadinessErrorMessages,
} from "./readiness";
import { logIntegrationEvent } from "./events";
import { approveQueueItem, queueSuggestedBlock } from "@/lib/engagement/ingestion";
import { resolveSourcePolicy, type SourcePolicyItem } from "@/lib/source-policy/runtime";

// ── Types ────────────────────────────────────────────────────────────────────

type SourceItem = {
  sourceType: "email" | "meeting" | "slack" | "discord" | "document";
  sourceId: string;
  sourceData: Record<string, unknown>;
  content: string; // Text content for AI summarization
};

interface IntegrationSettings {
  connectionStatus?: "connected" | "disconnected" | "error" | "pending" | "syncing";
  composioAccountId?: string;
  composioUserId?: string;
  connectedEmail?: string;
  userEmail?: string;
  slackChannelIds?: string[];
  discordGuildId?: string;
  discordChannelIds?: string[];
  clientDomains?: string[];
  notionPageIds?: string[];
  notionDatabaseIds?: string[];
  ingestionConfig?: IngestionConfig;
  healthStatus?: string;
}

// Sync cursors for incremental fetching
interface SyncCursor {
  lastEmailId?: string;
  lastEmailDate?: string;
  emailFetchAfter?: string;
  emailMode?: "bootstrap" | "incremental";
  emailBootstrapCompletedAt?: string;
  lastSlackTs?: string;
  lastDiscordId?: string;
  lastZoomRecordingId?: string;
  lastZoomDate?: string;
  lastNotionEditedTime?: string;
}

type EmailSyncPlan = {
  mode: "bootstrap" | "incremental";
  after: string | null;
  maxResults: number;
};

type StructuredSyncOutcome = {
  integrationType: string;
  mode: "bootstrap" | "incremental" | "standard";
  fetchAfter: string | null;
  fetchedCount: number;
  scopeRejectedCount: number;
  policyRejectedCount: number;
  queuedCount: number;
  autoIngestedCount: number;
  processingErrorCount: number;
  cursorStatus: "initialized" | "unchanged";
  success: boolean;
  completedAt: string;
};

// ── Main Sync Function ───────────────────────────────────────────────────────

/**
 * Sync an integration - fetch new content and add to ingestion queue
 */
export async function syncIntegration(
  supabase: SupabaseClient,
  integrationId: string
): Promise<SyncResult> {
  const startTime = new Date().toISOString();
  const errors: string[] = [];
  let itemsFound = 0;
  let itemsQueued = 0;
  let itemsAutoIngested = 0;
  let scopeRejectedCount = 0;
  let policyRejectedCount = 0;
  let processingErrorCount = 0;
  let syncMode: StructuredSyncOutcome["mode"] = "standard";
  let fetchAfter: string | null = null;

  // Fetch integration
  const { data: integration, error: fetchError } = await supabase
    .from("engagement_integrations")
    .select("*")
    .eq("id", integrationId)
    .single();

  if (fetchError || !integration) {
    return {
      success: false,
      itemsFound: 0,
      itemsQueued: 0,
      itemsAutoIngested: 0,
      errors: ["Integration not found"],
      syncedAt: startTime,
    };
  }

  // Check if enabled
  if (!integration.is_enabled) {
    return {
      success: false,
      itemsFound: 0,
      itemsQueued: 0,
      itemsAutoIngested: 0,
      errors: ["Integration is disabled"],
      syncedAt: startTime,
    };
  }

  const settings = integration.settings as IntegrationSettings;
  let items: SourceItem[] = [];
  let emailScope: EngagementEmailScope | null = null;

  if (integration.integration_type === "notion") {
    const credentialResult = await getValidCredentials(supabase, integration as IntegrationRow);
    if (!credentialResult.success || !credentialResult.credentials) {
      return {
        success: false,
        itemsFound: 0,
        itemsQueued: 0,
        itemsAutoIngested: 0,
        errors: [credentialResult.error || "Notion credentials are not available"],
        syncedAt: startTime,
      };
    }

    try {
      const notionItems = await fetchNotionSyncItems(credentialResult.credentials.accessToken, {
        sourceIds: [...(settings.notionPageIds || []), ...(settings.notionDatabaseIds || [])],
        lastSyncedAt: integration.last_sync_at,
      });
      items = notionItems.map((item) => notionToSourceItem({
        id: item.id,
        title: item.title,
        url: item.url,
        notionObject: item.objectType,
        lastEditedTime: item.lastEditedTime,
        content: item.content,
      }));
    } catch (error) {
      return {
        success: false,
        itemsFound: 0,
        itemsQueued: 0,
        itemsAutoIngested: 0,
        errors: [error instanceof Error ? error.message : "Failed to fetch Notion content"],
        syncedAt: startTime,
      };
    }
  }

  // Get Composio account ID from credentials or settings
  let composioAccountId = settings?.composioAccountId;

  // Try parsing credentials if no account ID in settings
  if (!composioAccountId && integration.credentials) {
    try {
      const creds = typeof integration.credentials === "string"
        ? JSON.parse(integration.credentials)
        : integration.credentials;
      composioAccountId = creds.composioAccountId;
    } catch {
      // Ignore parse errors
    }
  }

  if (integration.integration_type !== "notion" && !composioAccountId) {
    return {
      success: false,
      itemsFound: 0,
      itemsQueued: 0,
      itemsAutoIngested: 0,
      errors: ["No Composio account ID found. Please reconnect the integration."],
      syncedAt: startTime,
    };
  }

  const activeComposioAccountId = composioAccountId || "";
  let composioEntityId = settings?.composioUserId;
  if (!composioEntityId && integration.integration_type !== "notion") {
    const { data: engagementOwner } = await supabase
      .from("engagements")
      .select("owner_id")
      .eq("id", integration.engagement_id)
      .single();
    composioEntityId = engagementOwner?.owner_id || integration.engagement_id;
  }
  const existingCursor = (integration.sync_cursor || {}) as SyncCursor;

  if (integration.integration_type === "gmail" || integration.integration_type === "outlook") {
    const readinessContext = await loadEmailReadinessContext(
      supabase,
      integration.engagement_id,
      integration.id,
    );
    const readiness = evaluateEmailIntegrationReadiness({
      integration: integration as IntegrationRow,
      settings,
      emailScope: readinessContext.emailScope,
      engagementStartDate: readinessContext.engagementStartDate,
      participantEmails: readinessContext.participantEmails,
    });

    await supabase
      .from("engagement_integrations")
      .update({
        lifecycle_state: readiness.lifecycleState,
        readiness_reasons: readiness.readinessReasons,
        updated_at: startTime,
      })
      .eq("id", integrationId);

    if (readinessContext.emailScope) {
      await supabase
        .from("engagement_email_scopes")
        .update({
          readiness_state: readiness.lifecycleState === "ready_to_sync" ? "ready_to_sync" : "scope_incomplete",
          readiness_reasons: readiness.readinessReasons,
          updated_at: startTime,
        })
        .eq("integration_id", integrationId);
    }

    if (readiness.lifecycleState !== "ready_to_sync") {
      const readinessErrors = getEmailReadinessErrorMessages(readiness.readinessReasons);
      await supabase
        .from("engagement_integrations")
        .update({
          last_failed_sync_at: startTime,
          last_failure_code: "readiness_blocked",
          last_failure_message: readinessErrors[0] || "Integration is not ready to sync.",
          updated_at: startTime,
        })
        .eq("id", integrationId);

      await logIntegrationEvent(supabase, {
        engagementId: integration.engagement_id,
        eventType: "integration_sync_blocked",
        payload: {
          integrationId,
          integrationType: integration.integration_type,
          lifecycleState: readiness.lifecycleState,
          readinessReasons: readiness.readinessReasons,
          errors: readinessErrors,
        },
        actorType: "system",
      });

      return {
        success: false,
        itemsFound: 0,
        itemsQueued: 0,
        itemsAutoIngested: 0,
        errors: readinessErrors,
        syncedAt: startTime,
      };
    }

    emailScope = buildEngagementEmailScope({
      connectedMailbox: readiness.mailboxOwnerEmail,
      participantEmails: readinessContext.participantEmails,
      clientDomains: integration.client_domains || [],
      allowedSenders: settings.ingestionConfig?.allowedSenders || [],
      engagementStartDate: readiness.engagementStartDate,
    });
    const scopeIssues = validateEngagementEmailScope(emailScope);

    if (scopeIssues.length > 0) {
      return {
        success: false,
        itemsFound: 0,
        itemsQueued: 0,
        itemsAutoIngested: 0,
        errors: scopeIssues,
        syncedAt: startTime,
      };
    }

    const emailPlan = buildEmailSyncPlan(existingCursor, emailScope);
    syncMode = emailPlan.mode;
    fetchAfter = emailPlan.after;
  }

  // Verify connection is still active
  if (integration.integration_type !== "notion") {
    const connectionStatus = await getConnectionStatus(activeComposioAccountId);
    if (!connectionStatus.isConnected) {
    // Update integration status
      await supabase
        .from("engagement_integrations")
        .update({
          lifecycle_state: "degraded",
          readiness_reasons: ["provider_connection_error"],
          needs_reconsent: true,
          last_failed_sync_at: startTime,
          last_failure_code: "provider_connection_inactive",
          last_failure_message: `Connection inactive: ${connectionStatus.status}`,
          settings: {
            ...settings,
            connectionStatus: "error",
            error: `Connection inactive: ${connectionStatus.status}`,
          },
        })
        .eq("id", integrationId);

      await logIntegrationEvent(supabase, {
        engagementId: integration.engagement_id,
        eventType: "integration_reconnect_required",
        payload: {
          integrationId,
          integrationType: integration.integration_type,
          reason: "provider_connection_inactive",
          status: connectionStatus.status,
        },
        actorType: "system",
      });

      return {
        success: false,
        itemsFound: 0,
        itemsQueued: 0,
        itemsAutoIngested: 0,
        errors: [`Connection is not active (status: ${connectionStatus.status}). Please reconnect.`],
        syncedAt: startTime,
      };
    }
  }

  // Fetch items based on integration type using Composio

  // Retry options for Composio API calls
  const retryOptions = { maxRetries: 3, baseDelay: 1000 };

  try {
    if (integration.integration_type === "notion") {
      // Already fetched via direct OAuth.
    } else {
      switch (integration.integration_type) {
        case "gmail": {
          const emailPlan = buildEmailSyncPlan(existingCursor, emailScope);
          syncMode = emailPlan.mode;
          fetchAfter = emailPlan.after;
          const result = await withRetry(
            () => fetchEmails({
              connectedAccountId: activeComposioAccountId,
              entityId: composioEntityId,
              toolkit: "gmail",
              maxResults: emailPlan.maxResults,
              after: emailPlan.after || undefined,
            }),
            retryOptions
          );
          if (!result.success) {
            errors.push(result.error || "Failed to fetch Gmail emails");
          } else if (result.emails) {
            const filteredEmails = result.emails.filter((email) => !emailScope || emailMatchesEngagementScope(email, emailScope));
            scopeRejectedCount += result.emails.length - filteredEmails.length;
            items = filteredEmails.map((email) => emailToSourceItem(email));
          }
          break;
        }

        case "outlook": {
          const emailPlan = buildEmailSyncPlan(existingCursor, emailScope);
          syncMode = emailPlan.mode;
          fetchAfter = emailPlan.after;
          const result = await withRetry(
            () => fetchEmails({
              connectedAccountId: activeComposioAccountId,
              entityId: composioEntityId,
              toolkit: "outlook",
              maxResults: emailPlan.maxResults,
              after: emailPlan.after || undefined,
            }),
            retryOptions
          );
          if (!result.success) {
            errors.push(result.error || "Failed to fetch Outlook emails");
          } else if (result.emails) {
            const filteredEmails = result.emails.filter((email) => !emailScope || emailMatchesEngagementScope(email, emailScope));
            scopeRejectedCount += result.emails.length - filteredEmails.length;
            items = filteredEmails.map((email) => emailToSourceItem(email));
          }
          break;
        }

        case "slack": {
          const channelIds = settings.slackChannelIds || [];
          if (channelIds.length === 0) {
            errors.push("No Slack channels configured");
            break;
          }

          for (const channelId of channelIds) {
            const result = await withRetry(
              () => fetchSlackMessages({
                connectedAccountId: activeComposioAccountId,
                channel: channelId,
                limit: 50,
                oldest: integration.last_sync_at,
              }),
              retryOptions
            );
            if (!result.success) {
              errors.push(result.error || `Failed to fetch messages from channel ${channelId}`);
            } else if (result.messages) {
              items.push(...result.messages.map((msg) => chatToSourceItem(msg, "slack")));
            }
          }
          break;
        }

        case "discord": {
          const channelIds = settings.discordChannelIds || [];
          if (channelIds.length === 0) {
            errors.push("No Discord channels configured");
            break;
          }

          for (const channelId of channelIds) {
            const result = await withRetry(
              () => fetchDiscordMessages({
                connectedAccountId: activeComposioAccountId,
                channelId,
                limit: 50,
              }),
              retryOptions
            );
            if (!result.success) {
              errors.push(result.error || `Failed to fetch messages from channel ${channelId}`);
            } else if (result.messages) {
              items.push(...result.messages.map((msg) => chatToSourceItem(msg, "discord")));
            }
          }
          break;
        }

      case "meeting":
      case "meetings":
      case "zoom": {
        const from = integration.last_sync_at?.split("T")[0];
        const result = await withRetry(
          () => fetchZoomRecordings({
            connectedAccountId: activeComposioAccountId,
            from,
          }),
          retryOptions
        );
        if (!result.success) {
          errors.push(result.error || "Failed to fetch Zoom recordings");
        } else if (result.recordings) {
          items = result.recordings.map((rec) => meetingToSourceItem(rec));
        }
        break;
      }

      case "whatsapp":
        // WhatsApp is trigger-driven only. Manual sync is a no-op.
        break;

        default:
          errors.push(`Unknown integration type: ${integration.integration_type}`);
      }
    }
  } catch (error) {
    errors.push(`Sync failed: ${error}`);
  }

  itemsFound = items.length;

  // Process each item
  for (const item of items) {
    try {
      // Generate AI summary and suggestions
      const { summary, suggestedRoom, suggestedBlock } = await generateSummaryAndSuggestions(
        item
      );
      const adjusted = resolveSourcePolicy({
        item: toPolicyItem(item),
        settings: settings as unknown as Record<string, unknown>,
        autoIngest: integration.auto_ingest,
        summary,
        suggestedRoom,
        suggestedBlock,
      });

      if (!adjusted.accepted) {
        policyRejectedCount++;
        continue;
      }

      const finalizedSuggestedBlock = adjusted.suggestedBlock
        ? {
            ...adjusted.suggestedBlock,
            title: adjusted.suggestedBlock.title || getEmailSubject(item),
            content: item.sourceType === "email"
              ? String((item.sourceData.body as string | undefined) || adjusted.suggestedBlock.content || adjusted.summary || item.content)
              : adjusted.suggestedBlock.content,
          }
        : null;

      const queued = await queueSuggestedBlock(supabase, {
        engagementId: integration.engagement_id,
        integrationId,
        sourceType: item.sourceType,
        sourceId: item.sourceId,
        sourceData: {
          ...item.sourceData,
          sourcePolicy: {
            version: adjusted.policyVersion,
            explanation: adjusted.explanation,
            matchedRules: adjusted.matchedRules,
            publicationScope: adjusted.publicationScope,
          },
        },
        suggestedRoom: adjusted.suggestedRoom || "meetings",
        suggestedBlock: finalizedSuggestedBlock || {
          type: "text",
          title: getEmailSubject(item),
          content: item.sourceType === "email"
            ? String((item.sourceData.body as string | undefined) || adjusted.summary || item.content)
            : adjusted.summary || item.content,
        },
        summary: adjusted.summary || item.content.slice(0, 500),
      });

      if (!queued.success || !queued.item) {
        errors.push(`Failed to queue item ${item.sourceId}: ${queued.error || "unknown error"}`);
        continue;
      }

      if (adjusted.shouldAutoIngest && queued.item.status === "pending") {
        const approval = await approveQueueItem(supabase, {
          engagementId: integration.engagement_id,
          itemId: queued.item.id,
          actor: { type: "ai", model: "sync-auto-ingest" },
          suggestedRoom: adjusted.suggestedRoom || "meetings",
        });

        if (!approval.success) {
          errors.push(`Failed to auto-ingest item ${item.sourceId}: ${approval.error || "unknown error"}`);
        } else {
          itemsAutoIngested++;
        }
      } else {
        itemsQueued++;
      }
    } catch (error) {
      processingErrorCount++;
      errors.push(`Failed to process item ${item.sourceId}: ${error}`);
    }
  }

  // Build sync cursor from fetched items for incremental sync
  const newCursor = buildSyncCursor(items, integration.integration_type);
  const mergedCursor = mergeSyncCursor(existingCursor, newCursor, {
    integrationType: integration.integration_type,
    mode: syncMode === "standard" ? "incremental" : syncMode,
    fetchAfter,
    completedAt: startTime,
    itemsFound,
  });
  const syncOutcome: StructuredSyncOutcome = {
    integrationType: integration.integration_type,
    mode: syncMode,
    fetchAfter,
    fetchedCount: itemsFound,
    scopeRejectedCount,
    policyRejectedCount,
    queuedCount: itemsQueued,
    autoIngestedCount: itemsAutoIngested,
    processingErrorCount,
    cursorStatus: itemsFound > 0 ? "initialized" : "unchanged",
    success: errors.length === 0,
    completedAt: startTime,
  };
  const syncSucceeded = errors.length === 0;

  // Update last_sync_at, connection status, and sync cursor
  await supabase
    .from("engagement_integrations")
    .update({
      last_sync_at: startTime,
      last_successful_sync_at: syncSucceeded ? startTime : integration.last_successful_sync_at,
      last_failed_sync_at: syncSucceeded ? null : startTime,
      last_failure_code: syncSucceeded ? null : "sync_failed",
      last_failure_message: syncSucceeded ? null : errors[0] || "Sync failed",
      sync_cursor: mergedCursor,
      lifecycle_state: integration.integration_type === "gmail" || integration.integration_type === "outlook"
        ? "ready_to_sync"
        : integration.lifecycle_state,
      readiness_reasons: integration.integration_type === "gmail" || integration.integration_type === "outlook"
        ? []
        : integration.readiness_reasons,
      settings: {
        ...settings,
        connectionStatus: "connected",
        lastSyncAt: startTime,
        lastSyncSummary: `${itemsQueued} queued${itemsAutoIngested ? `, ${itemsAutoIngested} auto-ingested` : ""}`,
        lastError: errors[0] || null,
        lastSyncOutcome: syncOutcome,
      },
      updated_at: startTime,
    })
    .eq("id", integrationId);

  await logIntegrationEvent(supabase, {
    engagementId: integration.engagement_id,
    eventType: syncSucceeded ? "integration_sync_completed" : "integration_sync_failed",
    payload: {
      integrationId,
      integrationType: integration.integration_type,
      syncOutcome,
      errors,
    },
    actorType: "system",
  });

  return {
    success: syncSucceeded,
    itemsFound,
    itemsQueued,
    itemsAutoIngested,
    errors,
    syncedAt: startTime,
  };
}

async function loadEmailReadinessContext(
  supabase: SupabaseClient,
  engagementId: string,
  integrationId: string,
) {
  const [{ data: engagement }, { data: participants }, { data: emailScope }] = await Promise.all([
    supabase
      .from("engagements")
      .select("start_date")
      .eq("id", engagementId)
      .single(),
    supabase
      .from("engagement_participants")
      .select("email")
      .eq("engagement_id", engagementId),
    supabase
      .from("engagement_email_scopes")
      .select("*")
      .eq("integration_id", integrationId)
      .maybeSingle(),
  ]);

  return {
    engagementStartDate: engagement?.start_date as string | null | undefined,
    participantEmails: (participants || [])
      .map((participant) => String(participant.email || ""))
      .filter(Boolean),
    emailScope: emailScope || null,
  };
}

function toPolicyItem(item: SourceItem): SourcePolicyItem {
  return {
    sourceType: item.sourceType,
    sourceId: item.sourceId,
    sourceData: item.sourceData,
    content: item.content,
  };
}

// Per-provider cursor advancement. Each entry picks the "latest" item
// (by date / id / timestamp) and writes provider-specific cursor fields.
// Adding a new provider = adding a row here, not editing a switch.
type CursorAdvancer = (items: SourceItem[], cursor: SyncCursor) => void;

const advanceByDateField =
  (dateField: string, idCursorKey: keyof SyncCursor, dateCursorKey?: keyof SyncCursor): CursorAdvancer =>
  (items, cursor) => {
    const latest = items.reduce((acc, item) => {
      const itemDate = (item.sourceData[dateField] as string) || "";
      const accDate = (acc.sourceData[dateField] as string) || "";
      return itemDate > accDate ? item : acc;
    }, items[0]);
    (cursor[idCursorKey] as string) = latest.sourceId;
    if (dateCursorKey) {
      (cursor[dateCursorKey] as string) = latest.sourceData[dateField] as string;
    }
  };

const PROVIDER_CURSOR_ADVANCERS: Record<string, CursorAdvancer> = {
  gmail: advanceByDateField("date", "lastEmailId", "lastEmailDate"),
  outlook: advanceByDateField("date", "lastEmailId", "lastEmailDate"),
  slack: (items, cursor) => {
    const latest = items.reduce((acc, item) => {
      const itemTs = (item.sourceData.timestamp as string) || "0";
      const accTs = (acc.sourceData.timestamp as string) || "0";
      return parseFloat(itemTs) > parseFloat(accTs) ? item : acc;
    }, items[0]);
    cursor.lastSlackTs = latest.sourceData.timestamp as string;
  },
  discord: (items, cursor) => {
    // Discord IDs are snowflakes (time-sortable)
    const latest = items.reduce(
      (acc, item) => (BigInt(item.sourceId) > BigInt(acc.sourceId) ? item : acc),
      items[0],
    );
    cursor.lastDiscordId = latest.sourceId;
  },
  meeting: advanceByDateField("startTime", "lastZoomRecordingId", "lastZoomDate"),
  meetings: advanceByDateField("startTime", "lastZoomRecordingId", "lastZoomDate"),
  zoom: advanceByDateField("startTime", "lastZoomRecordingId", "lastZoomDate"),
  notion: (items, cursor) => {
    const latest = items.reduce((acc, item) => {
      const itemDate = (item.sourceData.lastEditedTime as string) || "";
      const accDate = (acc.sourceData.lastEditedTime as string) || "";
      return itemDate > accDate ? item : acc;
    }, items[0]);
    cursor.lastNotionEditedTime = latest.sourceData.lastEditedTime as string;
  },
};

/**
 * Build sync cursor from fetched items to track position for next sync
 */
function buildSyncCursor(items: SourceItem[], integrationType: string): SyncCursor {
  if (items.length === 0) return {};

  const cursor: SyncCursor = {};
  const advance = PROVIDER_CURSOR_ADVANCERS[integrationType];
  advance?.(items, cursor);
  return cursor;
}

function buildEmailSyncPlan(
  existingCursor: SyncCursor,
  emailScope: EngagementEmailScope | null,
): EmailSyncPlan {
  const scopeSince = emailScope?.sinceDate?.split("T")[0] || null;
  const cursorAfter = existingCursor.lastEmailDate?.split("T")[0] || existingCursor.emailFetchAfter || null;

  if (cursorAfter) {
    return {
      mode: "incremental",
      after: pickLaterDate(scopeSince, cursorAfter),
      maxResults: 25,
    };
  }

  return {
    mode: "bootstrap",
    after: scopeSince,
    maxResults: 25,
  };
}

function mergeSyncCursor(
  existingCursor: SyncCursor,
  newCursor: SyncCursor,
  context: {
    integrationType: string;
    mode: "bootstrap" | "incremental";
    fetchAfter: string | null;
    completedAt: string;
    itemsFound: number;
  },
): SyncCursor {
  const mergedCursor: SyncCursor = { ...existingCursor, ...newCursor };

  if (context.integrationType === "gmail" || context.integrationType === "outlook") {
    mergedCursor.emailMode = context.mode;
    mergedCursor.emailFetchAfter = context.fetchAfter || existingCursor.emailFetchAfter;
    if (context.mode === "bootstrap") {
      mergedCursor.emailBootstrapCompletedAt = context.completedAt;
    }
  }

  return mergedCursor;
}

function pickLaterDate(a: string | null, b: string | null) {
  if (!a) return b;
  if (!b) return a;

  const aDate = new Date(a);
  const bDate = new Date(b);

  if (Number.isNaN(aDate.getTime())) return b;
  if (Number.isNaN(bDate.getTime())) return a;

  return aDate > bDate ? a : b;
}

// ── Content Conversion ───────────────────────────────────────────────────────

interface EmailData {
  id: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  body?: string;
}

interface SlackMessageData {
  id: string;
  text: string;
  user: string;
  timestamp: string;
  channel: string;
}

interface DiscordMessageData {
  id: string;
  content: string;
  author: string;
  timestamp: string;
}

interface ZoomRecordingData {
  id: string;
  topic: string;
  startTime: string;
  duration: number;
  downloadUrl?: string;
  transcriptUrl?: string;
}

interface NotionItemData {
  id: string;
  title: string;
  url?: string;
  notionObject: "page" | "database";
  lastEditedTime?: string;
  content: string;
}

function cleanEmailText(value?: string) {
  if (!value) return "";

  const withoutHtmlTail = value
    .replace(/\n<div[\s\S]*$/i, "")
    .replace(/\n<!DOCTYPE html[\s\S]*$/i, "");

  return withoutHtmlTail
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function getEmailSubject(item: SourceItem) {
  if (item.sourceType !== "email") return undefined;
  return String((item.sourceData.subject as string | undefined) || "").trim() || undefined;
}

function emailToSourceItem(email: EmailData): SourceItem {
  const cleanedBody = cleanEmailText(email.body || email.snippet);
  return {
    sourceType: "email",
    sourceId: email.id,
    sourceData: {
      subject: email.subject,
      from: email.from,
      to: email.to,
      date: email.date,
      preview: email.snippet,
      body: cleanedBody,
    },
    content: `Subject: ${email.subject}\nFrom: ${email.from}\nDate: ${email.date}\n\n${cleanedBody}`,
  };
}

function chatToSourceItem(
  msg: SlackMessageData | DiscordMessageData,
  platform: "slack" | "discord"
): SourceItem {
  if (platform === "slack") {
    const slackMsg = msg as SlackMessageData;
    return {
      sourceType: "slack",
      sourceId: slackMsg.id,
      sourceData: {
        channelId: slackMsg.channel,
        author: slackMsg.user,
        timestamp: slackMsg.timestamp,
      },
      content: `[${slackMsg.channel}] ${slackMsg.user}: ${slackMsg.text}`,
    };
  } else {
    const discordMsg = msg as DiscordMessageData;
    return {
      sourceType: "discord",
      sourceId: discordMsg.id,
      sourceData: {
        author: discordMsg.author,
        timestamp: discordMsg.timestamp,
      },
      content: `${discordMsg.author}: ${discordMsg.content}`,
    };
  }
}

function meetingToSourceItem(recording: ZoomRecordingData): SourceItem {
  return {
    sourceType: "meeting",
    sourceId: recording.id,
    sourceData: {
      meetingTitle: recording.topic,
      startTime: recording.startTime,
      duration: recording.duration,
      hasDownload: !!recording.downloadUrl,
      hasTranscript: !!recording.transcriptUrl,
    },
    content: `Meeting: ${recording.topic}\nDate: ${recording.startTime}\nDuration: ${recording.duration} minutes`,
  };
}

function notionToSourceItem(item: NotionItemData): SourceItem {
  return {
    sourceType: "document",
    sourceId: item.id,
    sourceData: {
      title: item.title,
      url: item.url,
      notionObject: item.notionObject,
      lastEditedTime: item.lastEditedTime,
    },
    content: `${item.notionObject === "database" ? "Database" : "Page"}: ${item.title}${item.url ? `\nURL: ${item.url}` : ""}\n\n${item.content}`.trim(),
  };
}

// ── AI Summarization ─────────────────────────────────────────────────────────

async function generateSummaryAndSuggestions(item: SourceItem): Promise<{
  summary: string | null;
  suggestedRoom: string | null;
  suggestedBlock: SuggestedBlock | null;
}> {
  const emailTitle = getEmailSubject(item);
  if (item.sourceType === "email") {
    const exactBody = String((item.sourceData.body as string | undefined) || item.content).trim();
    return {
      summary: [
        emailTitle ? `Subject: ${emailTitle}` : null,
        item.sourceData.from ? `From: ${String(item.sourceData.from)}` : null,
        item.sourceData.date ? `Date: ${String(item.sourceData.date)}` : null,
      ].filter(Boolean).join("\n"),
      suggestedRoom: getSuggestedRoom(item.sourceType),
      suggestedBlock: {
        type: "note",
        title: emailTitle,
        content: exactBody,
        metadata: {
          sourceType: item.sourceType,
          sourceId: item.sourceId,
          exactEmail: true,
        },
      },
    };
  }

  if (!process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY) {
    // No AI available, use basic extraction
    return {
      summary: item.content.slice(0, 500),
      suggestedRoom: getSuggestedRoom(item.sourceType),
      suggestedBlock: {
        type: "text",
        title: undefined,
        content: item.content.slice(0, 2000),
      },
    };
  }

  try {
    const response = await generateJsonCompletion<{
      summary?: string;
      decisions?: string[];
      actionItems?: string[];
      suggestedRoom?: string;
      relevanceScore?: number;
    }>({
      tenantId: null,
      purpose: "integration_sync_summary",
      preferredProviders: ["anthropic", "openai"],
      modelByProvider: {
        anthropic: "claude-sonnet-4-20250514",
        openai: "gpt-4o-mini",
      },
      maxTokens: 1024,
      systemPrompt: `Analyze the supplied source content and return JSON with:
{
  "summary": string,
  "decisions": string[],
  "actionItems": string[],
  "suggestedRoom": "scope|meetings|research|outcomes|deliverables",
  "relevanceScore": number
}

Keep it concise and suitable for a consulting engagement. Return JSON only.`,
      messages: [
        {
          role: "user",
          content: `Source type: ${item.sourceType}`,
        },
        {
          role: "user",
          content: item.content.slice(0, 8000),
          trust: "untrusted",
        },
      ],
      metadata: {
        route: "src/lib/integrations/sync.ts",
        sourceType: item.sourceType,
        sourceId: item.sourceId,
      },
    });

    return parseSummaryResponse(JSON.stringify(response.value), item);
  } catch (error) {
    getLogger({ component: "integrations.sync" }).warn(
      { err: serializeError(error), sourceType: item.sourceType, sourceId: item.sourceId },
      "AI summarization failed; falling back",
    );
    return {
      summary: item.content.slice(0, 500),
      suggestedRoom: getSuggestedRoom(item.sourceType),
      suggestedBlock: {
        type: "text",
        title: undefined,
        content: item.content.slice(0, 2000),
      },
    };
  }
}

function parseSummaryResponse(
  response: string,
  item: SourceItem
): {
  summary: string | null;
  suggestedRoom: string | null;
  suggestedBlock: SuggestedBlock | null;
} {
  const emailTitle = item.sourceType === "email" ? getEmailSubject(item) : null;
  try {
    // Extract JSON from response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON found in response");
    }

    const parsed = JSON.parse(jsonMatch[0]);

    const summary = parsed.summary || item.content.slice(0, 500);
    const suggestedRoom = parsed.suggestedRoom || getSuggestedRoom(item.sourceType);

    // Build block content
    let blockContent = `## ${item.sourceType === "email" ? "Email Summary" : item.sourceType === "meeting" ? "Meeting Notes" : item.sourceType === "document" ? "Document Summary" : "Message Summary"}\n\n${summary}`;

    if (parsed.decisions?.length) {
      blockContent += "\n\n**Decisions:**\n" + parsed.decisions.map((d: string) => `- ${d}`).join("\n");
    }

    if (parsed.actionItems?.length) {
      blockContent += "\n\n**Action Items:**\n" + parsed.actionItems.map((a: string) => `- ${a}`).join("\n");
    }

    return {
      summary,
      suggestedRoom,
      suggestedBlock: {
        type: parsed.decisions?.length ? "decision" : "text",
        title: emailTitle ?? undefined,
        content: blockContent,
        metadata: {
          sourceType: item.sourceType,
          sourceId: item.sourceId,
          relevanceScore: parsed.relevanceScore,
          ingestedAt: new Date().toISOString(),
        },
      },
    };
  } catch {
    return {
      summary: item.content.slice(0, 500),
      suggestedRoom: getSuggestedRoom(item.sourceType),
      suggestedBlock: {
        type: "text",
        title: emailTitle ?? undefined,
        content: item.content.slice(0, 2000),
      },
    };
  }
}

function getSuggestedRoom(sourceType: "email" | "meeting" | "slack" | "discord" | "document"): string {
  switch (sourceType) {
    case "email":
      return "meetings";
    case "meeting":
      return "meetings";
    case "document":
      return "deliverables";
    case "slack":
    case "discord":
      return "research";
    default:
      return "documents";
  }
}

// ── Batch Sync ───────────────────────────────────────────────────────────────

/**
 * Sync all active integrations (for cron job)
 */
export async function syncAllIntegrations(
  supabase: SupabaseClient,
  options?: {
    maxAge?: number; // Only sync integrations not synced in this many minutes
    limit?: number; // Max integrations to sync
  }
): Promise<{
  synced: number;
  errors: number;
  results: Array<{ integrationId: string; result: SyncResult }>;
}> {
  const maxAge = options?.maxAge || 15; // Default 15 minutes
  const limit = options?.limit || 50;

  // Find integrations to sync
  const cutoff = new Date(Date.now() - maxAge * 60 * 1000).toISOString();

  const { data: integrations, error } = await supabase
    .from("engagement_integrations")
    .select("id")
    .eq("is_enabled", true)
    .or(`last_sync_at.is.null,last_sync_at.lt.${cutoff}`)
    .limit(limit);

  if (error || !integrations) {
    return { synced: 0, errors: 1, results: [] };
  }

  const results: Array<{ integrationId: string; result: SyncResult }> = [];
  let synced = 0;
  let errorCount = 0;

  // Sync each integration
  for (const integration of integrations) {
    const result = await syncIntegration(supabase, integration.id);
    results.push({ integrationId: integration.id, result });

    if (result.success) {
      synced++;
    } else {
      errorCount++;
    }
  }

  return { synced, errors: errorCount, results };
}
