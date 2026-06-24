import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireTenantRequestRoleMock = vi.fn();
const getDemoAdminClientMock = vi.fn();
const createOAuthStateMock = vi.fn();
const buildAuthUrlMock = vi.fn();
const buildDiscordInstallUrlMock = vi.fn();
const loadTenantDiscordConnectionMock = vi.fn();
const disconnectTenantDiscordConnectionMock = vi.fn();
const getValidTenantDiscordCredentialsMock = vi.fn();
const listOperatorDiscordGuildsMock = vi.fn();
const fetchDiscordGuildChannelsWithBotMock = vi.fn();
const persistTenantDiscordConnectionSettingsMock = vi.fn();

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/integrations/crypto", () => ({
  createOAuthState: createOAuthStateMock,
  sanitizeOAuthReturnUrl: (value: string | null | undefined) => value ?? "/dashboard",
}));

vi.mock("@/lib/integrations/providers", () => ({
  buildAuthUrl: buildAuthUrlMock,
}));

vi.mock("@/lib/accelerator/discord-agent/published-config", () => ({
  readDiscordBotCredentialStatus: () => ({
    applicationId: "app-1",
    botTokenReady: true,
    publicKeyReady: true,
  }),
}));

vi.mock("@/lib/accelerator/discord-agent/operator-connection", () => ({
  buildDiscordInstallUrl: buildDiscordInstallUrlMock,
  loadTenantDiscordConnection: loadTenantDiscordConnectionMock,
  disconnectTenantDiscordConnection: disconnectTenantDiscordConnectionMock,
  getValidTenantDiscordCredentials: getValidTenantDiscordCredentialsMock,
  listOperatorDiscordGuilds: listOperatorDiscordGuildsMock,
  fetchDiscordGuildChannelsWithBot: fetchDiscordGuildChannelsWithBotMock,
  persistTenantDiscordConnectionSettings: persistTenantDiscordConnectionSettingsMock,
  buildDefaultTenantDiscordConnectionSettings: () => ({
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
  }),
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

describe("accelerator discord connection routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    requireTenantRequestRoleMock.mockResolvedValue(buildTenantAuthResult());
    getDemoAdminClientMock.mockReturnValue({ from: vi.fn() });
    createOAuthStateMock.mockReturnValue("signed-state");
    buildAuthUrlMock.mockReturnValue("https://discord.com/oauth2/authorize?client_id=app-1");
    buildDiscordInstallUrlMock.mockReturnValue("https://discord.com/oauth2/authorize?client_id=app-1&scope=bot");
    loadTenantDiscordConnectionMock.mockResolvedValue(buildTenantConnection());
    disconnectTenantDiscordConnectionMock.mockResolvedValue(buildTenantConnection());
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
      }, {
        id: "guild-2",
        name: "Read Only Guild",
        iconUrl: null,
        canManage: false,
      }],
    });
    fetchDiscordGuildChannelsWithBotMock.mockResolvedValue({
      ok: true,
      channels: [{
        id: "channel-1",
        name: "northline-founder",
      }],
    });
    persistTenantDiscordConnectionSettingsMock.mockResolvedValue(buildTenantConnection());
  });

  it("starts the admin OAuth flow with a direct Discord redirect", async () => {
    process.env.DISCORD_CLIENT_ID = "discord-client-id";
    process.env.DISCORD_CLIENT_SECRET = "discord-client-secret";

    const { GET } = await import("@/app/api/accelerator/discord-agent/connection/start/route");
    const response = await GET(new NextRequest("http://lvh.me:3000/api/accelerator/discord-agent/connection/start?returnUrl=%2Fbfn-uoft%2Fdashboard%2Fsettings"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://discord.com/oauth2/authorize?client_id=app-1");
    expect(createOAuthStateMock).toHaveBeenCalledWith(
      "discord",
      "tenant-1",
      "/bfn-uoft/dashboard/settings",
    );
    expect(buildAuthUrlMock).toHaveBeenCalled();
  });

  it("lists only guilds the connected operator can manage", async () => {
    const { GET } = await import("@/app/api/accelerator/discord-agent/guilds/route");
    const response = await GET(new NextRequest("http://lvh.me:3000/api/accelerator/discord-agent/guilds"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      guilds: [{
        id: "guild-1",
        name: "BFN Founder Agent Test",
        iconUrl: null,
      }],
      selectedGuildId: "guild-1",
    });
    expect(getValidTenantDiscordCredentialsMock).toHaveBeenCalled();
    expect(listOperatorDiscordGuildsMock).toHaveBeenCalledWith({
      accessToken: "discord-access-token",
    });
  });

  it("surfaces bot install issues when loading guild channels", async () => {
    fetchDiscordGuildChannelsWithBotMock.mockResolvedValueOnce({
      ok: false,
      error: "Discord app is not installed in that server or cannot read its channels (403).",
      statusCode: 403,
    });
    persistTenantDiscordConnectionSettingsMock.mockResolvedValueOnce({
      ...buildTenantConnection(),
      summary: {
        ...buildTenantConnection().summary,
        installReady: false,
        installError: "Discord app is not installed in that server or cannot read its channels (403).",
      },
    });

    const { GET } = await import("@/app/api/accelerator/discord-agent/guilds/[guildId]/channels/route");
    const response = await GET(
      new NextRequest("http://lvh.me:3000/api/accelerator/discord-agent/guilds/guild-1/channels"),
      { params: Promise.resolve({ guildId: "guild-1" }) },
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      installReady: false,
      installError: "Discord app is not installed in that server or cannot read its channels (403).",
      installUrl: "https://discord.com/oauth2/authorize?client_id=app-1&scope=bot",
      guild: {
        id: "guild-1",
        name: "BFN Founder Agent Test",
      },
    });
    expect(persistTenantDiscordConnectionSettingsMock).toHaveBeenCalled();
  });
});
