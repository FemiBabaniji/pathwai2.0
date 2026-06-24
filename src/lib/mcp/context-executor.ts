// ════════════════════════════════════════════════════════════════════════════
// Context Ingestion MCP Tool Handlers
// Handles email, meeting, and document ingestion for engagements
// ════════════════════════════════════════════════════════════════════════════

import { SupabaseClient } from "@supabase/supabase-js";
import { generateJsonCompletion, generateTextCompletion } from "@/lib/ai/client";

export type ContextExecutorResult = {
  success: boolean;
  message: string;
  data?: Record<string, unknown>;
};

// ── Email Summarization ─────────────────────────────────────────────────────

export async function handleSummarizeEmail(
  supabase: SupabaseClient,
  args: {
    engagementSlug: string;
    emailContent: string;
    roomKey?: string;
    extractDecisions?: boolean;
  }
): Promise<ContextExecutorResult> {
  const { engagementSlug, emailContent, roomKey = "meetings", extractDecisions = true } = args;

  // Get engagement
  const { data: engagement, error } = await supabase
    .from("engagements")
    .select("id, name, tenant_id")
    .eq("slug", engagementSlug)
    .single();

  if (error || !engagement) {
    return { success: false, message: "Engagement not found" };
  }

  // Get room
  const { data: room } = await supabase
    .from("engagement_rooms")
    .select("id")
    .eq("engagement_id", engagement.id)
    .eq("key", roomKey)
    .single();

  if (!room) {
    return { success: false, message: `Room '${roomKey}' not found` };
  }

  if (!process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY) {
    return { success: false, message: "AI service not configured" };
  }
  const message = await generateTextCompletion({
    tenantId: typeof engagement.tenant_id === "string" ? engagement.tenant_id : null,
    purpose: "mcp_email_summary",
    preferredProviders: ["anthropic", "openai"],
    modelByProvider: {
      anthropic: "claude-sonnet-4-20250514",
      openai: "gpt-4o-mini",
    },
    maxTokens: 1024,
    systemPrompt: extractDecisions
      ? `Summarize the email thread and extract:
1. key decisions made
2. action items mentioned
3. important project context

For each decision, include title, decision, and rationale when present.`
      : "Provide a brief summary of the email thread, highlighting key points and any action items.",
    messages: [{ role: "user", content: emailContent, trust: "untrusted" }],
    metadata: {
      route: "src/lib/mcp/context-executor.ts",
      action: "handleSummarizeEmail",
      engagementId: engagement.id,
      roomKey,
    },
  });

  const summary = message.text;

  // Add summary as block
  const { data: lastBlock } = await supabase
    .from("engagement_blocks")
    .select("order_index")
    .eq("room_id", room.id)
    .order("order_index", { ascending: false })
    .limit(1)
    .single();

  await supabase.from("engagement_blocks").insert({
    room_id: room.id,
    block_type: "text",
    content: `## Email Summary\n\n${summary}`,
    metadata: {
      source: "email_ingestion",
      ingestedAt: new Date().toISOString(),
    },
    order_index: (lastBlock?.order_index ?? -1) + 1,
    created_by: "ai",
  });

  // Log event
  await supabase.rpc("insert_engagement_event", {
    p_engagement_id: engagement.id,
    p_event_type: "email_ingested",
    p_payload: { roomKey, summaryLength: summary.length },
    p_actor_id: null,
    p_actor_type: "ai",
  });

  return {
    success: true,
    message: "Email summarized and added to engagement",
    data: { roomKey, summaryLength: summary.length },
  };
}

// ── Meeting Summarization ───────────────────────────────────────────────────

export async function handleSummarizeMeeting(
  supabase: SupabaseClient,
  args: {
    engagementSlug: string;
    transcript: string;
    meetingTitle?: string;
    meetingDate?: string;
    attendees?: string[];
  }
): Promise<ContextExecutorResult> {
  const { engagementSlug, transcript, meetingTitle, meetingDate, attendees } = args;

  // Get engagement
  const { data: engagement, error } = await supabase
    .from("engagements")
    .select("id, name, tenant_id")
    .eq("slug", engagementSlug)
    .single();

  if (error || !engagement) {
    return { success: false, message: "Engagement not found" };
  }

  // Get meetings room
  const { data: room } = await supabase
    .from("engagement_rooms")
    .select("id")
    .eq("engagement_id", engagement.id)
    .eq("key", "meetings")
    .single();

  if (!room) {
    return { success: false, message: "Meetings room not found" };
  }

  if (!process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY) {
    return { success: false, message: "AI service not configured" };
  }
  const completion = await generateJsonCompletion<{
    summary?: string;
    decisions?: { title: string; decision: string; rationale?: string }[];
    actionItems?: { task: string; assignee?: string }[];
    insights?: string[];
  }>({
    tenantId: typeof engagement.tenant_id === "string" ? engagement.tenant_id : null,
    purpose: "mcp_meeting_summary",
    preferredProviders: ["anthropic", "openai"],
    modelByProvider: {
      anthropic: "claude-sonnet-4-20250514",
      openai: "gpt-4o-mini",
    },
    maxTokens: 2048,
    systemPrompt: `Analyze the supplied meeting transcript and return JSON with:
- summary
- decisions: array of {title, decision, rationale}
- actionItems: array of {task, assignee}
- insights: array of strings

Keep the extraction concise and concrete. Return JSON only.`,
    messages: [
      {
        role: "user",
        content: `Meeting: ${meetingTitle || "Untitled Meeting"}\nDate: ${meetingDate || "Not specified"}\nAttendees: ${attendees?.join(", ") || "Not specified"}`,
      },
      {
        role: "user",
        content: transcript,
        trust: "untrusted",
      },
    ],
    metadata: {
      route: "src/lib/mcp/context-executor.ts",
      action: "handleSummarizeMeeting",
      engagementId: engagement.id,
    },
  });

  const parsed = completion.value;

  // Get order index
  const { data: lastBlock } = await supabase
    .from("engagement_blocks")
    .select("order_index")
    .eq("room_id", room.id)
    .order("order_index", { ascending: false })
    .limit(1)
    .single();

  let orderIndex = (lastBlock?.order_index ?? -1) + 1;
  const blocksCreated: string[] = [];

  // Add summary block
  if (parsed.summary) {
    const { data: summaryBlock } = await supabase
      .from("engagement_blocks")
      .insert({
        room_id: room.id,
        block_type: "text",
        content: `## ${meetingTitle || "Meeting Notes"}\n\n${parsed.summary}${
          parsed.actionItems?.length
            ? "\n\n**Action Items:**\n" +
              parsed.actionItems.map((a) => `- ${a.task}${a.assignee ? ` (@${a.assignee})` : ""}`).join("\n")
            : ""
        }`,
        metadata: {
          source: "meeting_transcript",
          meetingDate: meetingDate || new Date().toISOString(),
          attendees,
        },
        order_index: orderIndex++,
        created_by: "ai",
      })
      .select("id")
      .single();

    if (summaryBlock) blocksCreated.push(summaryBlock.id);
  }

  // Add decision blocks
  if (parsed.decisions?.length) {
    for (const decision of parsed.decisions) {
      const { data: decisionBlock } = await supabase
        .from("engagement_blocks")
        .insert({
          room_id: room.id,
          block_type: "decision",
          content: decision.decision,
          metadata: {
            title: decision.title,
            rationale: decision.rationale,
            attendees,
            decidedAt: meetingDate || new Date().toISOString().split("T")[0],
          },
          order_index: orderIndex++,
          created_by: "ai",
        })
        .select("id")
        .single();

      if (decisionBlock) blocksCreated.push(decisionBlock.id);
    }
  }

  // Log event
  await supabase.rpc("insert_engagement_event", {
    p_engagement_id: engagement.id,
    p_event_type: "meeting_ingested",
    p_payload: {
      meetingTitle,
      meetingDate,
      blocksCreated: blocksCreated.length,
      decisionsExtracted: parsed.decisions?.length ?? 0,
    },
    p_actor_id: null,
    p_actor_type: "ai",
  });

  return {
    success: true,
    message: `Meeting processed: ${blocksCreated.length} blocks created, ${parsed.decisions?.length ?? 0} decisions extracted`,
    data: {
      blocksCreated: blocksCreated.length,
      decisionsExtracted: parsed.decisions?.length ?? 0,
    },
  };
}

// ── Document Ingestion ──────────────────────────────────────────────────────

export async function handleIngestDocument(
  supabase: SupabaseClient,
  args: {
    engagementSlug: string;
    documentContent: string;
    documentTitle?: string;
    documentType?: string;
    roomKey?: string;
  }
): Promise<ContextExecutorResult> {
  const {
    engagementSlug,
    documentContent,
    documentTitle = "Document",
    documentType = "other",
    roomKey = "research",
  } = args;

  // Get engagement
  const { data: engagement, error } = await supabase
    .from("engagements")
    .select("id, name, tenant_id")
    .eq("slug", engagementSlug)
    .single();

  if (error || !engagement) {
    return { success: false, message: "Engagement not found" };
  }

  // Get room
  const { data: room } = await supabase
    .from("engagement_rooms")
    .select("id")
    .eq("engagement_id", engagement.id)
    .eq("key", roomKey)
    .single();

  if (!room) {
    return { success: false, message: `Room '${roomKey}' not found` };
  }

  if (!process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY) {
    return { success: false, message: "AI service not configured" };
  }
  const message = await generateTextCompletion({
    tenantId: typeof engagement.tenant_id === "string" ? engagement.tenant_id : null,
    purpose: "mcp_document_ingest_summary",
    preferredProviders: ["anthropic", "openai"],
    modelByProvider: {
      anthropic: "claude-sonnet-4-20250514",
      openai: "gpt-4o-mini",
    },
    maxTokens: 1500,
    systemPrompt: `Analyze the supplied document and provide:
1. executive summary
2. key points and insights
3. relevant consulting context
4. questions or areas needing clarification`,
    messages: [
      {
        role: "user",
        content: `Document title: ${documentTitle}\nDocument type: ${documentType}`,
      },
      {
        role: "user",
        content: `${documentContent.slice(0, 15000)}${documentContent.length > 15000 ? "\n\n[Document truncated...]" : ""}`,
        trust: "untrusted",
      },
    ],
    metadata: {
      route: "src/lib/mcp/context-executor.ts",
      action: "handleIngestDocument",
      engagementId: engagement.id,
      roomKey,
    },
  });

  const analysis = message.text;

  // Add as block
  const { data: lastBlock } = await supabase
    .from("engagement_blocks")
    .select("order_index")
    .eq("room_id", room.id)
    .order("order_index", { ascending: false })
    .limit(1)
    .single();

  await supabase.from("engagement_blocks").insert({
    room_id: room.id,
    block_type: "text",
    content: `## ${documentTitle}\n\n**Document Type:** ${documentType}\n\n${analysis}`,
    metadata: {
      source: "document_ingestion",
      documentType,
      originalLength: documentContent.length,
      ingestedAt: new Date().toISOString(),
    },
    order_index: (lastBlock?.order_index ?? -1) + 1,
    created_by: "ai",
  });

  // Log event
  await supabase.rpc("insert_engagement_event", {
    p_engagement_id: engagement.id,
    p_event_type: "document_ingested",
    p_payload: {
      roomKey,
      documentTitle,
      documentType,
      originalLength: documentContent.length,
    },
    p_actor_id: null,
    p_actor_type: "ai",
  });

  return {
    success: true,
    message: `Document "${documentTitle}" analyzed and added to ${roomKey}`,
    data: { roomKey, documentType },
  };
}
