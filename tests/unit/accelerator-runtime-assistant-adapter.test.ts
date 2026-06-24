import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  resolveAcceleratorDiscordAgentConfigMock,
  runAcceleratorPortfolioAssistantMock,
} = vi.hoisted(() => ({
  resolveAcceleratorDiscordAgentConfigMock: vi.fn(),
  runAcceleratorPortfolioAssistantMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/assistant/portfolio-assistant", () => ({
  buildAcceleratorPortfolioPacketContext: vi.fn(),
  readAcceleratorPortfolioAssistantMessages: vi.fn(),
  runAcceleratorPortfolioAssistant: runAcceleratorPortfolioAssistantMock,
}));

vi.mock("@/lib/accelerator/discord-agent/schema", () => ({
  resolveAcceleratorDiscordAgentConfig: resolveAcceleratorDiscordAgentConfigMock,
}));

describe("accelerator runtime assistant adapter", () => {
  const originalOpenAiKey = process.env.OPENAI_API_KEY;
  const originalAnthropicKey = process.env.ANTHROPIC_API_KEY;

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.OPENAI_API_KEY = "test-openai-key";
    process.env.ANTHROPIC_API_KEY = "";
    resolveAcceleratorDiscordAgentConfigMock.mockReturnValue({
      enabled: true,
      replyMode: "threaded",
      channelIds: ["channel-1", "channel-2"],
      capabilities: ["network_directory"],
    });
    runAcceleratorPortfolioAssistantMock.mockResolvedValue({
      answer: "Use the traction report.",
      provider: "openai",
      model: "gpt-4o-mini",
      memberSuggestionMessage: null,
      memberSuggestions: [],
      memberSuggestionStatus: "not_requested",
      sourceContextIncluded: false,
      sourcesUsed: [],
      connectionSuggestionCount: 0,
      connectionSuggestions: [],
    });
  });

  afterEach(() => {
    process.env.OPENAI_API_KEY = originalOpenAiKey;
    process.env.ANTHROPIC_API_KEY = originalAnthropicKey;
  });

  it("adds runtime discord metadata before delegating to the accelerator assistant", async () => {
    const { runAcceleratorPortalRuntimeAssistant } = await import("@/lib/portal-ai/runtime/accelerator/assistant");

    await runAcceleratorPortalRuntimeAssistant({
      request: new Request("http://localhost"),
      tenantId: "tenant-1",
      fromSlug: "sora-health",
      dataPack: {} as never,
      messages: [{ role: "user", content: "What proof should I use?" }],
      purpose: "portal_live_assistant",
      metadata: {
        route: "/api/t/portal/[slug]/assistant",
      },
      publishedSnapshot: { runtime: "accelerator" },
    });

    expect(resolveAcceleratorDiscordAgentConfigMock).toHaveBeenCalledWith({ runtime: "accelerator" });
    expect(runAcceleratorPortfolioAssistantMock).toHaveBeenCalledWith(expect.objectContaining({
      metadata: expect.objectContaining({
        route: "/api/t/portal/[slug]/assistant",
        discordAgent: {
          enabled: true,
          replyMode: "threaded",
          allowedChannelCount: 2,
          capabilities: ["network_directory"],
        },
      }),
    }));
  });

  it("throws a runtime 503 when no AI provider is configured", async () => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;

    const { runAcceleratorPortalRuntimeAssistant } = await import("@/lib/portal-ai/runtime/accelerator/assistant");

    await expect(runAcceleratorPortalRuntimeAssistant({
      request: new Request("http://localhost"),
      tenantId: "tenant-1",
      fromSlug: "sora-health",
      dataPack: {} as never,
      messages: [{ role: "user", content: "Hello" }],
      purpose: "portal_live_assistant",
    })).rejects.toMatchObject({
      name: "PortalRuntimeAssistantError",
      code: "assistant_not_configured",
      status: 503,
    });
  });
});
