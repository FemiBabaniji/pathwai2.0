import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  loadImmigrationWorkspacePublicSnapshotMock,
  parseAcceleratorPublishedSnapshotMock,
  parseImmigrationWorkspacePublishedDescriptorMock,
  runAcceleratorPortalRuntimeAssistantMock,
  runImmigrationWorkspaceAssistantMock,
} = vi.hoisted(() => ({
  loadImmigrationWorkspacePublicSnapshotMock: vi.fn(),
  parseAcceleratorPublishedSnapshotMock: vi.fn(),
  parseImmigrationWorkspacePublishedDescriptorMock: vi.fn(),
  runAcceleratorPortalRuntimeAssistantMock: vi.fn(),
  runImmigrationWorkspaceAssistantMock: vi.fn(),
}));

vi.mock("@/lib/immigration/workspace/service", () => ({
  loadImmigrationWorkspacePublicSnapshot: loadImmigrationWorkspacePublicSnapshotMock,
}));

vi.mock("@/lib/immigration/workspace/published-snapshot", () => ({
  parseImmigrationWorkspacePublishedDescriptor: parseImmigrationWorkspacePublishedDescriptorMock,
}));

vi.mock("@/lib/immigration/assistant/workspace-assistant", () => ({
  runImmigrationWorkspaceAssistant: runImmigrationWorkspaceAssistantMock,
}));

vi.mock("@/lib/accelerator/published-snapshot", () => ({
  parseAcceleratorPublishedSnapshot: parseAcceleratorPublishedSnapshotMock,
}));

vi.mock("@/lib/portal-ai/runtime/accelerator/assistant", () => ({
  runAcceleratorPortalRuntimeAssistant: runAcceleratorPortalRuntimeAssistantMock,
}));

describe("immigration runtime assistant adapter", () => {
  const originalOpenAiKey = process.env.OPENAI_API_KEY;

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.OPENAI_API_KEY = "test-openai-key";
  });

  afterEach(() => {
    process.env.OPENAI_API_KEY = originalOpenAiKey;
  });

  it("uses the workspace assistant when the published snapshot is an immigration workspace", async () => {
    parseImmigrationWorkspacePublishedDescriptorMock.mockReturnValue({
      portalSummary: {
        portalName: "Global Bridge Immigration",
      },
    });
    loadImmigrationWorkspacePublicSnapshotMock.mockResolvedValue({
      portalSummary: {
        portalName: "Global Bridge Immigration",
      },
      template: {
        productConfig: {
          brandName: "Global Bridge",
        },
      },
      workspace: {
        matter: {
          displayName: "Priya Singh PR File",
        },
      },
    });
    runImmigrationWorkspaceAssistantMock.mockResolvedValue({
      answer: "Your intake is waiting on one request.",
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

    const { runImmigrationPortalRuntimeAssistant } = await import("@/lib/portal-ai/runtime/immigration/assistant");
    const db = {} as never;

    const result = await runImmigrationPortalRuntimeAssistant({
      request: new Request("http://localhost"),
      db,
      portalId: "portal-1",
      tenantId: "tenant-1",
      portalSlug: "priya-singh",
      publishedSnapshot: { runtime: "workspace" },
      messages: [{ role: "user", content: "What should I do next?" }],
    });

    expect(loadImmigrationWorkspacePublicSnapshotMock).toHaveBeenCalledWith({
      db,
      portalId: "portal-1",
    });
    expect(runImmigrationWorkspaceAssistantMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      portalLabel: "Global Bridge Immigration",
    }));
    expect(runAcceleratorPortalRuntimeAssistantMock).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      answer: "Your intake is waiting on one request.",
    });
  });

  it("falls back to the accelerator runtime adapter for legacy immigration snapshots", async () => {
    parseImmigrationWorkspacePublishedDescriptorMock.mockReturnValue(null);
    parseAcceleratorPublishedSnapshotMock.mockReturnValue({
      acceleratorDataPack: {
        founder: {
          name: "Legacy user",
        },
      },
    });
    runAcceleratorPortalRuntimeAssistantMock.mockResolvedValue({
      answer: "Legacy accelerator assistant response.",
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

    const { runImmigrationPortalRuntimeAssistant } = await import("@/lib/portal-ai/runtime/immigration/assistant");

    const result = await runImmigrationPortalRuntimeAssistant({
      request: new Request("http://localhost"),
      db: {} as never,
      portalId: "portal-legacy",
      tenantId: "tenant-1",
      tenantSlug: "global-bridge",
      portalSlug: "legacy-priya",
      token: "token-1",
      invite: "invite-1",
      publishedSnapshot: { runtime: "legacy" },
      messages: [{ role: "user", content: "Summarize my portal." }],
      metadata: {
        route: "/api/i/portal/[slug]/assistant",
        vertical: "immigration",
      },
    });

    expect(runImmigrationWorkspaceAssistantMock).not.toHaveBeenCalled();
    expect(runAcceleratorPortalRuntimeAssistantMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-legacy",
      tenantId: "tenant-1",
      tenantSlug: "global-bridge",
      fromSlug: "legacy-priya",
      accessPortalSlug: "legacy-priya",
      token: "token-1",
      invite: "invite-1",
      publishedSnapshot: { runtime: "legacy" },
    }));
    expect(result).toMatchObject({
      answer: "Legacy accelerator assistant response.",
    });
  });
});
