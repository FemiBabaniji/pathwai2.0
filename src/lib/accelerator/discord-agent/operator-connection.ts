import type { AdminDb } from "@/lib/supabase/admin";
import {
  decryptCredentials,
  encryptCredentials,
  type OAuthCredentials,
} from "@/lib/integrations/crypto";
import {
  refreshAccessToken,
  revokeTokens,
} from "@/lib/integrations/providers";
import { readDiscordApplicationId } from "@/lib/accelerator/discord-agent/published-config";
import type {
  TenantDiscordConnectionSettings,
  TenantDiscordConnectionStatus,
  TenantDiscordConnectionSummary,
} from "@/lib/accelerator/discord-agent/types";

const DISCORD_API_BASE = "https://discord.com/api/v10";
const DISCORD_BOT_PERMISSIONS = "84992";
const REFRESH_THRESHOLD_SECONDS = 300;

type JsonRecord = Record<string, unknown>;

type TenantIntegrationRow = {
  id: string;
  tenant_id: string;
  provider: string;
  is_enabled: boolean;
  credentials: string | null;
  settings: unknown;
  lifecycle_state: string | null;
  readiness_reasons: string[] | null;
};

type DiscordGuildApiRow = {
  id?: string;
  name?: string;
  icon?: string | null;
  permissions?: string | number | null;
};

type DiscordGuildChannelApiRow = {
  id?: string;
  name?: string;
  type?: number;
};

export type TenantDiscordConnectionRecord = {
  row: TenantIntegrationRow;
  settings: TenantDiscordConnectionSettings;
  summary: TenantDiscordConnectionSummary;
};

export type DiscordOperatorGuild = {
  id: string;
  name: string;
  iconUrl: string | null;
  canManage: boolean;
};

export type DiscordGuildChannel = {
  id: string;
  name: string;
};

export type DiscordGuildChannelFetchResult =
  | {
      ok: true;
      channels: DiscordGuildChannel[];
    }
  | {
      ok: false;
      error: string;
      statusCode: number | null;
    };

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringList(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry))
    .filter((entry, index, items) => items.indexOf(entry) === index);
}

export function buildDefaultTenantDiscordConnectionSettings(): TenantDiscordConnectionSettings {
  return {
    connectionStatus: "not_connected",
    operatorUserId: null,
    operatorDiscordUserId: null,
    operatorDiscordUsername: null,
    operatorDiscordDisplayName: null,
    operatorDiscordAvatarUrl: null,
    operatorConnectedAt: null,
    selectedGuildId: null,
    selectedGuildName: null,
    installStatus: {
      guildId: null,
      guildName: null,
      ready: false,
      checkedAt: null,
      error: null,
      channelCount: 0,
    },
  };
}

export function normalizeTenantDiscordConnectionSettings(value: unknown): TenantDiscordConnectionSettings {
  const record = asRecord(value);
  const defaults = buildDefaultTenantDiscordConnectionSettings();
  const installStatus = asRecord(record.installStatus);
  const connectionStatus = readString(record.connectionStatus);

  return {
    connectionStatus:
      connectionStatus === "connected" || connectionStatus === "reconnect_required"
        ? connectionStatus
        : defaults.connectionStatus,
    operatorUserId: readString(record.operatorUserId),
    operatorDiscordUserId: readString(record.operatorDiscordUserId),
    operatorDiscordUsername: readString(record.operatorDiscordUsername),
    operatorDiscordDisplayName: readString(record.operatorDiscordDisplayName),
    operatorDiscordAvatarUrl: readString(record.operatorDiscordAvatarUrl),
    operatorConnectedAt: readString(record.operatorConnectedAt),
    selectedGuildId: readString(record.selectedGuildId),
    selectedGuildName: readString(record.selectedGuildName),
    installStatus: {
      guildId: readString(installStatus.guildId),
      guildName: readString(installStatus.guildName),
      ready: installStatus.ready === true,
      checkedAt: readString(installStatus.checkedAt),
      error: readString(installStatus.error),
      channelCount: typeof installStatus.channelCount === "number" ? installStatus.channelCount : 0,
    },
  };
}

function readConnectionStatus(row: TenantIntegrationRow | null, settings: TenantDiscordConnectionSettings): TenantDiscordConnectionStatus {
  if (!row || !row.credentials) {
    return "not_connected";
  }

  if (settings.connectionStatus === "reconnect_required") {
    return "reconnect_required";
  }

  if (!row.is_enabled) {
    return "reconnect_required";
  }

  return "connected";
}

export function buildTenantDiscordConnectionSummary(args: {
  tenantId: string;
  row: TenantIntegrationRow | null;
}): TenantDiscordConnectionSummary {
  const settings = normalizeTenantDiscordConnectionSettings(args.row?.settings);
  const status = readConnectionStatus(args.row, settings);

  return {
    id: args.row?.id ?? null,
    tenantId: args.tenantId,
    status,
    lifecycleState: args.row?.lifecycle_state ?? null,
    isEnabled: args.row?.is_enabled === true,
    operatorDiscordUserId: settings.operatorDiscordUserId,
    operatorDiscordUsername: settings.operatorDiscordUsername,
    operatorDiscordDisplayName: settings.operatorDiscordDisplayName,
    operatorDiscordAvatarUrl: settings.operatorDiscordAvatarUrl,
    operatorConnectedAt: settings.operatorConnectedAt,
    selectedGuildId: settings.selectedGuildId,
    selectedGuildName: settings.selectedGuildName,
    installReady: settings.installStatus.ready,
    installCheckedAt: settings.installStatus.checkedAt,
    installError: settings.installStatus.error,
    installChannelCount: settings.installStatus.channelCount,
    readinessReasons: args.row?.readiness_reasons ?? [],
  };
}

export async function loadTenantDiscordConnection(args: {
  db: AdminDb;
  tenantId: string;
}): Promise<TenantDiscordConnectionRecord | null> {
  const { data, error } = await args.db
    .from("tenant_integrations")
    .select("id, tenant_id, provider, is_enabled, credentials, settings, lifecycle_state, readiness_reasons")
    .eq("tenant_id", args.tenantId)
    .eq("provider", "discord")
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load tenant Discord connection");
  }

  if (!data || Array.isArray(data)) {
    return null;
  }

  const row = data as TenantIntegrationRow;
  const settings = normalizeTenantDiscordConnectionSettings(row.settings);
  return {
    row,
    settings,
    summary: buildTenantDiscordConnectionSummary({
      tenantId: args.tenantId,
      row,
    }),
  };
}

export async function loadTenantDiscordConnectionsByTenantIds(args: {
  db: AdminDb;
  tenantIds: readonly string[];
}) {
  const uniqueTenantIds = [...new Set(readStringList(args.tenantIds))];
  if (uniqueTenantIds.length === 0) {
    return new Map<string, TenantDiscordConnectionRecord>();
  }

  const { data, error } = await args.db
    .from("tenant_integrations")
    .select("id, tenant_id, provider, is_enabled, credentials, settings, lifecycle_state, readiness_reasons")
    .eq("provider", "discord")
    .in("tenant_id", uniqueTenantIds);

  if (error) {
    throw new Error(error.message || "Failed to load tenant Discord connections");
  }

  const map = new Map<string, TenantDiscordConnectionRecord>();
  for (const entry of Array.isArray(data) ? data : []) {
    const row = entry as TenantIntegrationRow;
    if (!readString(row.tenant_id)) continue;
    const settings = normalizeTenantDiscordConnectionSettings(row.settings);
    map.set(row.tenant_id, {
      row,
      settings,
      summary: buildTenantDiscordConnectionSummary({
        tenantId: row.tenant_id,
        row,
      }),
    });
  }
  return map;
}

async function insertTenantDiscordConnection(args: {
  db: AdminDb;
  tenantId: string;
  credentials: string | null;
  settings: TenantDiscordConnectionSettings;
  lifecycleState: string | null;
  readinessReasons?: readonly string[];
  isEnabled?: boolean;
}) {
  const { data, error } = await args.db
    .from("tenant_integrations")
    .insert({
      tenant_id: args.tenantId,
      provider: "discord",
      is_enabled: args.isEnabled !== false,
      credentials: args.credentials,
      settings: args.settings,
      lifecycle_state: args.lifecycleState,
      readiness_reasons: args.readinessReasons ?? [],
      updated_at: new Date().toISOString(),
    })
    .select("id, tenant_id, provider, is_enabled, credentials, settings, lifecycle_state, readiness_reasons")
    .single();

  if (error) {
    throw new Error(error.message || "Failed to create tenant Discord connection");
  }

  return data as TenantIntegrationRow;
}

export async function saveTenantDiscordConnection(args: {
  db: AdminDb;
  tenantId: string;
  userId: string;
  credentials: OAuthCredentials;
  userInfo: {
    id?: string | null;
    name?: string | null;
    picture?: string | null;
  };
}) {
  const existing = await loadTenantDiscordConnection({
    db: args.db,
    tenantId: args.tenantId,
  });
  const encryptedCredentials = encryptCredentials(args.credentials);
  const nextSettings: TenantDiscordConnectionSettings = {
    ...(existing?.settings ?? buildDefaultTenantDiscordConnectionSettings()),
    connectionStatus: "connected",
    operatorUserId: args.userId,
    operatorDiscordUserId: readString(args.userInfo.id),
    operatorDiscordUsername: readString(args.userInfo.name),
    operatorDiscordDisplayName: readString(args.userInfo.name),
    operatorDiscordAvatarUrl: readString(args.userInfo.picture),
    operatorConnectedAt: new Date().toISOString(),
  };

  if (!existing) {
    const row = await insertTenantDiscordConnection({
      db: args.db,
      tenantId: args.tenantId,
      credentials: encryptedCredentials,
      settings: nextSettings,
      lifecycleState: "authorized",
      readinessReasons: [],
      isEnabled: true,
    });
    return {
      row,
      settings: nextSettings,
      summary: buildTenantDiscordConnectionSummary({
        tenantId: args.tenantId,
        row,
      }),
    };
  }

  const { data, error } = await args.db
    .from("tenant_integrations")
    .update({
      is_enabled: true,
      credentials: encryptedCredentials,
      settings: nextSettings,
      lifecycle_state: "authorized",
      readiness_reasons: [],
      updated_at: new Date().toISOString(),
    })
    .eq("id", existing.row.id)
    .eq("tenant_id", args.tenantId)
    .select("id, tenant_id, provider, is_enabled, credentials, settings, lifecycle_state, readiness_reasons")
    .single();

  if (error) {
    throw new Error(error.message || "Failed to save tenant Discord connection");
  }

  const row = data as TenantIntegrationRow;
  return {
    row,
    settings: normalizeTenantDiscordConnectionSettings(row.settings),
    summary: buildTenantDiscordConnectionSummary({
      tenantId: args.tenantId,
      row,
    }),
  };
}

export async function persistTenantDiscordConnectionSettings(args: {
  db: AdminDb;
  tenantId: string;
  rowId: string;
  settings: TenantDiscordConnectionSettings;
  lifecycleState?: string | null;
  readinessReasons?: readonly string[];
  isEnabled?: boolean;
  credentials?: string | null;
}) {
  const { data, error } = await args.db
    .from("tenant_integrations")
    .update({
      is_enabled: args.isEnabled,
      credentials: args.credentials,
      settings: args.settings,
      lifecycle_state: args.lifecycleState,
      readiness_reasons: args.readinessReasons,
      updated_at: new Date().toISOString(),
    })
    .eq("id", args.rowId)
    .eq("tenant_id", args.tenantId)
    .select("id, tenant_id, provider, is_enabled, credentials, settings, lifecycle_state, readiness_reasons")
    .single();

  if (error) {
    throw new Error(error.message || "Failed to update tenant Discord connection");
  }

  const row = data as TenantIntegrationRow;
  return {
    row,
    settings: normalizeTenantDiscordConnectionSettings(row.settings),
    summary: buildTenantDiscordConnectionSummary({
      tenantId: args.tenantId,
      row,
    }),
  };
}

function parseStoredCredentials(value: string | null) {
  if (!value) return null;
  try {
    return decryptCredentials(value);
  } catch {
    return null;
  }
}

async function markTenantDiscordConnectionReconnectRequired(args: {
  db: AdminDb;
  connection: TenantDiscordConnectionRecord;
  errorMessage: string;
}) {
  const nextSettings: TenantDiscordConnectionSettings = {
    ...args.connection.settings,
    connectionStatus: "reconnect_required",
    installStatus: {
      ...args.connection.settings.installStatus,
      ready: false,
      error: args.errorMessage,
      checkedAt: new Date().toISOString(),
    },
  };

  return persistTenantDiscordConnectionSettings({
    db: args.db,
    tenantId: args.connection.row.tenant_id,
    rowId: args.connection.row.id,
    settings: nextSettings,
    lifecycleState: "degraded",
    readinessReasons: ["token_refresh_required"],
    isEnabled: false,
  });
}

export async function getValidTenantDiscordCredentials(args: {
  db: AdminDb;
  connection: TenantDiscordConnectionRecord;
}) {
  const parsed = parseStoredCredentials(args.connection.row.credentials);
  if (!parsed) {
    await markTenantDiscordConnectionReconnectRequired({
      db: args.db,
      connection: args.connection,
      errorMessage: "Discord operator credentials are unavailable. Reconnect Discord.",
    });
    return {
      success: false as const,
      error: "Discord operator credentials are unavailable. Reconnect Discord.",
    };
  }

  const now = Math.floor(Date.now() / 1000);
  if (parsed.expiresAt - now > REFRESH_THRESHOLD_SECONDS) {
    return {
      success: true as const,
      credentials: parsed,
    };
  }

  if (!parsed.refreshToken) {
    await markTenantDiscordConnectionReconnectRequired({
      db: args.db,
      connection: args.connection,
      errorMessage: "Discord operator token expired. Reconnect Discord.",
    });
    return {
      success: false as const,
      error: "Discord operator token expired. Reconnect Discord.",
    };
  }

  const refreshed = await refreshAccessToken("discord", parsed.refreshToken);
  if (!refreshed?.accessToken) {
    await markTenantDiscordConnectionReconnectRequired({
      db: args.db,
      connection: args.connection,
      errorMessage: "Discord operator token refresh failed. Reconnect Discord.",
    });
    return {
      success: false as const,
      error: "Discord operator token refresh failed. Reconnect Discord.",
    };
  }

  const updatedCredentials: OAuthCredentials = {
    ...parsed,
    accessToken: refreshed.accessToken,
    refreshToken: refreshed.refreshToken || parsed.refreshToken,
    expiresAt: refreshed.expiresIn
      ? Math.floor(Date.now() / 1000) + refreshed.expiresIn
      : Math.floor(Date.now() / 1000) + 3600,
  };

  await persistTenantDiscordConnectionSettings({
    db: args.db,
    tenantId: args.connection.row.tenant_id,
    rowId: args.connection.row.id,
    settings: {
      ...args.connection.settings,
      connectionStatus: "connected",
    },
    credentials: encryptCredentials(updatedCredentials),
    lifecycleState: "authorized",
    readinessReasons: [],
    isEnabled: true,
  });

  return {
    success: true as const,
    credentials: updatedCredentials,
  };
}

function buildDiscordApiErrorMessage(status: number, body: string | null, fallback: string) {
  const detail = readString(body);
  return detail ? `${fallback} (${status}): ${detail}` : `${fallback} (${status}).`;
}

function hasManageGuildPermission(value: string | number | null | undefined) {
  if (value === null || value === undefined) return false;
  try {
    const permissions = BigInt(String(value));
    const administrator = BigInt(0x8);
    const manageGuild = BigInt(0x20);
    return (permissions & administrator) === administrator || (permissions & manageGuild) === manageGuild;
  } catch {
    return false;
  }
}

export async function listOperatorDiscordGuilds(args: {
  accessToken: string;
}) {
  const response = await fetch(`${DISCORD_API_BASE}/users/@me/guilds`, {
    headers: {
      Authorization: `Bearer ${args.accessToken}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => response.statusText);
    return {
      success: false as const,
      error: buildDiscordApiErrorMessage(
        response.status,
        errorText,
        "Failed to load Discord guilds",
      ),
    };
  }

  const payload = await response.json().catch(() => []) as DiscordGuildApiRow[];
  const guilds = payload
    .map((entry) => {
      const id = readString(entry.id);
      const name = readString(entry.name);
      if (!id || !name) return null;
      return {
        id,
        name,
        iconUrl: readString(entry.icon)
          ? `https://cdn.discordapp.com/icons/${id}/${readString(entry.icon)}.png`
          : null,
        canManage: hasManageGuildPermission(entry.permissions),
      } satisfies DiscordOperatorGuild;
    })
    .filter((entry): entry is DiscordOperatorGuild => Boolean(entry))
    .sort((left, right) => (
      Number(right.canManage) - Number(left.canManage)
      || left.name.localeCompare(right.name)
      || left.id.localeCompare(right.id)
    ));

  return {
    success: true as const,
    guilds,
  };
}

export async function fetchDiscordGuildChannelsWithBot(args: {
  guildId: string;
}) : Promise<DiscordGuildChannelFetchResult> {
  const botToken = readString(process.env.DISCORD_BOT_TOKEN);
  if (!botToken) {
    return {
      ok: false,
      error: "Discord bot token is not configured.",
      statusCode: null,
    };
  }

  const response = await fetch(`${DISCORD_API_BASE}/guilds/${args.guildId}/channels`, {
    headers: {
      Authorization: `Bot ${botToken}`,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => response.statusText);
    return {
      ok: false,
      error: buildDiscordApiErrorMessage(
        response.status,
        errorText,
        "Discord app is not installed in that server or cannot read its channels",
      ),
      statusCode: response.status,
    };
  }

  const payload = await response.json().catch(() => []) as DiscordGuildChannelApiRow[];
  const channels = payload
    .map((entry) => {
      const id = readString(entry.id);
      const name = readString(entry.name);
      return id && name && (entry.type === 0 || entry.type === 5)
        ? { id, name }
        : null;
    })
    .filter((entry): entry is DiscordGuildChannel => Boolean(entry))
    .sort((left, right) => left.name.localeCompare(right.name) || left.id.localeCompare(right.id));

  return {
    ok: true,
    channels,
  };
}

export function buildDiscordInstallUrl(args?: {
  guildId?: string | null;
  disableGuildSelect?: boolean;
}) {
  const applicationId = readDiscordApplicationId();
  if (!applicationId) {
    return null;
  }

  const url = new URL("https://discord.com/oauth2/authorize");
  url.searchParams.set("client_id", applicationId);
  url.searchParams.set("scope", "bot applications.commands");
  url.searchParams.set("permissions", DISCORD_BOT_PERMISSIONS);
  if (readString(args?.guildId)) {
    url.searchParams.set("guild_id", readString(args?.guildId) as string);
  }
  if (args?.disableGuildSelect !== false) {
    url.searchParams.set("disable_guild_select", "true");
  }
  return url.toString();
}

export function isTenantDiscordConnectionReadyForGuild(args: {
  summary: TenantDiscordConnectionSummary | null;
  guildId: string | null | undefined;
}) {
  if (!args.summary) return false;
  if (args.summary.status !== "connected") return false;
  if (!args.summary.installReady) return false;
  if (!args.guildId) return true;
  return !args.summary.selectedGuildId || args.summary.selectedGuildId === args.guildId;
}

export async function disconnectTenantDiscordConnection(args: {
  db: AdminDb;
  connection: TenantDiscordConnectionRecord;
}) {
  const parsed = parseStoredCredentials(args.connection.row.credentials);
  if (parsed?.accessToken) {
    await revokeTokens("discord", parsed.accessToken).catch(() => false);
  }

  const nextSettings = buildDefaultTenantDiscordConnectionSettings();
  const { data, error } = await args.db
    .from("tenant_integrations")
    .update({
      is_enabled: false,
      credentials: null,
      settings: nextSettings,
      lifecycle_state: "revoked",
      readiness_reasons: ["authorization_missing"],
      updated_at: new Date().toISOString(),
    })
    .eq("id", args.connection.row.id)
    .eq("tenant_id", args.connection.row.tenant_id)
    .select("id, tenant_id, provider, is_enabled, credentials, settings, lifecycle_state, readiness_reasons")
    .single();

  if (error) {
    throw new Error(error.message || "Failed to disconnect tenant Discord connection");
  }

  const row = data as TenantIntegrationRow;
  return {
    row,
    settings: normalizeTenantDiscordConnectionSettings(row.settings),
    summary: buildTenantDiscordConnectionSummary({
      tenantId: args.connection.row.tenant_id,
      row,
    }),
  };
}
