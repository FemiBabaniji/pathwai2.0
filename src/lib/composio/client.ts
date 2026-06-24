// ════════════════════════════════════════════════════════════════════════════
// Composio Client Wrapper
// Manages OAuth connections and tool execution via Composio's unified API
// ════════════════════════════════════════════════════════════════════════════

import { Composio } from "@composio/client";
import { getLogger, serializeError } from "@/lib/observability/logger";

const COMPOSIO_WHATSAPP_PROVIDER = "whatsapp";

function normalizePhoneNumber(value: string | null | undefined) {
  if (!value) return null;
  const digits = value.replace(/[^\d+]/g, "");
  return digits.length > 0 ? digits : null;
}

// Singleton instance
let composioInstance: Composio | null = null;

/**
 * Get the Composio client instance
 * Requires COMPOSIO_API_KEY environment variable
 */
export function getComposioClient(): Composio {
  if (!composioInstance) {
    const apiKey = process.env.COMPOSIO_API_KEY;
    if (!apiKey) {
      throw new Error("COMPOSIO_API_KEY environment variable is not set");
    }
    composioInstance = new Composio({ apiKey });
  }
  return composioInstance;
}

// Map our integration types to Composio toolkit slugs
export const INTEGRATION_TO_TOOLKIT: Record<string, string> = {
  gmail: "gmail",
  outlook: "outlook",
  slack: "slack",
  discord: "discord",
  zoom: "zoom",
  meeting: "zoom",
  whatsapp: "whatsapp",
  meetings: "zoom", // Alias for meetings
};

// Map Composio toolkit slugs back to our integration types
export const TOOLKIT_TO_INTEGRATION: Record<string, string> = {
  gmail: "gmail",
  outlook: "outlook",
  slack: "slack",
  discord: "discord",
  zoom: "meetings",
  whatsapp: "whatsapp",
};

// Tools we use for each integration type
export const INTEGRATION_TOOLS: Record<string, string[]> = {
  gmail: ["GMAIL_FETCH_EMAILS", "GMAIL_SEND_EMAIL"],
  outlook: ["OUTLOOK_FETCH_EMAILS", "OUTLOOK_SEND_EMAIL"],
  slack: ["SLACK_LIST_MESSAGES", "SLACK_SEND_MESSAGE"],
  discord: ["DISCORD_GET_MESSAGES", "DISCORD_SEND_MESSAGE"],
  zoom: ["ZOOM_LIST_RECORDINGS", "ZOOM_GET_MEETING_RECORDINGS"],
  whatsapp: [
    "WHATSAPP_GET_PHONE_NUMBERS",
    "WHATSAPP_GET_BUSINESS_PROFILE",
    "WHATSAPP_SEND_MESSAGE",
  ],
};

export interface ComposioConnectionResult {
  success: boolean;
  connectedAccountId?: string;
  redirectUrl?: string;
  error?: string;
}

export interface ConnectedAccountIdentity {
  connectedAccountId: string;
  providerAccountId?: string;
  email?: string;
  name?: string;
  historyId?: string;
}

export interface WhatsappWorkspaceChannelProfile {
  provider: string;
  primaryNumber: string | null;
  businessName: string | null;
  accountLabel: string | null;
  connectedAccountId: string;
  businessAccountId: string | null;
  phoneNumberId: string | null;
  qualityRating: string | null;
  verificationStatus: string | null;
  phoneNumberStatus: string | null;
}

/**
 * Initiate an OAuth connection for a user
 */
export async function initiateConnection(params: {
  userId: string;
  toolkit: string;
  callbackUrl: string;
  engagementId: string;
  integrationId: string;
}): Promise<ComposioConnectionResult> {
  const client = getComposioClient();

  try {
    // First, get the auth config for the toolkit
    const authConfigs = await client.authConfigs.list({
      toolkit_slug: params.toolkit,
    });

    if (!authConfigs.items?.length) {
      return {
        success: false,
        error: `No auth config found for toolkit: ${params.toolkit}`,
      };
    }

    const authConfigId = authConfigs.items[0].id;

    // Create a link session for the user
    const linkResponse = await client.link.create({
      auth_config_id: authConfigId,
      user_id: params.userId,
      callback_url: params.callbackUrl,
    });

    return {
      success: true,
      connectedAccountId: linkResponse.connected_account_id,
      redirectUrl: linkResponse.redirect_url,
    };
  } catch (error) {
    getLogger({ component: "composio.client" }).error(
      { err: serializeError(error), userId: params.userId, toolkit: params.toolkit },
      "Composio connection error",
    );
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to initiate connection",
    };
  }
}

/**
 * Get the status of a connected account
 */
export async function getConnectionStatus(connectedAccountId: string): Promise<{
  isConnected: boolean;
  status: string;
  userInfo?: { email?: string; name?: string };
}> {
  const client = getComposioClient();

  try {
    const account = await client.connectedAccounts.retrieve(connectedAccountId);
    const isConnected = account.status === "ACTIVE";
    const identity = extractConnectedAccountIdentity(account as unknown as Record<string, unknown>, connectedAccountId);

    return {
      isConnected,
      status: account.status,
      userInfo: identity.email || identity.name ? { email: identity.email, name: identity.name } : undefined,
    };
  } catch {
    return {
      isConnected: false,
      status: "UNKNOWN",
    };
  }
}

export async function resolveConnectedAccountIdentity(params: {
  connectedAccountId: string;
  toolkit?: string;
  entityId?: string;
}): Promise<{ success: boolean; identity?: ConnectedAccountIdentity; error?: string }> {
  const client = getComposioClient();

  try {
    const account = await client.connectedAccounts.retrieve(params.connectedAccountId);
    const fallbackIdentity = extractConnectedAccountIdentity(
      account as unknown as Record<string, unknown>,
      params.connectedAccountId,
    );
    const providerIdentity = await resolveProviderProfileIdentity({
      connectedAccountId: params.connectedAccountId,
      toolkit: params.toolkit,
      entityId: params.entityId,
    });
    const identity = providerIdentity || fallbackIdentity;

    return {
      success: true,
      identity,
    };
  } catch (error) {
    getLogger({ component: "composio.client" }).error(
      { err: serializeError(error), connectedAccountId: params.connectedAccountId },
      "Failed to resolve connected account identity",
    );
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to resolve provider identity",
    };
  }
}

/**
 * List connected accounts for a user
 */
export async function listUserConnections(userId: string): Promise<
  Array<{
    id: string;
    toolkit: string;
    status: string;
    userInfo?: { email?: string };
  }>
> {
  const client = getComposioClient();

  try {
    const connections = await client.connectedAccounts.list({
      user_ids: [userId],
    });

    return (connections.items || []).map((conn) => {
      // Try to extract email from data
      const data = (conn as { data?: Record<string, unknown> }).data;
      const email = data?.email as string | undefined;

      return {
        id: conn.id,
        toolkit: conn.toolkit?.slug || "unknown",
        status: conn.status,
        userInfo: email ? { email } : undefined,
      };
    });
  } catch (error) {
    getLogger({ component: "composio.client" }).error(
      { err: serializeError(error), userId },
      "Failed to list user connections",
    );
    return [];
  }
}

function extractConnectedAccountIdentity(
  account: Record<string, unknown>,
  connectedAccountId: string,
): ConnectedAccountIdentity {
  const state = asRecord(account.state);
  const data = asRecord(account.data);
  const toolkit = asRecord(account.toolkit);

  const emailCandidates = [
    state?.email,
    data?.email,
    data?.mail,
    data?.userPrincipalName,
    asRecord(data?.user)?.email,
    asRecord(state?.user)?.email,
  ];

  const providerIdCandidates = [
    state?.id,
    data?.id,
    data?.user_id,
    data?.account_id,
    account.id,
  ];

  const nameCandidates = [
    state?.name,
    data?.name,
    data?.displayName,
    asRecord(data?.user)?.name,
    asRecord(state?.user)?.name,
    toolkit?.name,
  ];

  const deepEmails = collectEmailCandidates([state, data]);

  return {
    connectedAccountId,
    providerAccountId: firstString(...providerIdCandidates),
    email: firstEmail(...emailCandidates, ...deepEmails),
    name: firstString(...nameCandidates),
    historyId: firstString(
      state?.historyId,
      data?.historyId,
      asRecord(data?.profile)?.historyId,
    ),
  };
}

function unwrapToolData(data: unknown): Record<string, unknown> | undefined {
  const root = asRecord(data);
  if (!root) return undefined;

  const responseData = asRecord(root.response_data);
  if (responseData) return responseData;

  const nestedData = asRecord(root.data);
  if (!nestedData) return root;

  const nestedResponseData = asRecord(nestedData.response_data);
  if (nestedResponseData) return nestedResponseData;

  return nestedData;
}

async function resolveProviderProfileIdentity(params: {
  connectedAccountId: string;
  toolkit?: string;
  entityId?: string;
}): Promise<ConnectedAccountIdentity | null> {
  if (!params.toolkit) return null;

  if (params.toolkit === "gmail") {
    const profile = await fetchGmailProfile(params.connectedAccountId, params.entityId);
    if (profile) return profile;
  }

  if (params.toolkit === "outlook") {
    const profile = await fetchOutlookProfile(params.connectedAccountId, params.entityId);
    if (profile) return profile;
  }

  if (params.toolkit === "whatsapp") {
    const profile = await fetchWhatsappProfileIdentity(params.connectedAccountId, params.entityId);
    if (profile) return profile;
  }

  return null;
}

async function fetchGmailProfile(
  connectedAccountId: string,
  entityId?: string,
): Promise<ConnectedAccountIdentity | null> {
  const result = await executeTool({
    toolSlug: "GMAIL_GET_PROFILE",
    connectedAccountId,
    entityId,
    arguments: {},
  });

  if (!result.success) {
    return null;
  }

  const profile = asRecord(result.data);
  const normalizedProfile = unwrapToolData(profile);
  if (!normalizedProfile) {
    return null;
  }

  const email = firstEmail(
    normalizedProfile.emailAddress,
    normalizedProfile.email,
    asRecord(normalizedProfile.data)?.emailAddress,
  );

  if (!email) {
    return null;
  }

  return {
    connectedAccountId,
    providerAccountId: connectedAccountId,
    email,
    name: firstString(normalizedProfile.displayName, normalizedProfile.name),
    historyId: firstString(normalizedProfile.historyId, asRecord(normalizedProfile.data)?.historyId),
  };
}

async function fetchOutlookProfile(
  connectedAccountId: string,
  entityId?: string,
): Promise<ConnectedAccountIdentity | null> {
  const result = await executeTool({
    toolSlug: "OUTLOOK_GET_PROFILE",
    connectedAccountId,
    entityId,
    arguments: {},
  });

  if (!result.success) {
    return null;
  }

  const profile = unwrapToolData(result.data);
  if (!profile) {
    return null;
  }

  const email = firstEmail(
    profile.mail,
    profile.userPrincipalName,
    profile.email,
    asRecord(profile.data)?.mail,
    asRecord(profile.data)?.userPrincipalName,
  );

  if (!email) {
    return null;
  }

  return {
    connectedAccountId,
    providerAccountId: firstString(profile.id, asRecord(profile.data)?.id) || connectedAccountId,
    email,
    name: firstString(profile.displayName, profile.name),
  };
}

async function fetchWhatsappProfileIdentity(
  connectedAccountId: string,
  entityId?: string,
): Promise<ConnectedAccountIdentity | null> {
  const profile = await fetchWhatsappWorkspaceChannelProfile({
    connectedAccountId,
    entityId,
  });

  if (!profile) {
    return null;
  }

  return {
    connectedAccountId,
    providerAccountId: profile.businessAccountId || profile.phoneNumberId || connectedAccountId,
    name: profile.businessName || profile.accountLabel || "WhatsApp Business",
  };
}

type NormalizedWhatsappPhoneRecord = {
  primaryNumber: string | null;
  phoneNumberId: string | null;
  businessAccountId: string | null;
  accountLabel: string | null;
  qualityRating: string | null;
  verificationStatus: string | null;
  phoneNumberStatus: string | null;
};

function asRecordArray(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object" && !Array.isArray(item))
    : [];
}

function collectWhatsappPhoneRecordCandidates(value: unknown): Record<string, unknown>[] {
  const root = asRecord(value);
  if (!root) return asRecordArray(value);

  for (const key of [
    "phone_numbers",
    "phoneNumbers",
    "data",
    "response_data",
    "items",
    "results",
  ]) {
    const nested = root[key];
    const records = asRecordArray(nested);
    if (records.length > 0) {
      return records;
    }
    const nestedRecord = asRecord(nested);
    if (!nestedRecord) continue;
    for (const deepKey of ["phone_numbers", "phoneNumbers", "data", "items", "results"]) {
      const deepRecords = asRecordArray(nestedRecord[deepKey]);
      if (deepRecords.length > 0) {
        return deepRecords;
      }
    }
  }

  return [];
}

function normalizeWhatsappPhoneRecord(record: Record<string, unknown>): NormalizedWhatsappPhoneRecord {
  const businessProfile = asRecord(record.business_profile);
  const metadata = asRecord(record.metadata);
  const verifiedName = firstString(
    record.verified_name,
    businessProfile?.verified_name,
    metadata?.verified_name,
  );
  const accountLabel = firstString(
    verifiedName,
    record.display_phone_number,
    record.label,
    record.name,
    businessProfile?.name,
  );

  return {
    primaryNumber: normalizePhoneNumber(
      record.display_phone_number
      ?? record.phone_number
      ?? record.phoneNumber
      ?? record.wa_id,
    ),
    phoneNumberId: firstString(record.phone_number_id, record.phoneNumberId, record.id) ?? null,
    businessAccountId: firstString(
      record.business_account_id,
      record.businessAccountId,
      asRecord(record.waba)?.id,
      asRecord(record.business_account)?.id,
      metadata?.business_account_id,
    ) ?? null,
    accountLabel: accountLabel ?? null,
    qualityRating: firstString(
      record.quality_rating,
      record.qualityRating,
      businessProfile?.quality_rating,
      metadata?.quality_rating,
    ) ?? null,
    verificationStatus: firstString(
      record.code_verification_status,
      record.verification_status,
      record.verificationStatus,
      metadata?.verification_status,
    ) ?? null,
    phoneNumberStatus: firstString(
      record.status,
      record.name_status,
      metadata?.status,
    ) ?? null,
  };
}

function normalizeWhatsappBusinessName(value: unknown) {
  const record = unwrapToolData(value) ?? asRecord(value);
  if (!record) return null;

  return firstString(
    record.business_name,
    record.businessName,
    record.name,
    record.display_name,
    record.verified_name,
    asRecord(record.profile)?.business_name,
    asRecord(record.profile)?.name,
    asRecord(record.business_profile)?.name,
  ) ?? null;
}

export async function fetchWhatsappWorkspaceChannelProfile(params: {
  connectedAccountId: string;
  entityId?: string;
}): Promise<WhatsappWorkspaceChannelProfile | null> {
  const phoneNumbersResult = await executeTool({
    toolSlug: "WHATSAPP_GET_PHONE_NUMBERS",
    connectedAccountId: params.connectedAccountId,
    entityId: params.entityId,
    arguments: {},
  });

  const phoneRecords = phoneNumbersResult.success
    ? collectWhatsappPhoneRecordCandidates(phoneNumbersResult.data).map(normalizeWhatsappPhoneRecord)
    : [];
  const primaryPhone = phoneRecords.find((record) => record.primaryNumber) ?? phoneRecords[0] ?? null;
  const businessProfileResult = await executeTool({
    toolSlug: "WHATSAPP_GET_BUSINESS_PROFILE",
    connectedAccountId: params.connectedAccountId,
    entityId: params.entityId,
    arguments: primaryPhone?.phoneNumberId ? { phone_number_id: primaryPhone.phoneNumberId } : {},
  });
  const businessName = normalizeWhatsappBusinessName(businessProfileResult.success ? businessProfileResult.data : null);

  if (!primaryPhone && !businessName) {
    return null;
  }

  return {
    provider: COMPOSIO_WHATSAPP_PROVIDER,
    primaryNumber: primaryPhone?.primaryNumber ?? null,
    businessName: businessName ?? primaryPhone?.accountLabel ?? null,
    accountLabel: primaryPhone?.accountLabel ?? businessName ?? "WhatsApp Business",
    connectedAccountId: params.connectedAccountId,
    businessAccountId: primaryPhone?.businessAccountId ?? null,
    phoneNumberId: primaryPhone?.phoneNumberId ?? null,
    qualityRating: primaryPhone?.qualityRating ?? null,
    verificationStatus: primaryPhone?.verificationStatus ?? null,
    phoneNumberStatus: primaryPhone?.phoneNumberStatus ?? null,
  };
}

function collectEmailCandidates(values: Array<Record<string, unknown> | undefined>): string[] {
  const results = new Set<string>();

  for (const value of values) {
    walkValue(value, results, 0);
  }

  return Array.from(results);
}

function walkValue(value: unknown, results: Set<string>, depth: number) {
  if (depth > 4 || value == null) return;

  if (typeof value === "string") {
    const normalized = normalizeEmail(value);
    if (normalized) results.add(normalized);
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((entry) => walkValue(entry, results, depth + 1));
    return;
  }

  if (typeof value === "object") {
    Object.values(value as Record<string, unknown>).forEach((entry) => walkValue(entry, results, depth + 1));
  }
}

function normalizeEmail(value: string) {
  const trimmed = value.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : null;
}

function firstEmail(...values: unknown[]) {
  for (const value of values) {
    if (typeof value !== "string") continue;
    const normalized = normalizeEmail(value);
    if (normalized) return normalized;
  }
  return undefined;
}

function firstString(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

/**
 * Disconnect an account
 */
export async function disconnectAccount(connectedAccountId: string): Promise<boolean> {
  const client = getComposioClient();

  try {
    await client.connectedAccounts.delete(connectedAccountId);
    return true;
  } catch (error) {
    getLogger({ component: "composio.client" }).error(
      { err: serializeError(error), connectedAccountId },
      "Failed to disconnect account",
    );
    return false;
  }
}

/**
 * Execute a Composio tool
 */
export async function executeTool(params: {
  toolSlug: string;
  connectedAccountId: string;
  entityId?: string;
  arguments?: Record<string, unknown>;
}): Promise<{ success: boolean; data?: unknown; error?: string }> {
  const client = getComposioClient();

  try {
    const result = await client.tools.execute(params.toolSlug, {
      connected_account_id: params.connectedAccountId,
      user_id: params.entityId,
      arguments: params.arguments,
    });

    return {
      success: result.successful === true,
      data: result.data,
      error: result.error || undefined,
    };
  } catch (error) {
    getLogger({ component: "composio.client" }).error(
      { err: serializeError(error), toolSlug: params.toolSlug, connectedAccountId: params.connectedAccountId },
      "Tool execution failed",
    );
    return {
      success: false,
      error: error instanceof Error ? error.message : "Tool execution failed",
    };
  }
}

/**
 * Fetch emails using Composio Gmail or Outlook tools
 */
export async function fetchEmails(params: {
  connectedAccountId: string;
  entityId?: string;
  toolkit: "gmail" | "outlook";
  query?: string;
  maxResults?: number;
  after?: string;
}): Promise<{
  success: boolean;
  emails?: Array<{
    id: string;
    subject: string;
    from: string;
    to: string;
    date: string;
    snippet: string;
    body?: string;
  }>;
  error?: string;
}> {
  const toolSlug = params.toolkit === "gmail"
    ? "GMAIL_FETCH_EMAILS"
    : "OUTLOOK_FETCH_EMAILS";

  const toolArgs: Record<string, unknown> = {
    max_results: params.maxResults || 20,
  };

  if (params.query) {
    toolArgs.query = params.query;
  }

  if (params.after) {
    toolArgs.query = (toolArgs.query ? `${toolArgs.query} ` : "") + `after:${params.after}`;
  }

  const result = await executeTool({
    toolSlug,
    connectedAccountId: params.connectedAccountId,
    entityId: params.entityId,
    arguments: toolArgs,
  });

  if (!result.success && isPayloadTooLargeError(result.error) && (params.maxResults || 20) > 10) {
    return fetchEmails({
      ...params,
      maxResults: Math.max(10, Math.floor((params.maxResults || 20) / 2)),
    });
  }

  if (!result.success) {
    return { success: false, error: result.error };
  }

  // Normalize the response format
  const data = result.data as Record<string, unknown> | undefined;
  const responseData = Array.isArray(data?.response_data)
    ? data.response_data
    : Array.isArray(data?.messages)
      ? data.messages
      : Array.isArray(data?.data)
        ? data.data
        : Array.isArray((data?.data as Record<string, unknown> | undefined)?.messages)
          ? ((data?.data as Record<string, unknown>).messages as unknown[])
          : Array.isArray(result.data)
            ? result.data
            : [];
  const rawEmails = responseData as Array<Record<string, unknown>>;
  const emails = rawEmails.map((email: Record<string, unknown>) => ({
    id: String(email.id || email.messageId || ""),
    subject: String(email.subject || ""),
    from: String(email.from || email.sender || ""),
    to: String(email.to || email.recipients || ""),
    date: String(email.date || email.receivedDateTime || email.messageTimestamp || ""),
    snippet: String(
      email.snippet
      || (asRecord(email.preview)?.body as string | undefined)
      || (asRecord(email.preview)?.subject as string | undefined)
      || "",
    ),
    body: email.body
      ? String(email.body)
      : email.messageText
        ? String(email.messageText)
        : undefined,
  }));

  return { success: true, emails };
}

function isPayloadTooLargeError(error?: string) {
  return Boolean(
    error
    && (
      error.includes("413")
      || error.includes("PayloadTooLarge")
      || error.includes("payload too large")
    ),
  );
}

/**
 * Fetch Slack messages using Composio
 */
export async function fetchSlackMessages(params: {
  connectedAccountId: string;
  channel?: string;
  limit?: number;
  oldest?: string;
}): Promise<{
  success: boolean;
  messages?: Array<{
    id: string;
    text: string;
    user: string;
    timestamp: string;
    channel: string;
  }>;
  error?: string;
}> {
  const result = await executeTool({
    toolSlug: "SLACK_LIST_MESSAGES",
    connectedAccountId: params.connectedAccountId,
    arguments: {
      channel: params.channel,
      limit: params.limit || 50,
      oldest: params.oldest,
    },
  });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  const rawMessages = Array.isArray(result.data)
    ? result.data
    : (result.data as Record<string, unknown>)?.messages || [];

  const messages = (rawMessages as Array<Record<string, unknown>>).map((msg) => ({
    id: String(msg.ts || msg.id || ""),
    text: String(msg.text || ""),
    user: String(msg.user || ""),
    timestamp: String(msg.ts || ""),
    channel: String(msg.channel || params.channel || ""),
  }));

  return { success: true, messages };
}

/**
 * Fetch Discord messages using Composio
 */
export async function fetchDiscordMessages(params: {
  connectedAccountId: string;
  channelId: string;
  limit?: number;
  after?: string;
}): Promise<{
  success: boolean;
  messages?: Array<{
    id: string;
    content: string;
    author: string;
    timestamp: string;
  }>;
  error?: string;
}> {
  const result = await executeTool({
    toolSlug: "DISCORD_GET_MESSAGES",
    connectedAccountId: params.connectedAccountId,
    arguments: {
      channel_id: params.channelId,
      limit: params.limit || 50,
      after: params.after,
    },
  });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  const rawMessages = Array.isArray(result.data) ? result.data : [];
  const messages = (rawMessages as Array<Record<string, unknown>>).map((msg) => ({
    id: String(msg.id || ""),
    content: String(msg.content || ""),
    author: String((msg.author as Record<string, unknown>)?.username || msg.author || ""),
    timestamp: String(msg.timestamp || ""),
  }));

  return { success: true, messages };
}

/**
 * Fetch Zoom recordings using Composio
 */
export async function fetchZoomRecordings(params: {
  connectedAccountId: string;
  from?: string;
  to?: string;
}): Promise<{
  success: boolean;
  recordings?: Array<{
    id: string;
    topic: string;
    startTime: string;
    duration: number;
    downloadUrl?: string;
    transcriptUrl?: string;
  }>;
  error?: string;
}> {
  const result = await executeTool({
    toolSlug: "ZOOM_LIST_RECORDINGS",
    connectedAccountId: params.connectedAccountId,
    arguments: {
      from: params.from,
      to: params.to,
    },
  });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  const data = result.data as Record<string, unknown>;
  const rawMeetings = Array.isArray(data?.meetings) ? data.meetings : [];

  const recordings = (rawMeetings as Array<Record<string, unknown>>).map((meeting) => {
    const files = Array.isArray(meeting.recording_files) ? meeting.recording_files : [];
    const transcript = (files as Array<Record<string, unknown>>).find(
      (f) => f.file_type === "TRANSCRIPT"
    );
    const video = (files as Array<Record<string, unknown>>).find(
      (f) => f.file_type === "MP4"
    );

    return {
      id: String(meeting.uuid || meeting.id || ""),
      topic: String(meeting.topic || ""),
      startTime: String(meeting.start_time || ""),
      duration: Number(meeting.duration || 0),
      downloadUrl: video ? String(video.download_url || "") : undefined,
      transcriptUrl: transcript ? String(transcript.download_url || "") : undefined,
    };
  });

  return { success: true, recordings };
}

// ════════════════════════════════════════════════════════════════════════════
// Trigger Management (for real-time webhooks)
// ════════════════════════════════════════════════════════════════════════════

// Map integration types to their trigger names
export const INTEGRATION_TRIGGERS: Record<string, string[]> = {
  gmail: ["GMAIL_NEW_EMAIL"],
  outlook: ["OUTLOOK_NEW_EMAIL"],
  slack: ["SLACK_NEW_MESSAGE"],
  discord: ["DISCORD_NEW_MESSAGE"],
  zoom: ["ZOOM_RECORDING_COMPLETED"],
  meeting: ["ZOOM_RECORDING_COMPLETED"],
  whatsapp: [],
};

export interface TriggerSubscription {
  triggerId: string;
  triggerName: string;
  status: string;
}

type ResolvedTriggerDefinition = {
  name: string;
  version: string | null;
};

function buildToolkitVersionSelection(toolkit: string) {
  const envKey = `COMPOSIO_${toolkit.replace(/[^a-z0-9]/gi, "_").toUpperCase()}_TOOLKIT_VERSION`;
  const explicitVersion = firstString(process.env[envKey], process.env.COMPOSIO_DEFAULT_TOOLKIT_VERSION);

  if (!explicitVersion) {
    return undefined;
  }

  return { [toolkit]: explicitVersion };
}

function scoreWhatsappTrigger(item: {
  slug: string;
  name?: string | undefined;
  description?: string | undefined;
  payload?: Record<string, unknown> | undefined;
}) {
  const haystack = [
    item.slug,
    item.name,
    item.description,
    Object.keys(item.payload || {}).join(" "),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  let score = 0;
  if (haystack.includes("whatsapp")) score += 3;
  if (haystack.includes("message")) score += 4;
  if (haystack.includes("incoming")) score += 3;
  if (haystack.includes("receive")) score += 3;
  if (haystack.includes("contact")) score += 1;
  if (haystack.includes("messages")) score += 1;
  return score;
}

async function resolveIntegrationTriggerDefinitions(integrationType: string): Promise<ResolvedTriggerDefinition[]> {
  if (integrationType === "whatsapp") {
    const explicitTrigger = firstString(process.env.COMPOSIO_WHATSAPP_TRIGGER_SLUG);
    if (explicitTrigger) {
      const toolkit = INTEGRATION_TO_TOOLKIT[integrationType] || integrationType;
      const toolkitVersions = buildToolkitVersionSelection(toolkit);
      const client = getComposioClient();
      const trigger = await client.triggersTypes.retrieve(
        explicitTrigger,
        toolkitVersions ? { toolkit_versions: toolkitVersions } : {},
      );
      return trigger.type === "webhook"
        ? [{ name: trigger.slug, version: trigger.version }]
        : [];
    }
  }

  const staticTriggers = INTEGRATION_TRIGGERS[integrationType] || [];
  if (staticTriggers.length > 0) {
    return staticTriggers.map((name) => ({ name, version: null }));
  }

  const toolkit = INTEGRATION_TO_TOOLKIT[integrationType] || integrationType;
  if (!toolkit) {
    return [];
  }

  try {
    const client = getComposioClient();
    const toolkitVersions = buildToolkitVersionSelection(toolkit);
    const response = await client.triggersTypes.list({
      toolkit_slugs: [toolkit],
      limit: 100,
      ...(toolkitVersions ? { toolkit_versions: toolkitVersions } : {}),
    });

    const items = Array.isArray(response.items) ? response.items : [];
    const webhookItems = items.reduce<Array<{
      slug: string;
      version: string | null;
      name?: string;
      description?: string;
      payload?: Record<string, unknown>;
    }>>((accumulator, item) => {
      const record = asRecord(item);
      if (record?.type !== "webhook") {
        return accumulator;
      }

      const slug = firstString(record.slug);
      if (!slug) {
        return accumulator;
      }

      const payload = record.payload && typeof record.payload === "object" && !Array.isArray(record.payload)
        ? record.payload as Record<string, unknown>
        : undefined;

      accumulator.push({
        slug,
        version: firstString(record.version) ?? null,
        name: firstString(record.name),
        description: firstString(record.description),
        payload,
      });
      return accumulator;
    }, []);

    if (integrationType === "whatsapp") {
      const ranked = webhookItems
        .map((item) => ({ ...item, score: scoreWhatsappTrigger(item) }))
        .sort((left, right) => right.score - left.score);
      const best = ranked[0];
      return best ? [{ name: best.slug, version: best.version }] : [];
    }

    return Array.from(
      new Map(
        webhookItems.map((item) => [item.slug, { name: item.slug, version: item.version }]),
      ).values(),
    );
  } catch (error) {
    getLogger({ component: "composio.client" }).error(
      { err: serializeError(error), integrationType },
      "Failed to discover triggers for integration",
    );
    return staticTriggers.map((name) => ({ name, version: null }));
  }
}

/**
 * Subscribe to a trigger for real-time events
 * This sets up a webhook subscription with Composio
 */
export async function subscribeTrigger(params: {
  connectedAccountId: string;
  triggerName: string;
  webhookUrl: string;
  config?: Record<string, unknown>;
}): Promise<{
  success: boolean;
  triggerId?: string;
  error?: string;
}> {
  const client = getComposioClient();

  try {
    // Create trigger subscription
    // Use type assertion for Composio API compatibility
    const triggerParams = {
      connected_account_id: params.connectedAccountId,
      trigger_config: {
        webhook_url: params.webhookUrl,
        ...params.config,
      },
    };

    const result = await client.triggerInstances.upsert(
      params.triggerName,
      triggerParams as Parameters<typeof client.triggerInstances.upsert>[1]
    );

    // Extract trigger ID from result
    const resultObj = result as unknown as Record<string, unknown>;
    const triggerId = resultObj.trigger_id || resultObj.id || resultObj.triggerId;

    return {
      success: true,
      triggerId: triggerId ? String(triggerId) : undefined,
    };
  } catch (error) {
    getLogger({ component: "composio.client" }).error(
      { err: serializeError(error), triggerName: params.triggerName, connectedAccountId: params.connectedAccountId },
      "Failed to subscribe trigger",
    );
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to subscribe trigger",
    };
  }
}

/**
 * Unsubscribe from a trigger
 */
export async function unsubscribeTrigger(triggerId: string): Promise<boolean> {
  const client = getComposioClient();

  try {
    // Use type assertion for API compatibility
    const deleteMethod = client.triggerInstances as unknown as {
      delete?: (id: string) => Promise<void>;
      manage?: { delete: (id: string) => Promise<void> };
    };

    if (deleteMethod.delete) {
      await deleteMethod.delete(triggerId);
    } else if (deleteMethod.manage?.delete) {
      await deleteMethod.manage.delete(triggerId);
    }
    return true;
  } catch (error) {
    getLogger({ component: "composio.client" }).error(
      { err: serializeError(error), triggerId },
      "Failed to unsubscribe trigger",
    );
    return false;
  }
}

/**
 * List active triggers for a connected account
 */
export async function listTriggers(connectedAccountId: string): Promise<TriggerSubscription[]> {
  const client = getComposioClient();

  try {
    // Use correct parameter name for API
    const triggers = await client.triggerInstances.listActive({
      connected_account_ids: [connectedAccountId],
    });

    const items = (triggers as unknown as { items?: unknown[] }).items || [];
    return items.map((t) => {
      const trigger = t as Record<string, unknown>;
      return {
        triggerId: String(trigger.id || ""),
        triggerName: String(trigger.trigger_name || trigger.name || "unknown"),
        status: trigger.state ? "active" : "unknown",
      };
    });
  } catch (error) {
    getLogger({ component: "composio.client" }).error(
      { err: serializeError(error), connectedAccountId },
      "Failed to list triggers",
    );
    return [];
  }
}

/**
 * Set up all relevant triggers for an integration
 * Called after OAuth completes
 */
export async function setupIntegrationTriggers(params: {
  connectedAccountId: string;
  integrationType: string;
  webhookUrl: string;
  config?: {
    slackChannelIds?: string[];
    discordChannelIds?: string[];
  };
}): Promise<{
  success: boolean;
  triggers: Array<{ name: string; version: string | null; triggerId?: string; error?: string }>;
}> {
  const triggerDefinitions = await resolveIntegrationTriggerDefinitions(params.integrationType);
  const results: Array<{ name: string; version: string | null; triggerId?: string; error?: string }> = [];

  for (const trigger of triggerDefinitions) {
    // Build config based on trigger type
    const triggerConfig: Record<string, unknown> = {};

    if (trigger.name.includes("SLACK") && params.config?.slackChannelIds?.length) {
      triggerConfig.channel_ids = params.config.slackChannelIds;
    }

    if (trigger.name.includes("DISCORD") && params.config?.discordChannelIds?.length) {
      triggerConfig.channel_ids = params.config.discordChannelIds;
    }

    const result = await subscribeTrigger({
      connectedAccountId: params.connectedAccountId,
      triggerName: trigger.name,
      webhookUrl: params.webhookUrl,
      config: triggerConfig,
    });

    results.push({
      name: trigger.name,
      version: trigger.version,
      triggerId: result.triggerId,
      error: result.error,
    });
  }

  const allSucceeded = results.length > 0 && results.every((r) => r.triggerId);

  return {
    success: allSucceeded,
    triggers: results,
  };
}

/**
 * Remove all triggers for an integration (called on disconnect)
 */
export async function removeIntegrationTriggers(triggerIds: string[]): Promise<number> {
  let removed = 0;

  for (const triggerId of triggerIds) {
    const success = await unsubscribeTrigger(triggerId);
    if (success) removed++;
  }

  return removed;
}

// ════════════════════════════════════════════════════════════════════════════
// Channel Listing (for Slack/Discord channel selector)
// ════════════════════════════════════════════════════════════════════════════

export interface Channel {
  id: string;
  name: string;
  isPrivate?: boolean;
  memberCount?: number;
}

/**
 * Fetch Slack channels for channel selector
 */
export async function fetchSlackChannels(params: {
  connectedAccountId: string;
  types?: string; // "public_channel,private_channel"
  limit?: number;
}): Promise<{
  success: boolean;
  channels?: Channel[];
  error?: string;
}> {
  const result = await executeTool({
    toolSlug: "SLACK_LIST_CHANNELS",
    connectedAccountId: params.connectedAccountId,
    arguments: {
      types: params.types || "public_channel,private_channel",
      limit: params.limit || 200,
    },
  });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  const data = result.data as Record<string, unknown>;
  const rawChannels = Array.isArray(data?.channels)
    ? data.channels
    : Array.isArray(result.data)
    ? result.data
    : [];

  const channels: Channel[] = (rawChannels as Array<Record<string, unknown>>).map((ch) => ({
    id: String(ch.id || ""),
    name: String(ch.name || ""),
    isPrivate: ch.is_private === true,
    memberCount: typeof ch.num_members === "number" ? ch.num_members : undefined,
  }));

  return { success: true, channels };
}

/**
 * Fetch Discord channels for channel selector
 */
export async function fetchDiscordChannels(params: {
  connectedAccountId: string;
  guildId?: string;
}): Promise<{
  success: boolean;
  channels?: Channel[];
  guilds?: Array<{ id: string; name: string }>;
  error?: string;
}> {
  // First get guilds if no guildId specified
  let guilds: Array<{ id: string; name: string }> = [];

  if (!params.guildId) {
    const guildsResult = await executeTool({
      toolSlug: "DISCORD_GET_GUILDS",
      connectedAccountId: params.connectedAccountId,
      arguments: {},
    });

    if (guildsResult.success) {
      const rawGuilds = Array.isArray(guildsResult.data) ? guildsResult.data : [];
      guilds = (rawGuilds as Array<Record<string, unknown>>).map((g) => ({
        id: String(g.id || ""),
        name: String(g.name || ""),
      }));

      if (guilds.length === 0) {
        return { success: true, channels: [], guilds: [] };
      }
    }
  }

  // Get channels for the guild
  const targetGuildId = params.guildId || guilds[0]?.id;
  if (!targetGuildId) {
    return { success: false, error: "No guild ID available" };
  }

  const channelsResult = await executeTool({
    toolSlug: "DISCORD_GET_CHANNELS",
    connectedAccountId: params.connectedAccountId,
    arguments: {
      guild_id: targetGuildId,
    },
  });

  if (!channelsResult.success) {
    return { success: false, error: channelsResult.error, guilds };
  }

  const rawChannels = Array.isArray(channelsResult.data) ? channelsResult.data : [];

  // Filter to text channels (type 0)
  const channels: Channel[] = (rawChannels as Array<Record<string, unknown>>)
    .filter((ch) => ch.type === 0 || ch.type === "GUILD_TEXT")
    .map((ch) => ({
      id: String(ch.id || ""),
      name: String(ch.name || ""),
    }));

  return { success: true, channels, guilds };
}

// ════════════════════════════════════════════════════════════════════════════
// Zoom Transcript Fetching
// ════════════════════════════════════════════════════════════════════════════

/**
 * Fetch Zoom meeting transcript content
 */
export async function fetchZoomTranscript(params: {
  connectedAccountId: string;
  meetingId: string;
}): Promise<{
  success: boolean;
  transcript?: string;
  error?: string;
}> {
  // Try to get recording details with transcript
  const result = await executeTool({
    toolSlug: "ZOOM_GET_RECORDING",
    connectedAccountId: params.connectedAccountId,
    arguments: {
      meeting_id: params.meetingId,
    },
  });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  const data = result.data as Record<string, unknown>;
  const files = Array.isArray(data?.recording_files) ? data.recording_files : [];

  // Find transcript file
  const transcriptFile = (files as Array<Record<string, unknown>>).find(
    (f) => f.file_type === "TRANSCRIPT" || f.recording_type === "audio_transcript"
  );

  if (!transcriptFile?.download_url) {
    return { success: false, error: "No transcript available for this meeting" };
  }

  // Fetch transcript content using proxy tool
  try {
    const transcriptResult = await executeTool({
      toolSlug: "ZOOM_DOWNLOAD_RECORDING",
      connectedAccountId: params.connectedAccountId,
      arguments: {
        download_url: transcriptFile.download_url,
      },
    });

    if (transcriptResult.success && transcriptResult.data) {
      const content = typeof transcriptResult.data === "string"
        ? transcriptResult.data
        : JSON.stringify(transcriptResult.data);
      return { success: true, transcript: content };
    }
  } catch {
    // Fall back to returning just the URL
  }

  return {
    success: true,
    transcript: `[Transcript available at: ${transcriptFile.download_url}]`,
  };
}

// ════════════════════════════════════════════════════════════════════════════
// Email Thread Grouping
// ════════════════════════════════════════════════════════════════════════════

export interface EmailThread {
  threadId: string;
  subject: string;
  participants: string[];
  messageCount: number;
  latestDate: string;
  messages: Array<{
    id: string;
    from: string;
    date: string;
    snippet: string;
  }>;
}

/**
 * Fetch emails grouped by thread
 */
export async function fetchEmailThreads(params: {
  connectedAccountId: string;
  toolkit: "gmail" | "outlook";
  maxResults?: number;
  after?: string;
}): Promise<{
  success: boolean;
  threads?: EmailThread[];
  error?: string;
}> {
  // For Gmail, use thread-based fetching
  if (params.toolkit === "gmail") {
    const result = await executeTool({
      toolSlug: "GMAIL_LIST_THREADS",
      connectedAccountId: params.connectedAccountId,
      arguments: {
        max_results: params.maxResults || 20,
        query: params.after ? `after:${params.after}` : undefined,
      },
    });

    if (!result.success) {
      // Fall back to regular email fetch and group manually
      return fetchAndGroupEmails(params);
    }

    const data = result.data as Record<string, unknown>;
    const rawThreads = Array.isArray(data?.threads) ? data.threads : [];

    const threads: EmailThread[] = (rawThreads as Array<Record<string, unknown>>).map((t) => {
      const messages = Array.isArray(t.messages) ? t.messages : [];
      const participants = new Set<string>();

      (messages as Array<Record<string, unknown>>).forEach((m) => {
        if (m.from) participants.add(String(m.from));
        if (m.to) participants.add(String(m.to));
      });

      return {
        threadId: String(t.id || t.threadId || ""),
        subject: String(t.subject || (messages[0] as Record<string, unknown>)?.subject || ""),
        participants: Array.from(participants),
        messageCount: messages.length,
        latestDate: String(t.date || (messages[messages.length - 1] as Record<string, unknown>)?.date || ""),
        messages: (messages as Array<Record<string, unknown>>).map((m) => ({
          id: String(m.id || ""),
          from: String(m.from || ""),
          date: String(m.date || ""),
          snippet: String(m.snippet || ""),
        })),
      };
    });

    return { success: true, threads };
  }

  // For Outlook and fallback, fetch and group manually
  return fetchAndGroupEmails(params);
}

/**
 * Helper to fetch emails and group them by conversation/thread
 */
async function fetchAndGroupEmails(params: {
  connectedAccountId: string;
  toolkit: "gmail" | "outlook";
  maxResults?: number;
  after?: string;
}): Promise<{
  success: boolean;
  threads?: EmailThread[];
  error?: string;
}> {
  const emailsResult = await fetchEmails(params);

  if (!emailsResult.success || !emailsResult.emails) {
    return { success: false, error: emailsResult.error };
  }

  // Group by subject (normalized)
  const threadMap = new Map<string, EmailThread>();

  for (const email of emailsResult.emails) {
    // Normalize subject (remove Re:, Fwd:, etc.)
    const normalizedSubject = email.subject
      .replace(/^(re|fwd|fw):\s*/gi, "")
      .trim()
      .toLowerCase();

    const existing = threadMap.get(normalizedSubject);

    if (existing) {
      existing.messageCount++;
      if (!existing.participants.includes(email.from)) {
        existing.participants.push(email.from);
      }
      if (email.date > existing.latestDate) {
        existing.latestDate = email.date;
      }
      existing.messages.push({
        id: email.id,
        from: email.from,
        date: email.date,
        snippet: email.snippet,
      });
    } else {
      threadMap.set(normalizedSubject, {
        threadId: email.id, // Use first email ID as thread ID
        subject: email.subject,
        participants: [email.from],
        messageCount: 1,
        latestDate: email.date,
        messages: [{
          id: email.id,
          from: email.from,
          date: email.date,
          snippet: email.snippet,
        }],
      });
    }
  }

  // Sort threads by latest date
  const threads = Array.from(threadMap.values()).sort(
    (a, b) => new Date(b.latestDate).getTime() - new Date(a.latestDate).getTime()
  );

  return { success: true, threads };
}
