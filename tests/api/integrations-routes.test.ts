import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const requireAuthMock = vi.fn();
const syncIntegrationMock = vi.fn();
const getValidCredentialsMock = vi.fn();
const fetchNotionSyncItemsMock = vi.fn();
const disconnectAccountMock = vi.fn();
const removeIntegrationTriggersMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireAuth: requireAuthMock,
}));

vi.mock("@/lib/integrations/sync", () => ({
  syncIntegration: syncIntegrationMock,
}));

vi.mock("@/lib/integrations/token-refresh", () => ({
  getValidCredentials: getValidCredentialsMock,
}));

vi.mock("@/lib/integrations/notion", () => ({
  fetchNotionSyncItems: fetchNotionSyncItemsMock,
}));

vi.mock("@/lib/composio/client", () => ({
  disconnectAccount: disconnectAccountMock,
  removeIntegrationTriggers: removeIntegrationTriggersMock,
}));

describe("integration API routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("lists integrations for an engagement", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: [{
            id: "int-1",
            integration_type: "notion",
            is_enabled: true,
            auto_ingest: false,
            client_domains: [],
            settings: { connectionStatus: "connected" },
            last_sync_at: "2026-03-13T10:00:00.000Z",
            created_at: "2026-03-13T10:00:00.000Z",
          }],
        };
      }
      return { data: null };
    });

    requireAuthMock.mockResolvedValue({ success: true, context: { supabase, user: { id: "user-1" } } });
    const { GET } = await import("@/app/api/engagements/[id]/integrations/route");

    const response = await GET(new NextRequest("http://localhost/api/engagements/eng-1/integrations"), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      integrations: [
        expect.objectContaining({ id: "int-1", type: "notion" }),
      ],
    });
  });

  it("creates a notion integration", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagement_integrations" && state.action === "select") {
        return { data: null, error: { message: "not found" } };
      }
      if (state.table === "engagement_integrations" && state.action === "insert") {
        return {
          data: {
            id: "int-2",
            integration_type: "notion",
            is_enabled: true,
            auto_ingest: false,
            client_domains: [],
            settings: {},
            created_at: "2026-03-13T10:00:00.000Z",
          },
        };
      }
      return { data: null };
    });

    requireAuthMock.mockResolvedValue({ success: true, context: { supabase, user: { id: "user-1" } } });
    const { POST } = await import("@/app/api/engagements/[id]/integrations/route");

    const response = await POST(new NextRequest("http://localhost/api/engagements/eng-1/integrations", {
      method: "POST",
      body: JSON.stringify({ type: "notion", isEnabled: true, autoIngest: false, settings: {} }),
    }), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      integration: expect.objectContaining({ type: "notion" }),
    });
  });

  it("returns notion sources for a connected notion integration", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: {
            id: "int-notion",
            integration_type: "notion",
            credentials: "encrypted",
            settings: {},
          },
        };
      }
      return { data: null };
    });

    requireAuthMock.mockResolvedValue({ success: true, context: { supabase, user: { id: "user-1" } } });
    getValidCredentialsMock.mockResolvedValue({ success: true, credentials: { accessToken: "token" } });
    fetchNotionSyncItemsMock.mockResolvedValue([
      { id: "page-1", objectType: "page", title: "Client page", url: "https://notion.so/page-1", lastEditedTime: "2026-03-13" },
    ]);

    const { GET } = await import("@/app/api/engagements/[id]/integrations/[integrationId]/sources/route");
    const response = await GET(new NextRequest("http://localhost/api/engagements/eng-1/integrations/int-notion/sources"), {
      params: Promise.resolve({ id: "eng-1", integrationId: "int-notion" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      sources: [expect.objectContaining({ id: "page-1", title: "Client page" })],
    });
  });

  it("runs a sync for a connected integration", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: {
            id: "int-1",
            engagement_id: "eng-1",
            is_enabled: true,
            settings: { connectionStatus: "connected" },
          },
        };
      }
      return { data: null };
    });

    requireAuthMock.mockResolvedValue({ success: true, context: { supabase, user: { id: "user-1" } } });
    syncIntegrationMock.mockResolvedValue({
      success: true,
      itemsFound: 2,
      itemsQueued: 1,
      itemsAutoIngested: 1,
      errors: [],
      syncedAt: "2026-03-13T10:00:00.000Z",
    });

    const { POST } = await import("@/app/api/engagements/[id]/integrations/[integrationId]/sync/route");
    const response = await POST(new NextRequest("http://localhost/api/engagements/eng-1/integrations/int-1/sync", { method: "POST" }), {
      params: Promise.resolve({ id: "eng-1", integrationId: "int-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      sync: expect.objectContaining({ itemsFound: 2, itemsQueued: 1 }),
    });
  });

  it("disconnects an integration and clears local state", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: {
            id: "int-1",
            integration_type: "gmail",
            settings: { composioAccountId: "comp-1" },
            credentials: null,
          },
        };
      }
      if (state.table === "integration_triggers" && state.action === "select") {
        return { data: [{ trigger_id: "trigger-1" }] };
      }
      if (state.table === "engagement_integrations" && state.action === "update") {
        return { data: {} };
      }
      if (state.table === "integration_triggers" && state.action === "delete") {
        return { data: {} };
      }
      return { data: null };
    });
    supabase.rpc = vi.fn().mockResolvedValue({ data: null, error: null });

    requireAuthMock.mockResolvedValue({ success: true, context: { supabase, user: { id: "user-1" } } });

    const { POST } = await import("@/app/api/engagements/[id]/integrations/[integrationId]/disconnect/route");
    const response = await POST(new NextRequest("http://localhost/api/engagements/eng-1/integrations/int-1/disconnect", { method: "POST" }), {
      params: Promise.resolve({ id: "eng-1", integrationId: "int-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ success: true });
    expect(disconnectAccountMock).toHaveBeenCalledWith("comp-1");
    expect(removeIntegrationTriggersMock).toHaveBeenCalledWith(["trigger-1"]);
  });
});
