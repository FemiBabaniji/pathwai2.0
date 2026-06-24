import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const requireAuthMock = vi.fn();
const approveQueueItemMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireAuth: requireAuthMock,
}));

vi.mock("@/lib/engagement/ingestion", async () => {
  const actual = await vi.importActual<typeof import("@/lib/engagement/ingestion")>("@/lib/engagement/ingestion");
  return {
    ...actual,
    approveQueueItem: approveQueueItemMock,
  };
});

describe("ingestion item route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("approves an ingestion item and creates a canonical block", async () => {
    const supabase = createSupabaseMock((state) => {
      void state;
      return { data: null };
    });
    requireAuthMock.mockResolvedValue({ success: true, context: { supabase, user: { id: "user-1" } } });
    approveQueueItemMock.mockResolvedValue({
      success: true,
      item: {
        id: "item-1",
        status: "approved",
        processed_at: "2026-03-13T10:00:00.000Z",
      },
      block: {
        id: "block-1",
        room_id: "room-1",
        block_type: "decision",
        content: "Premium positioning approved",
        order_index: 3,
        metadata: {
          source: "document",
          sourceId: "page-1",
        },
      },
      roomKey: "scope",
    });

    const { PATCH } = await import("@/app/api/engagements/[id]/ingestion/[itemId]/route");
    const response = await PATCH(new NextRequest("http://localhost/api/engagements/eng-1/ingestion/item-1", {
      method: "PATCH",
      body: JSON.stringify({ status: "approved" }),
    }), {
      params: Promise.resolve({ id: "eng-1", itemId: "item-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      item: expect.objectContaining({ id: "item-1", status: "approved" }),
    });
    expect(approveQueueItemMock).toHaveBeenCalledWith(supabase, expect.objectContaining({
      engagementId: "eng-1",
      itemId: "item-1",
      actor: { type: "user", id: "user-1" },
    }));
  });
});
