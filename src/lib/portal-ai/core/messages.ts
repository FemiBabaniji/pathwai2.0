import { z } from "zod";

export const PortalAssistantMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(2000),
});

export const PortalAssistantUiContextSchema = z.object({
  currentStage: z.string().trim().min(1).max(120).optional(),
}).optional();

export const PortalAssistantRequestSchema = z.object({
  messages: z.array(PortalAssistantMessageSchema).min(1).max(12),
  uiContext: PortalAssistantUiContextSchema,
});

export type PortalAssistantRequestBody = {
  messages?: Array<{
    role?: unknown;
    content?: unknown;
  }>;
};

export type PortalAssistantMessage = z.infer<typeof PortalAssistantMessageSchema>;

export function readPortalAssistantMessages(body: PortalAssistantRequestBody | null) {
  return (body?.messages ?? [])
    .filter((message): message is PortalAssistantMessage => (
      (message?.role === "user" || message?.role === "assistant")
      && typeof message?.content === "string"
      && message.content.trim().length > 0
    ))
    .slice(-10);
}

export function findLatestPortalAssistantUserMessage(
  messages: ReadonlyArray<Pick<PortalAssistantMessage, "role" | "content">>,
) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message?.role === "user" && typeof message.content === "string" && message.content.trim().length > 0) {
      return message.content;
    }
  }

  return null;
}
