import { isNonArrayRecord } from "@/lib/shared/type-guards";
import type { PublishedPortalBlockSnapshot, PublishedPortalRoomSnapshot } from "./published-room-snapshot";

export const PUBLISHED_PORTAL_BLOCK_SELECT = "id, room_id, block_type, content, storage_path, caption, metadata, order_index, created_by, created_at, updated_at";

function isCustomerVisibleLiveBlockMetadata(metadata: unknown) {
  if (!isNonArrayRecord(metadata)) return false;

  const portalActorType = typeof metadata.portalActorType === "string" ? metadata.portalActorType : null;
  const submittedBy = typeof metadata.submittedBy === "string" ? metadata.submittedBy : null;
  const uploadedBy = typeof metadata.uploadedBy === "string" ? metadata.uploadedBy : null;
  const portalSource = typeof metadata.portalSource === "string" ? metadata.portalSource : null;
  const customerVisible = metadata.customerVisible === true;

  if (portalActorType === "client" || submittedBy === "client" || uploadedBy === "client") {
    return true;
  }

  return portalActorType === "operator" && (
    customerVisible
    || portalSource === "generated_package"
    || portalSource === "operator_followup"
    || portalSource === "operator_note"
    || portalSource === "file_review"
  );
}

function compareSnapshotBlocks(left: PublishedPortalBlockSnapshot, right: PublishedPortalBlockSnapshot) {
  if (left.orderIndex !== right.orderIndex) {
    return left.orderIndex - right.orderIndex;
  }

  const leftCreatedAt = new Date(left.createdAt).getTime();
  const rightCreatedAt = new Date(right.createdAt).getTime();
  if (Number.isFinite(leftCreatedAt) && Number.isFinite(rightCreatedAt) && leftCreatedAt !== rightCreatedAt) {
    return leftCreatedAt - rightCreatedAt;
  }

  return left.id.localeCompare(right.id);
}

function buildPublishedPortalBlockSnapshot(block: {
  id: string;
  room_id: string;
  block_type: string;
  content?: string | null;
  storage_path?: string | null;
  caption?: string | null;
  metadata?: unknown;
  order_index: number;
  created_by?: string | null;
  created_at: string;
  updated_at?: string | null;
}): PublishedPortalBlockSnapshot {
  return {
    id: block.id,
    roomId: block.room_id,
    blockType: block.block_type,
    content: block.content,
    storagePath: block.storage_path,
    caption: block.caption,
    metadata: isNonArrayRecord(block.metadata) ? block.metadata : {},
    orderIndex: block.order_index,
    createdBy: typeof block.created_by === "string" ? block.created_by : null,
    createdAt: block.created_at,
    updatedAt: block.updated_at,
  };
}

export function buildPublishedBlocksByRoomId(blocks: Array<{
  id: string;
  room_id: string;
  block_type: string;
  content?: string | null;
  storage_path?: string | null;
  caption?: string | null;
  metadata?: unknown;
  order_index: number;
  created_by?: string | null;
  created_at: string;
  updated_at?: string | null;
}>): Record<string, PublishedPortalBlockSnapshot[]> {
  return blocks.reduce<Record<string, PublishedPortalBlockSnapshot[]>>((accumulator, block) => {
    if (!accumulator[block.room_id]) accumulator[block.room_id] = [];
    accumulator[block.room_id].push(buildPublishedPortalBlockSnapshot(block));
    return accumulator;
  }, {});
}

export function buildHybridLiveBlocksByRoomId(blocks: Array<{
  id: string;
  room_id: string;
  block_type: string;
  content?: string | null;
  storage_path?: string | null;
  caption?: string | null;
  metadata?: unknown;
  order_index: number;
  created_by?: string | null;
  created_at: string;
  updated_at?: string | null;
}>): Record<string, PublishedPortalBlockSnapshot[]> {
  return blocks.reduce<Record<string, PublishedPortalBlockSnapshot[]>>((accumulator, block) => {
    if (!isCustomerVisibleLiveBlockMetadata(block.metadata)) {
      return accumulator;
    }

    if (!accumulator[block.room_id]) {
      accumulator[block.room_id] = [];
    }

    accumulator[block.room_id].push(buildPublishedPortalBlockSnapshot(block));
    return accumulator;
  }, {});
}

export function mergePublishedRoomWithLiveBlocks(room: PublishedPortalRoomSnapshot, liveBlocksForRoom: PublishedPortalBlockSnapshot[]): PublishedPortalRoomSnapshot {
  if (liveBlocksForRoom.length === 0) {
    return room;
  }

  const mergedBlocks = [...room.blocks, ...liveBlocksForRoom].sort(compareSnapshotBlocks);
  const mergedUpdatedAt = mergedBlocks.reduce((latest, block) => {
    const candidate = block.updatedAt ?? block.createdAt;
    if (!latest) return candidate;
    return new Date(candidate).getTime() > new Date(latest).getTime() ? candidate : latest;
  }, room.updatedAt);

  return {
    ...room,
    updatedAt: mergedUpdatedAt,
    blocks: mergedBlocks,
  };
}
