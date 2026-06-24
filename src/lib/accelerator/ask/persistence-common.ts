import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AskAnswerPayload,
  AskAnswerStatus,
  AskConfidenceLabel,
  AskExportData,
  AskMessageRecord,
  AskThreadSummary,
} from "./types";

export type QueryableDb = SupabaseClient;

export type AskThreadRow = {
  id: string;
  title: string;
  latest_question_text?: string | null;
  latest_intent_id?: string | null;
  latest_status?: string | null;
  latest_confidence_label?: string | null;
  latest_message_at?: string | null;
  message_count?: number | null;
  saved?: boolean | null;
  export_count?: number | null;
  last_exported_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type AskMessageRow = {
  id: string;
  role?: string | null;
  content_text?: string | null;
  question_text?: string | null;
  resolved_intent_id?: string | null;
  answer_status?: string | null;
  confidence_label?: string | null;
  confidence_score?: number | null;
  scope_summary?: string | null;
  freshness_label?: string | null;
  freshness_generated_at?: string | null;
  latency_ms?: number | null;
  answer_payload_json?: unknown;
  export_json?: unknown;
  created_at?: string | null;
  updated_at?: string | null;
};

export const ASK_THREAD_SELECT_FIELDS = [
  "id",
  "title",
  "latest_question_text",
  "latest_intent_id",
  "latest_status",
  "latest_confidence_label",
  "latest_message_at",
  "message_count",
  "saved",
  "export_count",
  "last_exported_at",
  "created_at",
  "updated_at",
] as const;

export const ASK_MESSAGE_SELECT_FIELDS = [
  "id",
  "role",
  "content_text",
  "question_text",
  "resolved_intent_id",
  "answer_status",
  "confidence_label",
  "confidence_score",
  "scope_summary",
  "freshness_label",
  "freshness_generated_at",
  "latency_ms",
  "answer_payload_json",
  "export_json",
  "created_at",
  "updated_at",
] as const;

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function normalizeStatus(value: unknown): AskThreadSummary["latestStatus"] {
  switch (value) {
    case "supported":
    case "unsupported":
    case "warning":
    case "idle":
      return value;
    default:
      return "idle";
  }
}

function normalizeAnswerStatus(value: unknown): AskAnswerStatus | null {
  switch (value) {
    case "supported":
    case "unsupported":
    case "warning":
      return value;
    default:
      return null;
  }
}

function normalizeConfidence(value: unknown): AskConfidenceLabel | null {
  switch (value) {
    case "high":
    case "medium":
    case "low":
      return value;
    default:
      return null;
  }
}

export function mapThreadRow(row: AskThreadRow): AskThreadSummary {
  return {
    id: row.id,
    title: row.title,
    latestQuestionText: readString(row.latest_question_text),
    latestIntentId: readString(row.latest_intent_id),
    latestStatus: normalizeStatus(row.latest_status),
    latestConfidenceLabel: normalizeConfidence(row.latest_confidence_label),
    latestMessageAt: readString(row.latest_message_at),
    messageCount: readNumber(row.message_count) ?? 0,
    saved: row.saved === true,
    exportCount: readNumber(row.export_count) ?? 0,
    lastExportedAt: readString(row.last_exported_at),
    createdAt: readString(row.created_at),
    updatedAt: readString(row.updated_at),
  };
}

export function mapMessageRow(row: AskMessageRow): AskMessageRecord | null {
  const role = row.role === "assistant" ? "assistant" : row.role === "user" ? "user" : null;
  if (!role) return null;

  const answerPayload = asRecord(row.answer_payload_json) as AskAnswerPayload | null;
  const exportData = asRecord(row.export_json) as AskExportData | null;

  return {
    id: row.id,
    role,
    contentText: readString(row.content_text) ?? "",
    questionText: readString(row.question_text),
    resolvedIntentId: readString(row.resolved_intent_id),
    answerStatus: normalizeAnswerStatus(row.answer_status),
    confidenceLabel: normalizeConfidence(row.confidence_label),
    confidenceScore: readNumber(row.confidence_score),
    scopeSummary: readString(row.scope_summary),
    freshnessLabel: readString(row.freshness_label),
    freshnessGeneratedAt: readString(row.freshness_generated_at),
    latencyMs: readNumber(row.latency_ms),
    answerPayload,
    exportData,
    createdAt: readString(row.created_at),
    updatedAt: readString(row.updated_at),
  };
}

export function serializeAnswerText(payload: AskAnswerPayload) {
  return payload.blocks.map((block) => block.text).join("\n\n").trim();
}

export function buildThreadTitle(questionText: string) {
  const trimmed = questionText.trim();
  return trimmed.length > 80 ? `${trimmed.slice(0, 77)}...` : trimmed;
}
