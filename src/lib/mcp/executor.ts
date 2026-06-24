// ════════════════════════════════════════════════════════════════════════════
// MCP Tool Executor
// Executes MCP tools against engagements with event logging
// ════════════════════════════════════════════════════════════════════════════

import { SupabaseClient } from "@supabase/supabase-js";
import type { EngagementPhase } from "@/types/engagement";
import type { RenderIntent, RenderRoomSelection } from "@/types/render";
import { RENDER_INTENT_DEFAULTS } from "@/types/render";
import { generateShareToken } from "@/lib/render/service";
import { approveQueueItem, queueSuggestedBlock, rejectQueueItem } from "@/lib/engagement/ingestion";
import {
  handleSummarizeEmail,
  handleSummarizeMeeting,
  handleIngestDocument,
} from "./context-executor";

// ── Types ────────────────────────────────────────────────────────────────────

export type ExecutionResult = {
  success: boolean;
  data?: Record<string, unknown>;
  error?: string;
};

export type ActorInfo = {
  type: "user" | "ai";
  id?: string;
  model?: string;
};

type EngagementRef = {
  id: string;
  slug: string;
  owner_id?: string | null;
  name?: string;
  phase?: string;
  client_name?: string | null;
};

async function getEngagementBySlug(
  supabase: SupabaseClient,
  engagementSlug: string
): Promise<{ engagement: EngagementRef | null; error?: string }> {
  const { data, error } = await supabase
    .from("engagements")
    .select("id, slug, owner_id, name, phase, client_name")
    .eq("slug", engagementSlug)
    .single();

  if (error || !data) {
    return { engagement: null, error: `Engagement not found: ${engagementSlug}` };
  }

  return { engagement: data as EngagementRef };
}

// ── Tool Handlers ────────────────────────────────────────────────────────────

export async function handleAddBlock(
  supabase: SupabaseClient,
  args: {
    engagementSlug: string;
    roomKey: string;
    blockType: string;
    content: string;
    caption?: string;
    metadata?: Record<string, unknown>;
  },
  actor: ActorInfo
): Promise<ExecutionResult> {
  const { engagement, error } = await getEngagementBySlug(supabase, args.engagementSlug);
  if (!engagement) return { success: false, error };

  const enqueued = await queueSuggestedBlock(supabase, {
    engagementId: engagement.id,
    sourceType: "document",
    sourceId: `mcp:${crypto.randomUUID()}`,
    sourceData: {
      source: "mcp",
      tool: "engagement.addBlock",
      actorType: actor.type,
      actorModel: actor.model,
    },
    suggestedRoom: args.roomKey,
    suggestedBlock: {
      type: args.blockType,
      content: args.content,
      metadata: {
        ...(args.metadata || {}),
        ...(args.caption ? { caption: args.caption } : {}),
      },
    },
    summary: args.content,
  });

  if (!enqueued.success) {
    return { success: false, error: enqueued.error };
  }

  return {
    success: true,
    data: {
      queueItemId: enqueued.item.id,
      status: "pending_review",
      roomKey: args.roomKey,
      engagementId: engagement.id,
    },
  };
}

export async function handleLogDecision(
  supabase: SupabaseClient,
  args: {
    engagementSlug: string;
    title: string;
    decision: string;
    rationale?: string;
    attendees?: string[];
  },
  actor: ActorInfo
): Promise<ExecutionResult> {
  // Convenience wrapper - adds to meetings room with decision block type
  return handleAddBlock(
    supabase,
    {
      engagementSlug: args.engagementSlug,
      roomKey: "meetings",
      blockType: "decision",
      content: args.decision,
      metadata: {
        title: args.title,
        rationale: args.rationale,
        attendees: args.attendees,
        decidedAt: new Date().toISOString().split("T")[0],
      },
    },
    actor
  );
}

export async function handleAddNote(
  supabase: SupabaseClient,
  args: {
    engagementSlug: string;
    roomKey: string;
    content: string;
  },
  actor: ActorInfo
): Promise<ExecutionResult> {
  return handleAddBlock(
    supabase,
    {
      engagementSlug: args.engagementSlug,
      roomKey: args.roomKey,
      blockType: "text",
      content: args.content,
    },
    actor
  );
}

export async function handleUpdatePhase(
  supabase: SupabaseClient,
  args: {
    engagementSlug: string;
    phase: EngagementPhase;
    reason?: string;
  },
  actor: ActorInfo
): Promise<ExecutionResult> {
  // Get engagement with current phase
  const { data: engagement, error: engagementError } = await supabase
    .from("engagements")
    .select("id, phase")
    .eq("slug", args.engagementSlug)
    .single();

  if (engagementError || !engagement) {
    return { success: false, error: `Engagement not found: ${args.engagementSlug}` };
  }

  const fromPhase = engagement.phase;

  // Update phase
  const { error: updateError } = await supabase
    .from("engagements")
    .update({ phase: args.phase })
    .eq("id", engagement.id);

  if (updateError) {
    return { success: false, error: `Failed to update phase: ${updateError.message}` };
  }

  // Log phase transition
  await supabase
    .from("engagement_phase_transitions")
    .insert({
      engagement_id: engagement.id,
      from_phase: fromPhase,
      to_phase: args.phase,
      transitioned_by: actor.type === "user" ? actor.id : null,
      reason: args.reason,
    });

  // Log event
  await logEvent(supabase, engagement.id, "engagement_phase_changed", {
    fromPhase,
    toPhase: args.phase,
    reason: args.reason,
  }, actor);

  return {
    success: true,
    data: {
      engagementId: engagement.id,
      fromPhase,
      toPhase: args.phase,
    },
  };
}

export async function handleListEngagements(
  supabase: SupabaseClient
): Promise<ExecutionResult> {
  const { data, error } = await supabase
    .from("engagement_summary")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return { success: false, error: `Failed to list engagements: ${error.message}` };
  }

  return { success: true, data: { engagements: data ?? [] } };
}

export async function handleGetEngagement(
  supabase: SupabaseClient,
  args: { engagementSlug: string }
): Promise<ExecutionResult> {
  const { engagement, error } = await getEngagementBySlug(supabase, args.engagementSlug);
  if (!engagement) return { success: false, error };

  const { data, error: fetchError } = await supabase
    .from("engagements")
    .select("*")
    .eq("id", engagement.id)
    .single();

  if (fetchError || !data) {
    return { success: false, error: `Failed to fetch engagement: ${args.engagementSlug}` };
  }

  return { success: true, data: { engagement: data } };
}

export async function handleListRooms(
  supabase: SupabaseClient,
  args: { engagementSlug: string }
): Promise<ExecutionResult> {
  const { engagement, error } = await getEngagementBySlug(supabase, args.engagementSlug);
  if (!engagement) return { success: false, error };

  const { data: rooms, error: roomsError } = await supabase
    .from("engagement_rooms")
    .select("*")
    .eq("engagement_id", engagement.id)
    .order("order_index", { ascending: true });

  if (roomsError) {
    return { success: false, error: `Failed to fetch rooms: ${roomsError.message}` };
  }

  const roomIds = rooms?.map((room) => room.id) ?? [];
  const { data: blocks } = roomIds.length
    ? await supabase
        .from("engagement_blocks")
        .select("*")
        .in("room_id", roomIds)
        .order("order_index", { ascending: true })
    : { data: [] as Record<string, unknown>[] };

  const grouped = (blocks ?? []).reduce((acc, block) => {
    const roomId = block.room_id as string;
    if (!acc[roomId]) acc[roomId] = [];
    acc[roomId].push(block);
    return acc;
  }, {} as Record<string, Record<string, unknown>[]>);

  return {
    success: true,
    data: {
      rooms: (rooms ?? []).map((room) => ({
        ...room,
        blocks: grouped[room.id] ?? [],
      })),
    },
  };
}

export async function handleListIntegrations(
  supabase: SupabaseClient,
  args: { engagementSlug: string }
): Promise<ExecutionResult> {
  const { engagement, error } = await getEngagementBySlug(supabase, args.engagementSlug);
  if (!engagement) return { success: false, error };

  const { data, error: fetchError } = await supabase
    .from("engagement_integrations")
    .select("*")
    .eq("engagement_id", engagement.id)
    .order("created_at", { ascending: true });

  if (fetchError) {
    return { success: false, error: `Failed to fetch integrations: ${fetchError.message}` };
  }

  return { success: true, data: { integrations: data ?? [] } };
}

export async function handleConfigureIntegration(
  supabase: SupabaseClient,
  args: {
    engagementSlug: string;
    integrationType: string;
    autoIngest?: boolean;
    clientDomains?: string[];
    settings?: Record<string, unknown>;
  }
): Promise<ExecutionResult> {
  const { engagement, error } = await getEngagementBySlug(supabase, args.engagementSlug);
  if (!engagement) return { success: false, error };

  const { data: existing } = await supabase
    .from("engagement_integrations")
    .select("id")
    .eq("engagement_id", engagement.id)
    .eq("integration_type", args.integrationType)
    .single();

  if (existing?.id) {
    const { data, error: updateError } = await supabase
      .from("engagement_integrations")
      .update({
        auto_ingest: args.autoIngest ?? false,
        client_domains: args.clientDomains ?? [],
        settings: args.settings ?? {},
        is_enabled: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
      .select()
      .single();

    if (updateError) {
      return { success: false, error: `Failed to update integration: ${updateError.message}` };
    }

    return { success: true, data: { integration: data } };
  }

  const { data, error: createError } = await supabase
    .from("engagement_integrations")
    .insert({
      engagement_id: engagement.id,
      integration_type: args.integrationType,
      auto_ingest: args.autoIngest ?? false,
      client_domains: args.clientDomains ?? [],
      settings: args.settings ?? {},
      is_enabled: true,
    })
    .select()
    .single();

  if (createError) {
    return { success: false, error: `Failed to create integration: ${createError.message}` };
  }

  return { success: true, data: { integration: data } };
}

export async function handleSyncIntegration(
  supabase: SupabaseClient,
  args: { engagementSlug: string; integrationType: string }
): Promise<ExecutionResult> {
  const { engagement, error } = await getEngagementBySlug(supabase, args.engagementSlug);
  if (!engagement) return { success: false, error };

  const { data, error: fetchError } = await supabase
    .from("engagement_integrations")
    .select("id, settings, is_enabled")
    .eq("engagement_id", engagement.id)
    .eq("integration_type", args.integrationType)
    .single();

  if (fetchError || !data) {
    return { success: false, error: `Integration not found: ${args.integrationType}` };
  }

  return {
    success: true,
    data: {
      integrationId: data.id,
      isEnabled: data.is_enabled,
      connectionStatus: (data.settings as { connectionStatus?: string } | null)?.connectionStatus ?? "unknown",
      message: "Use the sync route from the app backend to perform provider-specific sync.",
    },
  };
}

export async function handleListQueue(
  supabase: SupabaseClient,
  args: { engagementSlug: string; status?: string }
): Promise<ExecutionResult> {
  const { engagement, error } = await getEngagementBySlug(supabase, args.engagementSlug);
  if (!engagement) return { success: false, error };

  let query = supabase
    .from("ingestion_queue")
    .select("*")
    .eq("engagement_id", engagement.id)
    .order("created_at", { ascending: false });

  if (args.status) {
    query = query.eq("status", args.status);
  }

  const { data, error: fetchError } = await query;
  if (fetchError) {
    return { success: false, error: `Failed to fetch queue: ${fetchError.message}` };
  }

  return { success: true, data: { items: data ?? [] } };
}

export async function handleApproveQueueItem(
  supabase: SupabaseClient,
  args: { engagementSlug: string; itemId: string; suggestedRoom?: string },
  actor: ActorInfo
): Promise<ExecutionResult> {
  const { engagement, error } = await getEngagementBySlug(supabase, args.engagementSlug);
  if (!engagement) return { success: false, error };
  const approval = await approveQueueItem(supabase, {
    engagementId: engagement.id,
    itemId: args.itemId,
    actor,
    suggestedRoom: args.suggestedRoom,
  });

  if (!approval.success) {
    return { success: false, error: approval.error };
  }

  return {
    success: true,
    data: {
      itemId: approval.item.id,
      blockId: approval.block?.id ?? null,
      roomKey: approval.roomKey,
    },
  };
}

export async function handleRejectQueueItem(
  supabase: SupabaseClient,
  args: { engagementSlug: string; itemId: string },
  actor: ActorInfo
): Promise<ExecutionResult> {
  const { engagement, error } = await getEngagementBySlug(supabase, args.engagementSlug);
  if (!engagement) return { success: false, error };
  const rejection = await rejectQueueItem(supabase, {
    engagementId: engagement.id,
    itemId: args.itemId,
    actor,
  });

  if (!rejection.success) {
    return { success: false, error: rejection.error };
  }

  return { success: true, data: { itemId: args.itemId, status: "rejected" } };
}

export async function handleListRenders(
  supabase: SupabaseClient,
  args: { engagementSlug: string }
): Promise<ExecutionResult> {
  const { engagement, error } = await getEngagementBySlug(supabase, args.engagementSlug);
  if (!engagement) return { success: false, error };

  const { data, error: fetchError } = await supabase
    .from("engagement_renders")
    .select("*")
    .eq("engagement_id", engagement.id)
    .order("created_at", { ascending: false });

  if (fetchError) {
    return { success: false, error: `Failed to fetch renders: ${fetchError.message}` };
  }

  return { success: true, data: { renders: data ?? [] } };
}

export async function handleCreateRender(
  supabase: SupabaseClient,
  args: {
    engagementSlug: string;
    intent: RenderIntent;
    name: string;
    roomKeys?: string[];
    showFeaturedOnly?: boolean;
    maskClient?: boolean;
  },
  actor: ActorInfo
): Promise<ExecutionResult> {
  const { engagement, error } = await getEngagementBySlug(supabase, args.engagementSlug);
  if (!engagement) return { success: false, error };

  const { data: rooms, error: roomsError } = await supabase
    .from("engagement_rooms")
    .select("id, key")
    .eq("engagement_id", engagement.id)
    .order("order_index", { ascending: true });

  if (roomsError) {
    return { success: false, error: `Failed to fetch rooms: ${roomsError.message}` };
  }

  const defaultKeys = RENDER_INTENT_DEFAULTS[args.intent]?.rooms ?? [];
  const includedKeys = new Set((args.roomKeys && args.roomKeys.length > 0 ? args.roomKeys : defaultKeys));
  const roomSelections: RenderRoomSelection[] = (rooms ?? []).map((room) => ({
    roomId: room.id,
    roomKey: room.key,
    included: includedKeys.has(room.key),
  }));

  const { data: render, error: createError } = await supabase
    .from("engagement_renders")
    .insert({
      engagement_id: engagement.id,
      name: args.name,
      intent: args.intent,
      room_selections: roomSelections,
      render_config: {
        intent: args.intent,
        showFeaturedOnly: args.showFeaturedOnly ?? RENDER_INTENT_DEFAULTS[args.intent]?.showFeaturedOnly ?? false,
        masks: args.maskClient
          ? {
              clientName: "[Client Name]",
              participantNames: ["[Participant]"],
              figures: "pattern",
              applyManualMasks: true,
            }
          : undefined,
      },
    })
    .select()
    .single();

  if (createError) {
    return { success: false, error: `Failed to create render: ${createError.message}` };
  }

  await logEvent(supabase, engagement.id, "render_created", {
    renderId: render.id,
    intent: args.intent,
    name: args.name,
  }, actor);

  return { success: true, data: { render } };
}

export async function handleShareRender(
  supabase: SupabaseClient,
  args: { engagementSlug: string; renderId: string; audienceType?: "client" | "external" },
  actor: ActorInfo
): Promise<ExecutionResult> {
  const { engagement, error } = await getEngagementBySlug(supabase, args.engagementSlug);
  if (!engagement) return { success: false, error };

  const token = generateShareToken();
  const { data: render, error: updateError } = await supabase
    .from("engagement_renders")
    .update({
      share_token: token,
      shared_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("engagement_id", engagement.id)
    .eq("id", args.renderId)
    .select()
    .single();

  if (updateError || !render) {
    return { success: false, error: `Failed to share render: ${updateError?.message ?? "unknown error"}` };
  }

  await logEvent(supabase, engagement.id, "render_shared", {
    renderId: render.id,
    shareToken: token,
    audienceType: args.audienceType || "external",
  }, actor);

  return { success: true, data: { renderId: render.id, shareToken: token } };
}

// ── Event Logging ────────────────────────────────────────────────────────────

async function logEvent(
  supabase: SupabaseClient,
  engagementId: string,
  eventType: string,
  payload: Record<string, unknown>,
  actor: ActorInfo
): Promise<void> {
  // Include actor info in payload for AI tracking
  const enrichedPayload = {
    ...payload,
    actorType: actor.type,
    ...(actor.type === "ai" && actor.model ? { actorModel: actor.model } : {}),
  };

  await supabase.rpc("insert_engagement_event", {
    p_engagement_id: engagementId,
    p_event_type: eventType,
    p_payload: enrichedPayload,
    p_actor_id: actor.type === "user" ? actor.id : null,
    p_actor_type: actor.type,
  });
}

// ── Tool Router ──────────────────────────────────────────────────────────────

export async function executeTool(
  supabase: SupabaseClient,
  toolName: string,
  args: Record<string, unknown>,
  actor: ActorInfo
): Promise<ExecutionResult> {
  switch (toolName) {
    case "engagement.list":
      return handleListEngagements(supabase);
    case "engagement.get":
      return handleGetEngagement(supabase, args as Parameters<typeof handleGetEngagement>[1]);
    case "engagement.listRooms":
      return handleListRooms(supabase, args as Parameters<typeof handleListRooms>[1]);
    case "integration.list":
      return handleListIntegrations(supabase, args as Parameters<typeof handleListIntegrations>[1]);
    case "integration.configure":
      return handleConfigureIntegration(supabase, args as Parameters<typeof handleConfigureIntegration>[1]);
    case "integration.sync":
      return handleSyncIntegration(supabase, args as Parameters<typeof handleSyncIntegration>[1]);
    case "queue.list":
      return handleListQueue(supabase, args as Parameters<typeof handleListQueue>[1]);
    case "queue.approve":
      return handleApproveQueueItem(supabase, args as Parameters<typeof handleApproveQueueItem>[1], actor);
    case "queue.reject":
      return handleRejectQueueItem(supabase, args as Parameters<typeof handleRejectQueueItem>[1], actor);
    case "render.list":
      return handleListRenders(supabase, args as Parameters<typeof handleListRenders>[1]);
    case "render.create":
      return handleCreateRender(supabase, args as Parameters<typeof handleCreateRender>[1], actor);
    case "render.share":
      return handleShareRender(supabase, args as Parameters<typeof handleShareRender>[1], actor);
    case "engagement.addBlock":
      return handleAddBlock(supabase, args as Parameters<typeof handleAddBlock>[1], actor);
    case "engagement.logDecision":
      return handleLogDecision(supabase, args as Parameters<typeof handleLogDecision>[1], actor);
    case "engagement.addNote":
      return handleAddNote(supabase, args as Parameters<typeof handleAddNote>[1], actor);
    case "engagement.updatePhase":
      return handleUpdatePhase(supabase, args as Parameters<typeof handleUpdatePhase>[1], actor);
    case "context.summarizeEmail":
      return handleSummarizeEmail(supabase, args as Parameters<typeof handleSummarizeEmail>[1]);
    case "context.summarizeMeeting":
      return handleSummarizeMeeting(supabase, args as Parameters<typeof handleSummarizeMeeting>[1]);
    case "context.ingestDocument":
      return handleIngestDocument(supabase, args as Parameters<typeof handleIngestDocument>[1]);
    default:
      return { success: false, error: `Unknown tool: ${toolName}` };
  }
}
