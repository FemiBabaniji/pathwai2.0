import type { SupabaseClient } from "@supabase/supabase-js";
import { isNonArrayRecord } from "@/lib/shared/type-guards";
import type { EngagementRoomVisibility } from "@/types/engagement";
import {
  buildHybridLiveBlocksByRoomId,
  buildPublishedBlocksByRoomId,
  mergePublishedRoomWithLiveBlocks,
  PUBLISHED_PORTAL_BLOCK_SELECT,
} from "./published-room-snapshot-helpers";

export type PublishedPortalBlockSnapshot = {
  id: string;
  roomId: string;
  blockType: string;
  content?: string | null;
  storagePath?: string | null;
  caption?: string | null;
  metadata?: Record<string, unknown>;
  orderIndex: number;
  createdBy?: string | null;
  createdAt: string;
  updatedAt?: string | null;
};

export type PublishedPortalRoomSnapshot = {
  id: string;
  engagementId: string;
  key: string;
  label: string;
  type: string;
  visibility: EngagementRoomVisibility;
  prompt?: string | null;
  required: boolean;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
  blocks: PublishedPortalBlockSnapshot[];
};

function readOptionalString(value: unknown) {
  return typeof value === "string" ? value : null;
}

function normalizePublishedPortalBlockSnapshot(value: unknown): PublishedPortalBlockSnapshot | null {
  if (!isNonArrayRecord(value)) return null;
  if (typeof value.id !== "string" || typeof value.roomId !== "string" || typeof value.blockType !== "string") {
    return null;
  }

  return {
    id: value.id,
    roomId: value.roomId,
    blockType: value.blockType,
    content: readOptionalString(value.content),
    storagePath: readOptionalString(value.storagePath),
    caption: readOptionalString(value.caption),
    metadata: isNonArrayRecord(value.metadata) ? value.metadata : {},
    orderIndex: typeof value.orderIndex === "number" ? value.orderIndex : 0,
    createdBy: readOptionalString(value.createdBy),
    createdAt: typeof value.createdAt === "string" ? value.createdAt : new Date(0).toISOString(),
    updatedAt: readOptionalString(value.updatedAt),
  };
}

function normalizeVisibility(value: unknown): EngagementRoomVisibility {
  return value === "client_edit" ? "client_edit" : value === "client_view" ? "client_view" : "client_view";
}

export function normalizePublishedPortalRoomSnapshots(value: unknown): PublishedPortalRoomSnapshot[] | null {
  if (!Array.isArray(value)) return null;

  const snapshots: PublishedPortalRoomSnapshot[] = [];

  for (const room of value) {
    if (!isNonArrayRecord(room)) continue;
    if (
      typeof room.id !== "string"
      || typeof room.engagementId !== "string"
      || typeof room.key !== "string"
      || typeof room.label !== "string"
      || typeof room.type !== "string"
    ) {
      continue;
    }

    const blocks = Array.isArray(room.blocks)
      ? room.blocks.reduce<PublishedPortalBlockSnapshot[]>((accumulator, block) => {
          const normalizedBlock = normalizePublishedPortalBlockSnapshot(block);
          if (normalizedBlock) {
            accumulator.push(normalizedBlock);
          }
          return accumulator;
        }, [])
      : [];

    snapshots.push({
      id: room.id,
      engagementId: room.engagementId,
      key: room.key,
      label: room.label,
      type: room.type,
      visibility: normalizeVisibility(room.visibility),
      prompt: readOptionalString(room.prompt),
      required: typeof room.required === "boolean" ? room.required : false,
      orderIndex: typeof room.orderIndex === "number" ? room.orderIndex : 0,
      createdAt: typeof room.createdAt === "string" ? room.createdAt : new Date(0).toISOString(),
      updatedAt: typeof room.updatedAt === "string" ? room.updatedAt : new Date(0).toISOString(),
      blocks,
    });
  }

  return snapshots;
}

export async function buildPublishedPortalRoomSnapshots(
  supabase: SupabaseClient,
  engagementId: string,
): Promise<PublishedPortalRoomSnapshot[]> {
  const { data: rooms, error: roomsError } = await supabase
    .from("engagement_rooms")
    .select("*")
    .eq("engagement_id", engagementId)
    .in("visibility", ["client_view", "client_edit"])
    .order("order_index", { ascending: true });

  if (roomsError) {
    throw new Error(`Failed to fetch client-visible rooms: ${roomsError.message}`);
  }

  const roomIds = (rooms ?? []).map((room) => room.id);
  let blocksByRoomId: Record<string, PublishedPortalBlockSnapshot[]> = {};

  if (roomIds.length > 0) {
    const { data: blocks, error: blocksError } = await supabase
      .from("engagement_blocks")
      .select(PUBLISHED_PORTAL_BLOCK_SELECT)
      .in("room_id", roomIds)
      .is("archived_at", null)
      .order("order_index", { ascending: true });

    if (blocksError) {
      throw new Error(`Failed to snapshot room blocks: ${blocksError.message}`);
    }

    blocksByRoomId = buildPublishedBlocksByRoomId(blocks ?? []);
  }

  return (rooms ?? []).map((room) => ({
    id: room.id,
    engagementId: room.engagement_id,
    key: room.key,
    label: room.label,
    type: room.room_type,
    visibility: normalizeVisibility(room.visibility),
    prompt: room.prompt,
    required: Boolean(room.required),
    orderIndex: room.order_index,
    createdAt: room.created_at,
    updatedAt: room.updated_at,
    blocks: blocksByRoomId[room.id] ?? [],
  }));
}

export async function resolveHybridPublishedPortalRooms(
  supabase: SupabaseClient,
  portalState: unknown,
): Promise<PublishedPortalRoomSnapshot[] | null> {
  const publishedRooms = normalizePublishedPortalRoomSnapshots(
    isNonArrayRecord(portalState) ? portalState.publishedClientRooms : null,
  );

  if (!publishedRooms) {
    return null;
  }

  const publishedAt = isNonArrayRecord(portalState) && typeof portalState.publishedAt === "string"
    ? portalState.publishedAt
    : null;

  if (!publishedAt) {
    return publishedRooms;
  }

  const customerVisibleRoomIds = publishedRooms
    .filter((room) => room.visibility === "client_edit" || room.visibility === "client_view")
    .map((room) => room.id);

  if (customerVisibleRoomIds.length === 0) {
    return publishedRooms;
  }

  const { data: liveBlocks, error: liveBlocksError } = await supabase
    .from("engagement_blocks")
    .select(PUBLISHED_PORTAL_BLOCK_SELECT)
    .in("room_id", customerVisibleRoomIds)
    .is("archived_at", null)
    .gt("created_at", publishedAt)
    .order("order_index", { ascending: true })
    .order("created_at", { ascending: true });

  if (liveBlocksError) {
    throw new Error(`Failed to load live client room blocks: ${liveBlocksError.message}`);
  }

  const liveBlocksByRoomId = buildHybridLiveBlocksByRoomId(liveBlocks ?? []);

  return publishedRooms.map((room) => {
    if (room.visibility !== "client_edit" && room.visibility !== "client_view") {
      return room;
    }

    const existingBlockIds = new Set(room.blocks.map((block) => block.id));
    const liveBlocksForRoom = (liveBlocksByRoomId[room.id] ?? []).filter((block) => !existingBlockIds.has(block.id));

    if (liveBlocksForRoom.length === 0) {
      return room;
    }

    return mergePublishedRoomWithLiveBlocks(room, liveBlocksForRoom);
  });
}
