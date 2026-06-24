// ============================================================================
// Render Service
// Computes rendered output with masks, featured blocks, and intent-based filtering
// ============================================================================

import type {
  ComputedRender,
  ComputedRenderRoom,
  EngagementRender,
} from "@/types/render";
import { buildPitchDeck } from "@/lib/render/deck";
import { computeBlock, type BlockData } from "@/lib/render/service-blocks";

type RoomData = {
  id: string;
  key: string;
  label: string;
  blocks: BlockData[];
};

// Compute a full render
export function computeRender(
  render: EngagementRender,
  rooms: RoomData[],
  engagementData?: { clientName?: string; participantNames?: string[] },
  isOwner: boolean = false
): ComputedRender {
  const config = render.renderConfig;
  const includedRoomKeys = new Set(
    render.roomSelections
      .filter((s) => s.included)
      .map((s) => s.roomKey)
  );

  // Filter and order rooms based on sequence
  const filteredRooms = rooms.filter((r) => includedRoomKeys.has(r.key));
  if (config.sequence?.length) {
    const keyOrder = new Map(config.sequence.map((k, i) => [k, i]));
    filteredRooms.sort((a, b) => {
      const aOrder = keyOrder.get(a.key) ?? 999;
      const bOrder = keyOrder.get(b.key) ?? 999;
      return aOrder - bOrder;
    });
  }

  let totalBlocks = 0;
  let featuredBlocks = 0;
  let maskedFields = 0;

  const computedRooms: ComputedRenderRoom[] = filteredRooms.map((room) => {
    // Filter blocks based on showFeaturedOnly
    let blocks = room.blocks;
    if (config.showFeaturedOnly) {
      blocks = blocks.filter((b) => b.featured);
    }

    const computedBlocks = blocks.map((block) => {
      const computed = computeBlock(block, config, engagementData, isOwner);
      totalBlocks++;
      if (computed.featured) featuredBlocks++;
      maskedFields += computed.masksApplied.length;
      return computed;
    });

    const roomSelection = render.roomSelections.find((s) => s.roomKey === room.key);

    return {
      roomId: room.id,
      roomKey: room.key,
      label: room.label,
      blocks: computedBlocks,
      template: roomSelection?.template,
    };
  });

  const computed: ComputedRender = {
    render,
    rooms: computedRooms,
    metadata: {
      totalBlocks,
      featuredBlocks,
      maskedFields,
    },
  };

  if (render.intent === "pitch_deck") {
    computed.deck = buildPitchDeck(computed);
  }

  return computed;
}

// Generate a share token
export function generateShareToken(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";
  for (let i = 0; i < 12; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

// Get featured block for a room (null if none)
export function getFeaturedBlock(blocks: BlockData[]): BlockData | null {
  return blocks.find((b) => b.featured) || null;
}

// Validate only one featured block per room
export function validateFeaturedConstraint(
  roomBlocks: BlockData[],
  newFeaturedId: string
): { valid: boolean; previousFeaturedId?: string } {
  const currentFeatured = roomBlocks.find((b) => b.featured && b.id !== newFeaturedId);
  return {
    valid: true,
    previousFeaturedId: currentFeatured?.id,
  };
}
