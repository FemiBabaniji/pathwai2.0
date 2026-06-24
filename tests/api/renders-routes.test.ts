import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const requireAuthMock = vi.fn();
const computeRenderMock = vi.fn();
const generateShareTokenMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireAuth: requireAuthMock,
}));

vi.mock("@/lib/render/service", () => ({
  computeRender: computeRenderMock,
  generateShareToken: generateShareTokenMock,
}));

describe("render API routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("lists renders for an owned engagement", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return { data: { id: "eng-1", owner_id: "user-1" } };
      }

      if (state.table === "engagement_renders" && state.action === "select") {
        return {
          data: [{
            id: "render-1",
            engagement_id: "eng-1",
            name: "Board Summary",
            intent: "board_summary",
            room_selections: [{ roomKey: "scope" }],
            render_config: { intent: "board_summary", showFeaturedOnly: true },
            share_token: null,
            shared_at: null,
            created_at: "2026-03-13T10:00:00.000Z",
            updated_at: "2026-03-13T11:00:00.000Z",
          }],
        };
      }

      return { data: null };
    });

    requireAuthMock.mockResolvedValue({ success: true, context: { supabase, user: { id: "user-1" } } });

    const { GET } = await import("@/app/api/engagements/[id]/renders/route");
    const response = await GET(new NextRequest("http://localhost/api/engagements/eng-1/renders"), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      renders: [expect.objectContaining({ id: "render-1", intent: "board_summary" })],
    });
  });

  it("creates a render and logs a render_created event", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return { data: { id: "eng-1", owner_id: "user-1" } };
      }

      if (state.table === "engagement_renders" && state.action === "insert") {
        return {
          data: {
            id: "render-2",
            engagement_id: "eng-1",
            name: "Proposal",
            intent: "custom",
            room_selections: [{ roomKey: "scope" }],
            render_config: { intent: "custom", showFeaturedOnly: false },
            created_at: "2026-03-13T10:00:00.000Z",
            updated_at: "2026-03-13T10:00:00.000Z",
          },
        };
      }

      return { data: null };
    });
    supabase.rpc = vi.fn().mockResolvedValue({ data: null, error: null });

    requireAuthMock.mockResolvedValue({ success: true, context: { supabase, user: { id: "user-1" } } });

    const { POST } = await import("@/app/api/engagements/[id]/renders/route");
    const response = await POST(new NextRequest("http://localhost/api/engagements/eng-1/renders", {
      method: "POST",
      body: JSON.stringify({
        name: "Proposal",
        intent: "custom",
        roomSelections: [{ roomKey: "scope" }],
        renderConfig: { intent: "custom", showFeaturedOnly: false },
      }),
    }), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      render: expect.objectContaining({ id: "render-2", name: "Proposal" }),
    });

    expect(supabase.rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_event_type: "render_created",
    }));
  });

  it("computes a render using rooms and participant data", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagement_renders" && state.action === "select") {
        return {
          data: {
            id: "render-1",
            engagement_id: "eng-1",
            name: "Board Summary",
            intent: "board_summary",
            room_selections: [{ roomKey: "scope", included: true }],
            render_config: { intent: "board_summary", showFeaturedOnly: true },
            share_token: null,
            shared_at: null,
            created_at: "2026-03-13T10:00:00.000Z",
            updated_at: "2026-03-13T10:00:00.000Z",
          },
        };
      }

      if (state.table === "engagements" && state.action === "select") {
        return { data: { owner_id: "user-1", name: "ACME Strategy", client_name: "ACME" } };
      }

      if (state.table === "engagement_rooms" && state.action === "select") {
        return {
          data: [{
            id: "room-1",
            key: "scope",
            label: "Scope",
            visibility: "shared",
            order_index: 0,
          }],
        };
      }

      if (state.table === "engagement_blocks" && state.action === "select") {
        return {
          data: [{
            id: "block-1",
            room_id: "room-1",
            block_type: "text",
            title: null,
            content: "Scope approved",
            preview_text: "Scope approved",
            source_mode: "manual",
            caption: null,
            metadata: {},
            featured: true,
            mask_annotations: [],
            order_index: 0,
            current_revision_id: "rev-1",
          }],
        };
      }

      if (state.table === "engagement_block_revisions" && state.action === "select") {
        return {
          data: [{
            id: "rev-1",
            plain_text: "Scope approved",
          }],
        };
      }

      if (state.table === "render_builds" && state.action === "insert") {
        return {
          data: {
            id: "build-1",
            render_id: "render-1",
            build_number: 1,
            template_version: 1,
            status: "fresh",
            output_json: { title: "Board Summary", sections: [] },
            output_html: null,
            based_on_revision_set_hash: "hash",
            created_at: "2026-03-13T10:00:00.000Z",
            completed_at: "2026-03-13T10:00:00.000Z",
          },
        };
      }

      if (state.table === "engagement_participants" && state.action === "select") {
        return { data: [{ name: "Jane Doe" }] };
      }

      return { data: null };
    });

    requireAuthMock.mockResolvedValue({ success: true, context: { supabase, user: { id: "user-1" } } });
    computeRenderMock.mockReturnValue({
      render: { intent: "board_summary" },
      title: "Board Summary",
      sections: [],
    });

    const { GET } = await import("@/app/api/engagements/[id]/renders/[renderId]/route");
    const response = await GET(new NextRequest("http://localhost/api/engagements/eng-1/renders/render-1"), {
      params: Promise.resolve({ id: "eng-1", renderId: "render-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      computed: {
        render: { intent: "board_summary" },
        title: "Board Summary",
        sections: [],
      },
      build: expect.objectContaining({ id: "build-1", status: "fresh" }),
    });
    expect(computeRenderMock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "render-1",
        intent: "board_summary",
        roomSelections: [{ roomKey: "scope", included: true }],
      }),
      [expect.objectContaining({ key: "scope" })],
      expect.objectContaining({ clientName: "ACME", participantNames: ["Jane Doe"] }),
      true,
    );
  });

  it("shares a render and persists the share token", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return { data: { id: "eng-1", owner_id: "user-1" } };
      }

      if (state.table === "engagement_renders" && state.action === "select") {
        return {
          data: {
            id: "render-1",
            engagement_id: "eng-1",
            name: "Prospect Mode",
            share_token: null,
            intent: "prospect_mode",
            room_selections: [],
            render_config: { intent: "prospect_mode", showFeaturedOnly: false, publicationState: "draft" },
            mode: "live",
            status: "stale",
            current_build_id: null,
            published_build_id: null,
          },
        };
      }

      if (state.table === "engagement_rooms" && state.action === "select") {
        return { data: [] };
      }

      if (state.table === "render_builds" && state.action === "insert") {
        return {
          data: {
            id: "build-2",
            render_id: "render-1",
            build_number: 1,
            template_version: 1,
            status: "fresh",
            output_json: { title: "Prospect Mode", sections: [] },
            output_html: null,
            based_on_revision_set_hash: "hash",
            created_at: "2026-03-13T10:00:00.000Z",
            completed_at: "2026-03-13T10:00:00.000Z",
          },
        };
      }

      if (state.table === "engagement_renders" && state.action === "update") {
        return {
          data: {
            id: "render-1",
            engagement_id: "eng-1",
            name: "Prospect Mode",
            intent: "prospect_mode",
            room_selections: [],
            render_config: { intent: "prospect_mode", showFeaturedOnly: false, publicationState: "published" },
            share_token: "share-123",
            shared_at: "2026-03-13T10:00:00.000Z",
            updated_at: "2026-03-13T10:01:00.000Z",
            published_build_id: "build-2",
          },
        };
      }

      return { data: null };
    });
    supabase.rpc = vi.fn().mockResolvedValue({ data: null, error: null });

    requireAuthMock.mockResolvedValue({ success: true, context: { supabase, user: { id: "user-1" } } });
    generateShareTokenMock.mockReturnValue("share-123");

    const { PATCH } = await import("@/app/api/engagements/[id]/renders/[renderId]/route");
    const response = await PATCH(new NextRequest("http://localhost/api/engagements/eng-1/renders/render-1", {
      method: "PATCH",
      body: JSON.stringify({ share: true, audienceType: "prospect" }),
    }), {
      params: Promise.resolve({ id: "eng-1", renderId: "render-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      render: expect.objectContaining({ shareToken: "share-123" }),
    });
    expect(supabase.rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_event_type: "render_shared",
    }));
  });
});
