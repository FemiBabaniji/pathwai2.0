import type { SupabaseClient } from "@supabase/supabase-js";
import { generateJsonCompletion } from "@/lib/ai/client";

export async function assertEngagementTenantScope(
  db: SupabaseClient,
  engagementId: string,
  tenantId: string | null,
) {
  const { data, error } = await db
    .from("engagements")
    .select("id, tenant_id")
    .eq("id", engagementId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to validate engagement scope");
  }

  if (!data) {
    throw new Error(`Engagement ${engagementId} was not found`);
  }

  if (tenantId && typeof data.tenant_id === "string" && data.tenant_id !== tenantId) {
    throw new Error(`Engagement ${engagementId} does not belong to tenant ${tenantId}`);
  }

  return data;
}

export function stringifyJobContent(content: string | Record<string, unknown>) {
  if (typeof content === "string") {
    return content;
  }

  try {
    return JSON.stringify(content, null, 2);
  } catch {
    return "[unserializable job content]";
  }
}

type AISummaryResult = {
  text: string;
  suggestedRoom: string;
  suggestedBlock: {
    type: string;
    content: string;
    metadata?: Record<string, unknown>;
  };
};

export async function generateAISummary(
  content: string,
  sourceType: string,
  tenantId: string | null = null,
): Promise<AISummaryResult> {
  if (!process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY) {
    return {
      text: content.slice(0, 500),
      suggestedRoom: getDefaultRoom(sourceType),
      suggestedBlock: {
        type: "text",
        content: content.slice(0, 2000),
      },
    };
  }

  try {
    const typeLabels: Record<string, string> = {
      email: "email",
      meeting: "meeting recording/transcript",
      slack: "Slack message",
      discord: "Discord message",
      whatsapp: "WhatsApp message",
    };

    const response = await generateJsonCompletion<{
      summary?: string;
      decisions?: string[];
      actionItems?: string[];
      suggestedRoom?: string;
      relevanceScore?: number;
    }>({
      tenantId,
      purpose: "job_ingestion_summary",
      preferredProviders: ["anthropic", "openai"],
      modelByProvider: {
        anthropic: "claude-sonnet-4-20250514",
        openai: "gpt-4o-mini",
      },
      maxTokens: 1024,
      systemPrompt: `Analyze the supplied source content and return JSON with:
{
  "summary": string,
  "decisions": string[],
  "actionItems": string[],
  "suggestedRoom": "meetings|research|strategy|documents",
  "relevanceScore": number
}

Keep the summary professional and suitable for a consulting engagement.
Return JSON only.`,
      messages: [
        {
          role: "user",
          content: `Source type: ${typeLabels[sourceType] || "content"}`,
        },
        {
          role: "user",
          content: content.slice(0, 8000),
          trust: "untrusted",
        },
      ],
      metadata: {
        route: "src/jobs/shared.ts",
        sourceType,
      },
    });

    const parsed = response.value;
    let blockContent = `## ${getBlockTitle(sourceType)}\n\n${parsed.summary || content.slice(0, 500)}`;

    if (Array.isArray(parsed.decisions) && parsed.decisions.length > 0) {
      blockContent += `\n\n**Key Decisions:**\n${parsed.decisions.map((item) => `- ${item}`).join("\n")}`;
    }

    if (Array.isArray(parsed.actionItems) && parsed.actionItems.length > 0) {
      blockContent += `\n\n**Action Items:**\n${parsed.actionItems.map((item) => `- [ ] ${item}`).join("\n")}`;
    }

    return {
      text: parsed.summary || content.slice(0, 500),
      suggestedRoom: parsed.suggestedRoom || getDefaultRoom(sourceType),
      suggestedBlock: {
        type: Array.isArray(parsed.decisions) && parsed.decisions.length > 0 ? "decision" : "text",
        content: blockContent,
        metadata: {
          relevanceScore: parsed.relevanceScore,
          hasDecisions: Array.isArray(parsed.decisions) && parsed.decisions.length > 0,
          hasActionItems: Array.isArray(parsed.actionItems) && parsed.actionItems.length > 0,
        },
      },
    };
  } catch (error) {
    console.error("AI summarization failed:", error);
    return {
      text: content.slice(0, 500),
      suggestedRoom: getDefaultRoom(sourceType),
      suggestedBlock: {
        type: "text",
        content: content.slice(0, 2000),
      },
    };
  }
}

export function getDefaultRoom(sourceType: string) {
  switch (sourceType) {
    case "email":
    case "meeting":
      return "meetings";
    case "slack":
    case "discord":
      return "research";
    default:
      return "documents";
  }
}

function getBlockTitle(sourceType: string) {
  switch (sourceType) {
    case "email":
      return "Email Summary";
    case "meeting":
      return "Meeting Summary";
    case "slack":
      return "Slack Summary";
    case "discord":
      return "Discord Summary";
    case "whatsapp":
      return "WhatsApp Summary";
    default:
      return "Source Summary";
  }
}
