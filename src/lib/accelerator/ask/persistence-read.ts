import type {
  AskMessageRecord,
  AskThreadDetail,
} from "./types";
import {
  ASK_MESSAGE_SELECT_FIELDS,
  ASK_THREAD_SELECT_FIELDS,
  mapMessageRow,
  mapThreadRow,
  type AskMessageRow,
  type AskThreadRow,
  type QueryableDb,
} from "./persistence-common";

export async function listAskThreads(args: {
  db: QueryableDb;
  tenantId: string;
  limit?: number;
}) {
  const { data, error } = await args.db
    .from("accelerator_ask_threads")
    .select(ASK_THREAD_SELECT_FIELDS.join(", "))
    .eq("tenant_id", args.tenantId)
    .order("saved", { ascending: false })
    .order("latest_message_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(args.limit ?? 24);

  if (error) {
    throw new Error(error.message || "Failed to load Ask threads.");
  }

  return ((data ?? []) as unknown as AskThreadRow[]).map(mapThreadRow);
}

export async function getAskThread(args: {
  db: QueryableDb;
  tenantId: string;
  threadId: string;
}) : Promise<AskThreadDetail | null> {
  const { data: threadRow, error: threadError } = await args.db
    .from("accelerator_ask_threads")
    .select(ASK_THREAD_SELECT_FIELDS.join(", "))
    .eq("tenant_id", args.tenantId)
    .eq("id", args.threadId)
    .maybeSingle();

  if (threadError) {
    throw new Error(threadError.message || "Failed to load Ask thread.");
  }

  if (!threadRow) return null;

  const { data: messageRows, error: messagesError } = await args.db
    .from("accelerator_ask_messages")
    .select(ASK_MESSAGE_SELECT_FIELDS.join(", "))
    .eq("tenant_id", args.tenantId)
    .eq("thread_id", args.threadId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  if (messagesError) {
    throw new Error(messagesError.message || "Failed to load Ask thread messages.");
  }

  const messages = ((messageRows ?? []) as unknown as AskMessageRow[])
    .map((row) => mapMessageRow(row))
    .filter((message): message is AskMessageRecord => Boolean(message));
  const latestAssistantMessage = [...messages].reverse().find((message) => message.role === "assistant") ?? null;

  return {
    thread: mapThreadRow(threadRow as unknown as AskThreadRow),
    messages,
    latestAssistantMessage,
  };
}
