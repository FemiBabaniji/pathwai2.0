import { revalidateAcceleratorTenantSidebarCountsCache } from "@/lib/server/next-data-cache";
import type {
  AskAnswerPayload,
  AskThreadDetail,
} from "./types";
import {
  buildThreadTitle,
  serializeAnswerText,
  type QueryableDb,
} from "./persistence-common";
import { getAskThread } from "./persistence-read";

type AskPersistRpcResponse = {
  threadId?: unknown;
  createdThread?: unknown;
} | null;

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export async function setAskThreadSaved(args: {
  db: QueryableDb;
  tenantId: string;
  threadId: string;
  saved: boolean;
}) {
  const { error } = await args.db
    .from("accelerator_ask_threads")
    .update({
      saved: args.saved,
      updated_at: new Date().toISOString(),
    })
    .eq("tenant_id", args.tenantId)
    .eq("id", args.threadId);

  if (error) {
    throw new Error(error.message || "Failed to update Ask thread saved state.");
  }
}

export async function deleteAskThread(args: {
  db: QueryableDb;
  tenantId: string;
  threadId: string;
}) {
  const { error } = await args.db
    .from("accelerator_ask_threads")
    .delete()
    .eq("tenant_id", args.tenantId)
    .eq("id", args.threadId);

  if (error) {
    throw new Error(error.message || "Failed to delete Ask thread.");
  }

  revalidateAcceleratorTenantSidebarCountsCache(args.tenantId);
}

export async function incrementAskThreadExport(args: {
  db: QueryableDb;
  tenantId: string;
  threadId: string;
  exportCount: number;
}) {
  const { error } = await args.db
    .from("accelerator_ask_threads")
    .update({
      export_count: args.exportCount + 1,
      last_exported_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("tenant_id", args.tenantId)
    .eq("id", args.threadId);

  if (error) {
    throw new Error(error.message || "Failed to update Ask export metadata.");
  }
}

export async function persistAskAnswer(args: {
  db: QueryableDb;
  tenantId: string;
  userId: string;
  questionText: string;
  threadId?: string | null;
  answer: AskAnswerPayload;
  latencyMs: number;
}) : Promise<AskThreadDetail> {
  const { data, error } = await args.db.rpc("accelerator_persist_ask_answer", {
    p_tenant_id: args.tenantId,
    p_user_id: args.userId,
    p_question_text: args.questionText,
    p_thread_id: args.threadId ?? null,
    p_thread_title: buildThreadTitle(args.questionText),
    p_answer_payload: args.answer,
    p_serialized_answer_text: serializeAnswerText(args.answer),
    p_intent_id: args.answer.intentId,
    p_status: args.answer.status,
    p_confidence_label: args.answer.confidence.label,
    p_confidence_score: args.answer.confidence.score,
    p_scope_summary: args.answer.scopeSummary,
    p_freshness_label: args.answer.freshness.label,
    p_freshness_generated_at: args.answer.freshness.generatedAt,
    p_latency_ms: args.latencyMs,
    p_export_json: args.answer.exportData ?? null,
  });

  if (error) {
    throw new Error(error.message || "Failed to persist Ask answer.");
  }

  const result = (data ?? null) as AskPersistRpcResponse;
  const threadId = readString(result?.threadId);
  if (!threadId) {
    throw new Error("Ask persistence did not return a thread id.");
  }

  const reloaded = await getAskThread({
    db: args.db,
    tenantId: args.tenantId,
    threadId,
  });

  if (!reloaded) {
    throw new Error("Ask thread could not be reloaded after summary update.");
  }

  if (result?.createdThread === true) {
    revalidateAcceleratorTenantSidebarCountsCache(args.tenantId);
  }

  return reloaded;
}
