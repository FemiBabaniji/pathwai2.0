import { describe, expect, it } from "vitest";
import { resolveHybridPublishedPortalRooms } from "@/lib/portal/published-room-snapshot";

function createDb(liveBlocks: Array<Record<string, unknown>>) {
  return {
    from(table: string) {
      if (table !== "engagement_blocks") {
        throw new Error(`Unexpected table: ${table}`);
      }

      const builder = {
        select() {
          return builder;
        },
        in() {
          return builder;
        },
        is() {
          return builder;
        },
        gt() {
          return builder;
        },
        order() {
          return builder;
        },
        then(resolve: (value: { data: Array<Record<string, unknown>>; error: null }) => void) {
          resolve({ data: liveBlocks, error: null });
        },
      };

      return builder;
    },
  };
}

describe("resolveHybridPublishedPortalRooms", () => {
  it("merges customer-visible live operator follow-ups and generated packages without exposing internal notes", async () => {
    const rooms = await resolveHybridPublishedPortalRooms(
      createDb([
        {
          id: "package-1",
          room_id: "room-1",
          block_type: "file",
          content: null,
          storage_path: "engagements/eng-1/documents/proposal.pdf",
          caption: "Proposal package",
          metadata: {
            portalActorType: "operator",
            portalSource: "generated_package",
          },
          order_index: 1,
          created_by: "user-1",
          created_at: "2026-04-28T09:00:00.000Z",
          updated_at: "2026-04-28T09:00:00.000Z",
        },
        {
          id: "follow-up-1",
          room_id: "room-1",
          block_type: "text",
          content: "Please confirm the cleaning cadence you want included in the agreement.",
          storage_path: null,
          caption: "Cleaning cadence",
          metadata: {
            portalActorType: "operator",
            portalSource: "operator_followup",
            customerVisible: true,
            replyRequested: true,
          },
          order_index: 2,
          created_by: "user-1",
          created_at: "2026-04-28T10:00:00.000Z",
          updated_at: "2026-04-28T10:00:00.000Z",
        },
        {
          id: "internal-1",
          room_id: "room-1",
          block_type: "text",
          content: "Internal operator note",
          storage_path: null,
          caption: "Internal note",
          metadata: {
            portalActorType: "operator",
            portalSource: "internal_note",
          },
          order_index: 3,
          created_by: "user-1",
          created_at: "2026-04-28T11:00:00.000Z",
          updated_at: "2026-04-28T11:00:00.000Z",
        },
      ]) as never,
      {
        publishedAt: "2026-04-28T08:00:00.000Z",
        publishedClientRooms: [
          {
            id: "room-1",
            engagementId: "eng-1",
            key: "scope",
            label: "Scope",
            type: "workspace",
            visibility: "client_edit",
            required: false,
            orderIndex: 0,
            createdAt: "2026-04-28T07:30:00.000Z",
            updatedAt: "2026-04-28T07:30:00.000Z",
            blocks: [
              {
                id: "published-1",
                roomId: "room-1",
                blockType: "text",
                content: "Published room snapshot",
                orderIndex: 0,
                createdAt: "2026-04-28T07:30:00.000Z",
              },
            ],
          },
        ],
      },
    );

    expect(rooms).toHaveLength(1);
    expect(rooms?.[0]?.blocks.map((block) => block.id)).toEqual([
      "published-1",
      "package-1",
      "follow-up-1",
    ]);
  });
});
