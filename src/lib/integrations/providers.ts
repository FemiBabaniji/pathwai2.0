// ════════════════════════════════════════════════════════════════════════════
// OAuth Provider Configuration
// Configuration for all supported OAuth providers
// ════════════════════════════════════════════════════════════════════════════

import type { OAuthProviderConfig, IntegrationProvider } from "@/types/integration";
import { getLogger, serializeError } from "@/lib/observability/logger";

// ── Provider Configurations ──────────────────────────────────────────────────

export const OAUTH_PROVIDERS: Record<string, OAuthProviderConfig> = {
  gmail: {
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scopes: [
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/userinfo.email",
      "https://www.googleapis.com/auth/userinfo.profile",
    ],
    clientIdEnv: "GOOGLE_CLIENT_ID",
    clientSecretEnv: "GOOGLE_CLIENT_SECRET",
    revokeUrl: "https://oauth2.googleapis.com/revoke",
    userInfoUrl: "https://www.googleapis.com/oauth2/v2/userinfo",
  },

  outlook: {
    authUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
    tokenUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    scopes: [
      "https://graph.microsoft.com/Mail.Read",
      "https://graph.microsoft.com/User.Read",
      "offline_access",
    ],
    clientIdEnv: "MICROSOFT_CLIENT_ID",
    clientSecretEnv: "MICROSOFT_CLIENT_SECRET",
    userInfoUrl: "https://graph.microsoft.com/v1.0/me",
  },

  slack: {
    authUrl: "https://slack.com/oauth/v2/authorize",
    tokenUrl: "https://slack.com/api/oauth.v2.access",
    scopes: [
      "channels:history",
      "channels:read",
      "groups:history",
      "groups:read",
      "users:read",
      "team:read",
    ],
    clientIdEnv: "SLACK_CLIENT_ID",
    clientSecretEnv: "SLACK_CLIENT_SECRET",
    userInfoUrl: "https://slack.com/api/auth.test",
  },

  discord: {
    authUrl: "https://discord.com/api/oauth2/authorize",
    tokenUrl: "https://discord.com/api/oauth2/token",
    scopes: [
      "identify",
      "guilds",
      "guilds.members.read",
    ],
    clientIdEnv: "DISCORD_CLIENT_ID",
    clientSecretEnv: "DISCORD_CLIENT_SECRET",
    revokeUrl: "https://discord.com/api/oauth2/token/revoke",
    userInfoUrl: "https://discord.com/api/users/@me",
  },

  zoom: {
    authUrl: "https://zoom.us/oauth/authorize",
    tokenUrl: "https://zoom.us/oauth/token",
    scopes: [
      "recording:read",
      "user:read",
    ],
    clientIdEnv: "ZOOM_CLIENT_ID",
    clientSecretEnv: "ZOOM_CLIENT_SECRET",
    revokeUrl: "https://zoom.us/oauth/revoke",
    userInfoUrl: "https://api.zoom.us/v2/users/me",
  },

  notion: {
    authUrl: "https://api.notion.com/v1/oauth/authorize",
    tokenUrl: "https://api.notion.com/v1/oauth/token",
    scopes: [],
    clientIdEnv: "NOTION_CLIENT_ID",
    clientSecretEnv: "NOTION_CLIENT_SECRET",
    revokeUrl: "https://api.notion.com/v1/oauth/revoke",
    userInfoUrl: "https://api.notion.com/v1/users/me",
  },
};

// Map database integration_type to OAuth provider
export const INTEGRATION_TO_PROVIDER: Record<IntegrationProvider, string | null> = {
  gmail: "gmail",
  outlook: "outlook",
  slack: "slack",
  discord: "discord",
  zoom: "zoom",
  meeting: "zoom", // Default meeting provider is Zoom
  whatsapp: "whatsapp",
  notion: "notion",
};

// ── Helper Functions ─────────────────────────────────────────────────────────

/**
 * Get OAuth provider configuration
 */
export function getProviderConfig(provider: string): OAuthProviderConfig | null {
  return OAUTH_PROVIDERS[provider] ?? null;
}

/**
 * Get OAuth client credentials from environment
 */
export function getClientCredentials(provider: string): {
  clientId: string;
  clientSecret: string;
} | null {
  const config = getProviderConfig(provider);
  if (!config) return null;

  const clientId = process.env[config.clientIdEnv];
  const clientSecret = process.env[config.clientSecretEnv];

  if (!clientId || !clientSecret) {
    return null;
  }

  return { clientId, clientSecret };
}

/**
 * Check if a provider is configured (has credentials)
 */
export function isProviderConfigured(provider: string): boolean {
  return getClientCredentials(provider) !== null;
}

/**
 * Get the callback URL for OAuth
 */
export function getCallbackUrl(): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ||
    (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");
  return `${baseUrl}/api/integrations/oauth/callback`;
}

export function buildOAuthCallbackUrl(pathname = "/api/integrations/oauth/callback"): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ||
    (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");

  try {
    return new URL(pathname, baseUrl).toString();
  } catch {
    return `${baseUrl.replace(/\/+$/, "")}${pathname}`;
  }
}

/**
 * Build the authorization URL for a provider
 */
export function buildAuthUrl(
  provider: string,
  state: string,
  additionalParams?: Record<string, string>,
  options?: {
    redirectUri?: string;
    scopes?: string[];
  },
): string | null {
  const config = getProviderConfig(provider);
  const credentials = getClientCredentials(provider);

  if (!config || !credentials) return null;

  const params = new URLSearchParams({
    client_id: credentials.clientId,
    redirect_uri: options?.redirectUri ?? getCallbackUrl(),
    response_type: "code",
    state,
    ...additionalParams,
  });

  const scopes = options?.scopes && options.scopes.length > 0
    ? options.scopes
    : config.scopes;

  if (scopes.length > 0) {
    params.set("scope", scopes.join(" "));
  }

  // Provider-specific params
  if (provider === "gmail") {
    params.set("access_type", "offline");
    params.set("prompt", "consent"); // Force consent to get refresh token
  } else if (provider === "slack") {
    // Slack uses user_scope for user tokens
    params.delete("scope");
    params.set("user_scope", config.scopes.join(","));
  } else if (provider === "discord") {
    params.set("prompt", "consent");
  }

  return `${config.authUrl}?${params.toString()}`;
}

/**
 * Exchange authorization code for tokens
 */
export async function exchangeCodeForTokens(
  provider: string,
  code: string,
  options?: {
    redirectUri?: string;
  },
): Promise<{
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
  tokenType: string;
  scope?: string;
} | null> {
  const config = getProviderConfig(provider);
  const credentials = getClientCredentials(provider);

  if (!config || !credentials) return null;

  const body = new URLSearchParams({
    code,
    redirect_uri: options?.redirectUri ?? getCallbackUrl(),
    grant_type: "authorization_code",
  });

  try {
    let headers: Record<string, string> = {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    };

    if (provider === "notion") {
      headers = {
        ...headers,
        Authorization: `Basic ${Buffer.from(`${credentials.clientId}:${credentials.clientSecret}`).toString("base64")}`,
      };
    } else {
      body.set("client_id", credentials.clientId);
      body.set("client_secret", credentials.clientSecret);
    }

    const response = await fetch(config.tokenUrl, {
      method: "POST",
      headers,
      body: body.toString(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      getLogger({ component: "integrations.providers" }).warn(
        { provider, error: errorText },
        "Token exchange failed for provider",
      );
      return null;
    }

    const data = await response.json();

    // Handle Slack's different response format
    if (provider === "slack") {
      if (!data.ok) {
        getLogger({ component: "integrations.providers" }).warn(
          { provider, error: data.error ?? "unknown_error" },
          "Slack token exchange failed",
        );
        return null;
      }
      return {
        accessToken: data.authed_user?.access_token || data.access_token,
        refreshToken: data.authed_user?.refresh_token,
        expiresIn: data.authed_user?.expires_in,
        tokenType: "Bearer",
        scope: data.authed_user?.scope || data.scope,
      };
    }

    if (provider === "notion") {
      const owner = data.owner as Record<string, unknown> | undefined;
      const bot = data.bot as Record<string, unknown> | undefined;
      const ownerUser = owner?.user as Record<string, unknown> | undefined;
      const workspaceName = (data.workspace_name as string | undefined)
        || (owner?.workspace_name as string | undefined)
        || (bot?.workspace_name as string | undefined);
      const ownerName = (ownerUser?.name as string | undefined)
        || (owner?.workspace_name as string | undefined)
        || workspaceName;

      return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresIn: data.expires_in,
        tokenType: data.token_type || "Bearer",
        scope: workspaceName || ownerName,
      };
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresIn: data.expires_in,
      tokenType: data.token_type || "Bearer",
      scope: data.scope,
    };
  } catch (error) {
    getLogger({ component: "integrations.providers" }).error(
      { provider, err: serializeError(error) },
      "Token exchange error for provider",
    );
    return null;
  }
}

/**
 * Fetch user info from provider
 */
export async function fetchUserInfo(
  provider: string,
  accessToken: string
): Promise<{
  id?: string;
  email?: string;
  name?: string;
  picture?: string;
} | null> {
  const config = getProviderConfig(provider);
  if (!config?.userInfoUrl) return null;

  try {
    let url = config.userInfoUrl;
    let headers: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
    };

    // Slack uses a different auth method
    if (provider === "slack") {
      url = `${config.userInfoUrl}?token=${accessToken}`;
      headers = {};
    } else if (provider === "notion") {
      headers["Notion-Version"] = "2026-03-11";
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
      getLogger({ component: "integrations.providers" }).warn(
        { provider, statusCode: response.status },
        "User info fetch failed for provider",
      );
      return null;
    }

    const data = await response.json();

    // Normalize response based on provider
    switch (provider) {
      case "gmail":
        return {
          id: data.id,
          email: data.email,
          name: data.name,
          picture: data.picture,
        };

      case "outlook":
        return {
          id: data.id,
          email: data.mail || data.userPrincipalName,
          name: data.displayName,
        };

      case "slack":
        if (!data.ok) return null;
        return {
          id: data.user_id,
          email: data.user?.email,
          name: data.user?.name || data.user,
        };

      case "discord":
        return {
          id: data.id,
          email: data.email,
          name: data.username,
          picture: data.avatar
            ? `https://cdn.discordapp.com/avatars/${data.id}/${data.avatar}.png`
            : undefined,
        };

      case "zoom":
        return {
          id: data.id,
          email: data.email,
          name: `${data.first_name} ${data.last_name}`.trim(),
          picture: data.pic_url,
        };

      case "notion":
        return {
          id: data.id,
          name: data.name || data.bot?.owner?.workspace_name || "Notion workspace",
          picture: data.avatar_url,
        };

      default:
        return data;
    }
  } catch (error) {
    getLogger({ component: "integrations.providers" }).error(
      { provider, err: serializeError(error) },
      "User info fetch error for provider",
    );
    return null;
  }
}

/**
 * Refresh an access token
 */
export async function refreshAccessToken(
  provider: string,
  refreshToken: string
): Promise<{
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
} | null> {
  const config = getProviderConfig(provider);
  const credentials = getClientCredentials(provider);

  if (!config || !credentials) return null;

  const body = new URLSearchParams({
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });

  try {
    let headers: Record<string, string> = {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    };

    if (provider === "notion") {
      headers = {
        ...headers,
        Authorization: `Basic ${Buffer.from(`${credentials.clientId}:${credentials.clientSecret}`).toString("base64")}`,
      };
    } else {
      body.set("client_id", credentials.clientId);
      body.set("client_secret", credentials.clientSecret);
    }

    const response = await fetch(config.tokenUrl, {
      method: "POST",
      headers,
      body: body.toString(),
    });

    if (!response.ok) {
      getLogger({ component: "integrations.providers" }).warn(
        { provider, statusCode: response.status },
        "Token refresh failed for provider",
      );
      return null;
    }

    const data = await response.json();

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token, // Some providers return a new refresh token
      expiresIn: data.expires_in,
    };
  } catch (error) {
    getLogger({ component: "integrations.providers" }).error(
      { provider, err: serializeError(error) },
      "Token refresh error for provider",
    );
    return null;
  }
}

/**
 * Revoke tokens for a provider
 */
export async function revokeTokens(
  provider: string,
  accessToken: string
): Promise<boolean> {
  const config = getProviderConfig(provider);
  if (!config?.revokeUrl) return true; // No revoke endpoint, consider it successful

  const credentials = getClientCredentials(provider);

  try {
    const body = new URLSearchParams({ token: accessToken });

    // Discord requires client credentials
    if (provider === "discord" && credentials) {
      body.set("client_id", credentials.clientId);
      body.set("client_secret", credentials.clientSecret);
    }

    const response = await fetch(config.revokeUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    return response.ok;
  } catch (error) {
    getLogger({ component: "integrations.providers" }).error(
      { provider, err: serializeError(error) },
      "Token revoke error for provider",
    );
    return false;
  }
}
