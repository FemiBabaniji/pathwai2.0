import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const {
  fetchDiscordGuildChannelsWithBotMock,
  getDemoAdminClientMock,
  getValidTenantDiscordCredentialsMock,
  isTenantDiscordConnectionReadyForGuildMock,
  listOperatorDiscordGuildsMock,
  loadTenantDiscordConnectionMock,
  persistTenantDiscordConnectionSettingsMock,
  registerDiscordGuildCommandsMock,
  requireTenantRequestRoleMock,
} = vi.hoisted(() => ({
  fetchDiscordGuildChannelsWithBotMock: vi.fn(),
  getDemoAdminClientMock: vi.fn(),
  getValidTenantDiscordCredentialsMock: vi.fn(),
  isTenantDiscordConnectionReadyForGuildMock: vi.fn(),
  listOperatorDiscordGuildsMock: vi.fn(),
  loadTenantDiscordConnectionMock: vi.fn(),
  persistTenantDiscordConnectionSettingsMock: vi.fn(),
  registerDiscordGuildCommandsMock: vi.fn(),
  requireTenantRequestRoleMock: vi.fn(),
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/accelerator/discord-agent/commands", () => ({
  registerDiscordGuildCommands: registerDiscordGuildCommandsMock,
}));

vi.mock("@/lib/accelerator/discord-agent/operator-connection", () => ({
  fetchDiscordGuildChannelsWithBot: fetchDiscordGuildChannelsWithBotMock,
  getValidTenantDiscordCredentials: getValidTenantDiscordCredentialsMock,
  isTenantDiscordConnectionReadyForGuild: isTenantDiscordConnectionReadyForGuildMock,
  listOperatorDiscordGuilds: listOperatorDiscordGuildsMock,
  loadTenantDiscordConnection: loadTenantDiscordConnectionMock,
  persistTenantDiscordConnectionSettings: persistTenantDiscordConnectionSettingsMock,
}));

function buildTenantAuthResult() {
  return {
    success: true as const,
    context: {
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN Incubator UofT",
      },
      tenantRole: "owner" as const,
      isPlatformAdmin: false,
      user: {
        id: "user-1",
        email: "owner@example.com",
      },
      supabase: null,
    },
  };
}

function buildTenantConnection() {
  return {
    row: {
      id: "tenant-discord-1",
      tenant_id: "tenant-1",
    },
    settings: {
      connectionStatus: "connected" as const,
      operatorUserId: "user-1",
      operatorDiscordUserId: "discord-user-1",
      operatorDiscordUsername: "femi4978",
      operatorDiscordDisplayName: "femi4978",
      operatorDiscordAvatarUrl: null,
      operatorConnectedAt: "2026-05-04T19:00:00.000Z",
      selectedGuildId: "guild-1",
      selectedGuildName: "BFN Founder Agent Test",
      installStatus: {
        guildId: "guild-1",
        guildName: "BFN Founder Agent Test",
        ready: true,
        checkedAt: "2026-05-04T19:01:00.000Z",
        error: null,
        channelCount: 1,
      },
    },
    summary: {
      id: "tenant-discord-1",
      tenantId: "tenant-1",
      status: "connected" as const,
      lifecycleState: "installed",
      isEnabled: true,
      operatorDiscordUserId: "discord-user-1",
      operatorDiscordUsername: "femi4978",
      operatorDiscordDisplayName: "femi4978",
      operatorDiscordAvatarUrl: null,
      operatorConnectedAt: "2026-05-04T19:00:00.000Z",
      selectedGuildId: "guild-1",
      selectedGuildName: "BFN Founder Agent Test",
      installReady: true,
      installCheckedAt: "2026-05-04T19:01:00.000Z",
      installError: null,
      installChannelCount: 1,
      readinessReasons: [],
    },
  };
}

function buildDb() {
  let portalState: Record<string, unknown> = {};

  const db = createSupabaseMock((state) => {
    if (state.table === "engagements" && state.action === "select") {
      return {
        data: {
          id: "portal-1",
          slug: "northline-carbon-labs",
          portal_state: portalState,
        },
        error: null,
      };
    }

    if (state.table === "engagement_integrations" && state.action === "select") {
      return {
        data: null,
        error: null,
      };
    }

    if (state.table === "engagement_integrations" && state.action === "insert") {
      return {
        data: state.values,
        error: null,
      };
    }

    if (state.table === "engagements" && state.action === "update") {
      const values = state.values as { portal_state?: Record<string, unknown> };
      portalState = values.portal_state ?? portalState;
      return {
        data: values,
        error: null,
      };
    }

    return { data: null, error: null };
  });

  return {
    db,
    readPortalState: () => portalState,
  };
}

describe("accelerator discord portal publish route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.DISCORD_CLIENT_ID = "discord-client-id";
    process.env.DISCORD_BOT_TOKEN = "discord-bot-token";
    process.env.DISCORD_PUBLIC_KEY = "discord-public-key";

    requireTenantRequestRoleMock.mockResolvedValue(buildTenantAuthResult());
    loadTenantDiscordConnectionMock.mockResolvedValue(buildTenantConnection());
    getValidTenantDiscordCredentialsMock.mockResolvedValue({
      success: true,
      credentials: {
        accessToken: "discord-access-token",
      },
    });
    listOperatorDiscordGuildsMock.mockResolvedValue({
      success: true,
      guilds: [{
        id: "guild-1",
        name: "BFN Founder Agent Test",
        iconUrl: null,
        canManage: true,
      }],
    });
    fetchDiscordGuildChannelsWithBotMock.mockResolvedValue({
      ok: true,
      channels: [{
        id: "channel-1",
        name: "general",
      }],
    });
    persistTenantDiscordConnectionSettingsMock.mockResolvedValue(buildTenantConnection());
    isTenantDiscordConnectionReadyForGuildMock.mockReturnValue(true);
  });

  it("persists a valid engagement integration lifecycle when publish succeeds", async () => {
    const { db, readPortalState } = buildDb();
    getDemoAdminClientMock.mockReturnValue(db);
    registerDiscordGuildCommandsMock.mockResolvedValue({
      ok: true,
      registeredAt: "2026-05-04T20:00:00.000Z",
    });

    const { PATCH } = await import("@/app/api/accelerator/discord-agent/portals/[portalId]/route");
    const response = await PATCH(
      new NextRequest("http://lvh.me:3000/api/accelerator/discord-agent/portals/portal-1", {
        method: "PATCH",
        body: JSON.stringify({
          guildId: "guild-1",
          channelId: "channel-1",
        }),
      }),
      { params: Promise.resolve({ portalId: "portal-1" }) },
    );

    expect(response.status).toBe(200);
    const insertQuery = findQuery(
      db.queries,
      "engagement_integrations",
      "insert",
    );
    expect(insertQuery?.values).toMatchObject({
      lifecycle_state: "ready_to_sync",
      readiness_reasons: [],
    });
    expect(readPortalState()).toMatchObject({
      discordAgentConfig: expect.objectContaining({
        guildId: "guild-1",
        channelIds: ["channel-1"],
        commandRegistration: expect.objectContaining({
          status: "registered",
        }),
      }),
    });
  });

  it("marks the portal binding degraded when command registration fails", async () => {
    const { db } = buildDb();
    getDemoAdminClientMock.mockReturnValue(db);
    registerDiscordGuildCommandsMock.mockResolvedValue({
      ok: false,
      error: "Discord command registration failed.",
    });

    const { PATCH } = await import("@/app/api/accelerator/discord-agent/portals/[portalId]/route");
    const response = await PATCH(
      new NextRequest("http://lvh.me:3000/api/accelerator/discord-agent/portals/portal-1", {
        method: "PATCH",
        body: JSON.stringify({
          guildId: "guild-1",
          channelId: "channel-1",
        }),
      }),
      { params: Promise.resolve({ portalId: "portal-1" }) },
    );

    expect(response.status).toBe(200);
    const insertQuery = findQuery(
      db.queries,
      "engagement_integrations",
      "insert",
    );
    expect(insertQuery?.values).toMatchObject({
      lifecycle_state: "degraded",
      readiness_reasons: ["command_registration_failed"],
    });
  });

  it("persists expanded runtime controls and supports disabling the live runtime", async () => {
    const { db, readPortalState } = buildDb();
    getDemoAdminClientMock.mockReturnValue(db);
    registerDiscordGuildCommandsMock.mockResolvedValue({
      ok: true,
      registeredAt: "2026-05-04T20:00:00.000Z",
    });

    const { PATCH } = await import("@/app/api/accelerator/discord-agent/portals/[portalId]/route");
    const response = await PATCH(
      new NextRequest("http://lvh.me:3000/api/accelerator/discord-agent/portals/portal-1", {
        method: "PATCH",
        body: JSON.stringify({
          enabled: false,
          replyMode: "mention_and_slash",
          commandNames: ["status", "update-me"],
          mentionTriggers: ["pathwai", "coarray"],
          capabilities: {
            founderMatching: false,
            mentorMatching: true,
            networkingSearch: true,
            updateRequestHandling: true,
          },
          updateRequests: {
            enabled: true,
            allowedPurposes: ["context_refresh"],
          },
        }),
      }),
      { params: Promise.resolve({ portalId: "portal-1" }) },
    );

    expect(response.status).toBe(200);
    const insertQuery = findQuery(
      db.queries,
      "engagement_integrations",
      "insert",
    );
    expect(insertQuery?.values).toMatchObject({
      is_enabled: false,
      lifecycle_state: "configured",
      readiness_reasons: [],
    });
    expect(readPortalState()).toMatchObject({
      discordAgentConfig: expect.objectContaining({
        enabled: false,
        replyMode: "mention_and_slash",
        commandNames: ["status", "update-me"],
        mentionTriggers: ["pathwai", "coarray"],
        capabilities: expect.objectContaining({
          founderMatching: false,
          mentorMatching: true,
          networkingSearch: true,
          updateRequestHandling: true,
        }),
        updateRequests: expect.objectContaining({
          enabled: true,
          allowedPurposes: ["context_refresh"],
        }),
      }),
    });
  });
});
