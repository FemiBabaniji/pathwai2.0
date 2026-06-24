import { createHash } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { computeRender } from "@/lib/render/service";
import { computePitchDeckArtifacts } from "@/lib/render/deck-html";
import {
  createDefaultBlockDocument,
  deriveBlockPreviewText,
  type BlockAsset,
  type BlockDocument,
  type BlockSourceMode,
} from "@/lib/engagement/block-doc";
import { upsertBlockDraft } from "@/lib/engagement/drafts";
import { assertRenderTransition, type RenderBuildLifecycleState } from "@/lib/workflow/state-machines";
import type {
  ComputedRender,
  EngagementRender,
  MaskAnnotation,
  RenderConfig,
  RenderIntent,
  RenderRoomSelection,
} from "@/types/render";

type BlockRow = {
  id: string;
  room_id: string;
  block_type: string;
  title?: string | null;
  content?: string | null;
  preview_text?: string | null;
  editor_doc?: BlockDocument | null;
  source_mode?: BlockSourceMode | null;
  caption?: string | null;
  metadata?: Record<string, unknown> | null;
  featured?: boolean | null;
  mask_annotations?: MaskAnnotation[] | null;
  order_index: number;
  current_revision_id?: string | null;
  render_state_version?: number | null;
};

type RoomRow = {
  id: string;
  key: string;
  label: string;
  visibility?: string;
  order_index: number;
};

type ParticipantContext = {
  clientName?: string;
  participantNames?: string[];
};

type BuildableRender = {
  id: string;
  engagement_id: string;
  name: string;
  intent: RenderIntent;
  family_key?: string | null;
  version_number?: number | null;
  latest_in_family?: boolean | null;
  room_selections: RenderRoomSelection[];
  render_config: RenderConfig;
  share_token?: string | null;
  shared_at?: string | null;
  share_password?: string | null;
  created_at: string;
  updated_at: string;
  mode?: "live" | "frozen";
  status?: "fresh" | "stale" | "building" | "failed";
  stale_since?: string | null;
  current_build_id?: string | null;
  published_build_id?: string | null;
};

type RenderBuildRow = {
  id: string;
  render_id: string;
  build_number: number;
  template_version: number;
  status: "building" | "fresh" | "failed";
  output_json: ComputedRender;
  output_html?: string | null;
  based_on_revision_set_hash: string;
  created_at: string;
  completed_at?: string | null;
};

type RenderDependencyRow = {
  render_id: string;
  build_id: string;
  room_id: string | null;
  block_id: string;
  block_revision_id: string;
  dependency_role: "primary" | "supporting" | "featured";
};

type RevisionSource = {
  blockId: string;
  roomId: string;
  roomKey: string;
  roomLabel: string;
  revisionId: string;
  blockType: string;
  content: string;
  caption?: string | null;
  metadata?: Record<string, unknown> | null;
  featured: boolean;
  maskAnnotations?: MaskAnnotation[];
  orderIndex: number;
};

function mapRender(render: BuildableRender): EngagementRender {
  return {
    id: render.id,
    engagementId: render.engagement_id,
    name: render.name,
    intent: render.intent,
    familyKey: render.family_key ?? undefined,
    versionNumber: render.version_number ?? undefined,
    latestInFamily: render.latest_in_family ?? undefined,
    roomSelections: render.room_selections || [],
    renderConfig: render.render_config,
    shareToken: render.share_token ?? undefined,
    sharedAt: render.shared_at ?? undefined,
    sharePassword: render.share_password ?? undefined,
    createdAt: render.created_at,
    updatedAt: render.updated_at,
  };
}

function revisionSetHash(revisions: Array<{ blockId: string; revisionId: string }>) {
  const canonical = revisions
    .slice()
    .sort((a, b) => a.blockId.localeCompare(b.blockId))
    .map((entry) => `${entry.blockId}:${entry.revisionId}`)
    .join("|");
  return createHash("sha256").update(canonical).digest("hex");
}

function dependencyRoleForBlock(block: Pick<RevisionSource, "featured">): RenderDependencyRow["dependency_role"] {
  return block.featured ? "featured" : "primary";
}

function documentToNodes(document: BlockDocument | null | undefined) {
  const normalized = document?.nodes?.length ? document.nodes : createDefaultBlockDocument("").nodes;
  return normalized.map((node, index) => ({
    id: node.id,
    parent_node_id: null,
    node_type: node.type,
    rank: `${index + 1}`.padStart(6, "0"),
    text_content: node.text,
    props: {},
    asset_id: null,
    is_deleted: false,
    version: 1,
  }));
}

export async function checkpointBlockRevision(
  supabase: SupabaseClient,
  params: {
    engagementId: string;
    block: BlockRow;
    userId?: string | null;
    reason?: string;
    assets?: BlockAsset[];
    document?: BlockDocument;
  },
) {
  const { engagementId, block, userId, reason = "checkpoint", assets = [], document } = params;
  const draftDocument = document ?? block.editor_doc ?? createDefaultBlockDocument(block.content ?? "");

  const { draftId } = await upsertBlockDraft(supabase, {
    blockId: block.id,
    document: draftDocument,
    plainText: block.content ?? "",
    previewText: block.preview_text ?? deriveBlockPreviewText(block.title ?? null, block.content ?? null),
    userId,
    baseRevisionId: block.current_revision_id ?? null,
  });

  const draftNodes = documentToNodes(draftDocument);

  const { data: latestRevision } = await supabase
    .from("engagement_block_revisions")
    .select("revision_number")
    .eq("block_id", block.id)
    .order("revision_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  const revisionNumber = (latestRevision?.revision_number ?? 0) + 1;
  const { data: revision, error: revisionError } = await supabase
    .from("engagement_block_revisions")
    .insert({
      block_id: block.id,
      draft_id: draftId,
      revision_number: revisionNumber,
      reason,
      title: block.title ?? null,
      semantic_summary: block.preview_text ?? deriveBlockPreviewText(block.title ?? null, block.content ?? null),
      plain_text: block.content ?? "",
      preview_text: block.preview_text ?? deriveBlockPreviewText(block.title ?? null, block.content ?? null),
      source_mode: block.source_mode ?? "manual",
      created_by: userId ?? null,
    })
    .select("id")
    .single();

  if (revisionError || !revision) throw revisionError;

  if (draftNodes.length > 0) {
    const { error: revisionNodesError } = await supabase
      .from("engagement_block_revision_nodes")
      .insert(
        draftNodes.map((node) => ({
          revision_id: revision.id,
          source_node_id: node.id,
          parent_source_node_id: node.parent_node_id,
          node_type: node.node_type,
          rank: node.rank,
          text_content: node.text_content,
          props: node.props,
          asset_id: node.asset_id,
        })),
      );

    if (revisionNodesError) throw revisionNodesError;
  }

  if (assets.length > 0) {
    const { error: revisionAssetsError } = await supabase
      .from("engagement_block_revision_assets")
      .insert(
        assets.map((asset, index) => ({
          revision_id: revision.id,
          source_asset_id: asset.id,
          asset_type: asset.assetType,
          label: asset.label,
          url: asset.url ?? null,
          storage_path: asset.storagePath ?? null,
          mime_type: asset.mimeType ?? null,
          file_name: asset.fileName ?? null,
          file_size: asset.fileSize ?? null,
          metadata: asset.metadata ?? {},
          order_index: index,
        })),
      );

    if (revisionAssetsError) throw revisionAssetsError;
  }

  const { error: blockUpdateError } = await supabase
    .from("engagement_blocks")
    .update({
      current_draft_id: draftId,
      current_revision_id: revision.id,
      semantic_summary: block.preview_text ?? deriveBlockPreviewText(block.title ?? null, block.content ?? null),
      plain_text: block.content ?? "",
      asset_count: assets.length,
      has_unpublished_changes: false,
      render_state_version: (block.render_state_version ?? 0) + 1,
      archived_at: null,
      archived_by: null,
    })
    .eq("id", block.id);

  if (blockUpdateError) throw blockUpdateError;

  await markEngagementRendersStale(supabase, engagementId);
  return { draftId, revisionId: revision.id, revisionNumber };
}

export async function markEngagementRendersStale(
  supabase: SupabaseClient,
  engagementId: string,
) {
  const { data: renders, error: fetchError } = await supabase
    .from("engagement_renders")
    .select("id, status")
    .eq("engagement_id", engagementId)
    .eq("mode", "live");

  if (fetchError) throw fetchError;

  for (const render of renders || []) {
    try {
      assertRenderTransition(render.status as RenderBuildLifecycleState | undefined, "stale");
    } catch {
      continue;
    }

    const { error } = await supabase
      .from("engagement_renders")
      .update({
        status: "stale",
        stale_since: new Date().toISOString(),
      })
      .eq("id", render.id);

    if (error) throw error;
  }
}

async function loadCurrentRevisionSources(
  supabase: SupabaseClient,
  render: BuildableRender,
  engagementId: string,
  opts?: { publicOnly?: boolean },
) {
  const { data: rooms, error: roomsError } = await supabase
    .from("engagement_rooms")
    .select("id, key, label, visibility, order_index")
    .eq("engagement_id", engagementId)
    .order("order_index", { ascending: true });

  if (roomsError) throw roomsError;

  const includedKeys = new Set(
    (render.room_selections || [])
      .filter((selection) => selection.included)
      .map((selection) => selection.roomKey),
  );

  const filteredRooms = ((rooms || []) as RoomRow[]).filter((room) => {
    if (!includedKeys.has(room.key)) return false;
    if (opts?.publicOnly && room.visibility === "consultant_only") return false;
    return true;
  });

  if (filteredRooms.length === 0) return [];

  const roomIds = filteredRooms.map((room) => room.id);
  const { data: blocks, error: blocksError } = await supabase
    .from("engagement_blocks")
    .select("id, room_id, block_type, title, content, preview_text, source_mode, caption, metadata, featured, mask_annotations, order_index, current_revision_id")
    .in("room_id", roomIds)
    .not("current_revision_id", "is", null)
    .is("archived_at", null)
    .order("order_index", { ascending: true });

  if (blocksError) throw blocksError;

  const typedBlocks = (blocks || []) as BlockRow[];
  const revisionIds = typedBlocks
    .map((block) => block.current_revision_id)
    .filter((value): value is string => Boolean(value));
  const { data: revisions, error: revisionsError } = await supabase
    .from("engagement_block_revisions")
    .select("id, plain_text")
    .in("id", revisionIds);

  if (revisionsError) throw revisionsError;
  const revisionTextById = new Map((revisions || []).map((revision) => [revision.id as string, (revision.plain_text as string | null) ?? ""]));

  const roomById = new Map(filteredRooms.map((room) => [room.id, room]));

  return typedBlocks.flatMap((block) => {
    const room = roomById.get(block.room_id);
    if (!room || !block.current_revision_id) return [];
    return [{
      blockId: block.id,
      roomId: room.id,
      roomKey: room.key,
      roomLabel: room.label,
      revisionId: block.current_revision_id,
      blockType: block.block_type,
      content: revisionTextById.get(block.current_revision_id) ?? block.content ?? "",
      caption: block.caption ?? null,
      metadata: block.metadata ?? {},
      featured: Boolean(block.featured),
      maskAnnotations: block.mask_annotations ?? [],
      orderIndex: block.order_index,
    } satisfies RevisionSource];
  });
}

function buildRoomsData(sources: RevisionSource[]) {
  const roomMap = new Map<string, {
    id: string;
    key: string;
    label: string;
    blocks: Array<{
      id: string;
      block_type: string;
      content?: string;
      caption?: string;
      metadata?: Record<string, unknown>;
      featured?: boolean;
      mask_annotations?: MaskAnnotation[];
      order_index: number;
    }>;
  }>();

  sources.forEach((source) => {
    if (!roomMap.has(source.roomId)) {
      roomMap.set(source.roomId, {
        id: source.roomId,
        key: source.roomKey,
        label: source.roomLabel,
        blocks: [],
      });
    }
    roomMap.get(source.roomId)?.blocks.push({
      id: source.blockId,
      block_type: source.blockType,
      content: source.content,
      caption: source.caption ?? undefined,
      metadata: source.metadata ?? undefined,
      featured: source.featured,
      mask_annotations: source.maskAnnotations,
      order_index: source.orderIndex,
    });
  });

  return Array.from(roomMap.values()).map((room) => ({
    ...room,
    blocks: room.blocks.sort((a, b) => a.order_index - b.order_index),
  }));
}

async function createRenderBuild(
  supabase: SupabaseClient,
  render: BuildableRender,
  computed: ComputedRender,
  sources: RevisionSource[],
) {
  const { data: latestBuild } = await supabase
    .from("render_builds")
    .select("build_number")
    .eq("render_id", render.id)
    .order("build_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  const buildNumber = (latestBuild?.build_number ?? 0) + 1;
  const depsHash = revisionSetHash(
    sources.map((source) => ({ blockId: source.blockId, revisionId: source.revisionId })),
  );

  const outputHtml = render.intent === "pitch_deck"
    ? computePitchDeckArtifacts(computed).html
    : null;

  const { data: build, error: buildError } = await supabase
    .from("render_builds")
    .insert({
      render_id: render.id,
      build_number: buildNumber,
      template_version: 1,
      status: "fresh",
      output_json: computed,
      output_html: outputHtml,
      based_on_revision_set_hash: depsHash,
      completed_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (buildError || !build) throw buildError;

  const dependencies: RenderDependencyRow[] = sources.map((source) => ({
    render_id: render.id,
    build_id: build.id,
    room_id: source.roomId,
    block_id: source.blockId,
    block_revision_id: source.revisionId,
    dependency_role: dependencyRoleForBlock(source),
  }));

  if (dependencies.length > 0) {
    const { error: depsError } = await supabase
      .from("render_dependencies")
      .insert(dependencies);

    if (depsError) throw depsError;
  }

  const renderUpdates: Record<string, unknown> = {
    current_build_id: build.id,
    status: "fresh",
    stale_since: null,
    updated_at: new Date().toISOString(),
  };

  const { error: renderUpdateError } = await supabase
    .from("engagement_renders")
    .update(renderUpdates)
    .eq("id", render.id);

  if (renderUpdateError) throw renderUpdateError;

  return build as RenderBuildRow;
}

async function getBuildDependencies(
  supabase: SupabaseClient,
  buildId: string | null | undefined,
) {
  if (!buildId) return [];
  const { data, error } = await supabase
    .from("render_dependencies")
    .select("block_id, block_revision_id")
    .eq("build_id", buildId);

  if (error) throw error;
  return data || [];
}

function dependenciesMatchCurrent(
  currentSources: RevisionSource[],
  deps: Array<{ block_id: string; block_revision_id: string }>,
) {
  if (currentSources.length !== deps.length) return false;
  const currentHash = revisionSetHash(
    currentSources.map((source) => ({ blockId: source.blockId, revisionId: source.revisionId })),
  );
  const depHash = revisionSetHash(
    deps.map((dep) => ({ blockId: dep.block_id, revisionId: dep.block_revision_id })),
  );
  return currentHash === depHash;
}

export async function ensureRenderBuild(
  supabase: SupabaseClient,
  params: {
    render: BuildableRender;
    engagementId: string;
    engagementData?: ParticipantContext;
    isOwner: boolean;
    forceRebuild?: boolean;
    publicOnly?: boolean;
  },
) {
  const { render, engagementId, engagementData, isOwner, forceRebuild = false, publicOnly = false } = params;

  try {
    const currentSources = await loadCurrentRevisionSources(supabase, render, engagementId, { publicOnly });

    const shouldUsePublished = publicOnly && render.published_build_id;
    const selectedBuildId = shouldUsePublished
      ? render.published_build_id
      : render.current_build_id;

    if (!forceRebuild && selectedBuildId) {
      const { data: existingBuild, error: buildError } = await supabase
        .from("render_builds")
        .select("*")
        .eq("id", selectedBuildId)
        .single();

      if (buildError) throw buildError;

      if (existingBuild && (publicOnly || render.mode === "frozen")) {
        return {
          build: existingBuild as RenderBuildRow,
          computed: existingBuild.output_json as ComputedRender,
        };
      }

      if (existingBuild && render.status === "fresh") {
        const deps = await getBuildDependencies(supabase, selectedBuildId);
        if (dependenciesMatchCurrent(currentSources, deps)) {
          return {
            build: existingBuild as RenderBuildRow,
            computed: existingBuild.output_json as ComputedRender,
          };
        }
      }
    }

    assertRenderTransition(render.status as RenderBuildLifecycleState | undefined, "building");
    await supabase
      .from("engagement_renders")
      .update({
        status: "building",
        updated_at: new Date().toISOString(),
      })
      .eq("id", render.id);

    const computed = computeRender(
      mapRender(render),
      buildRoomsData(currentSources),
      engagementData,
      isOwner,
    );

    const build = await createRenderBuild(supabase, render, computed, currentSources);
    return { build, computed };
  } catch (error) {
    assertRenderTransition((render.status as RenderBuildLifecycleState | undefined) || "building", "failed");
    await supabase
      .from("engagement_renders")
      .update({
        status: "failed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", render.id);
    throw error;
  }
}
