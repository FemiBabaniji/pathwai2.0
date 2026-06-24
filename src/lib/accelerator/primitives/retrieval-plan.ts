import { compareAcceleratorRetrievalTimes } from "./time";

export const ACCELERATOR_RETRIEVAL_PLAN_SCHEMA = "accelerator.retrieval_plan";
export const ACCELERATOR_RETRIEVAL_PLAN_VERSION = 1;

export type AcceleratorRetrievalIntent =
  | "general"
  | "document_grounded"
  | "recent_activity"
  | "questionnaire"
  | "mcp_context";

export type AcceleratorRetrievalSource =
  | "portal_block_index"
  | "document_index"
  | "portal_ledger"
  | "questionnaire_store"
  | "portal_data_pack";

export type AcceleratorRetrievalPlan = {
  schema: typeof ACCELERATOR_RETRIEVAL_PLAN_SCHEMA;
  version: typeof ACCELERATOR_RETRIEVAL_PLAN_VERSION;
  query: string | null;
  intent: AcceleratorRetrievalIntent;
  scope: {
    tenantId: string | null;
    portalId: string | null;
    actorId: string | null;
    actorClass: string | null;
    surface: string | null;
    redactionMode: "redacted" | "raw";
  };
  visibility: "redacted" | "raw";
  timeWindowDays: number | null;
  evidenceBudget: {
    maxPockets: number;
    maxChunks: number;
    maxLedgerEvents: number;
    maxQuestionnaireLines: number;
  };
  outputs: {
    blockPockets: boolean;
    documentChunks: boolean;
    ledgerEvents: boolean;
    citations: boolean;
    projectionFreshnessWarnings: boolean;
  };
  sourceOrder: readonly AcceleratorRetrievalSource[];
  freshness: ReturnType<typeof compareAcceleratorRetrievalTimes>;
};

function inferIntent(query: string | null | undefined): AcceleratorRetrievalIntent {
  const normalized = query?.toLowerCase() ?? "";
  if (/\b(document|deck|file|pdf|citation|source)\b/.test(normalized)) return "document_grounded";
  if (/\b(recent|latest|this week|fresh|activity)\b/.test(normalized)) return "recent_activity";
  if (/\b(questionnaire|answer|request|response)\b/.test(normalized)) return "questionnaire";
  if (/\b(pocket|mcp|context)\b/.test(normalized)) return "mcp_context";
  return "general";
}

export function buildAcceleratorRetrievalPlan(args: {
  query?: string | null;
  intent?: AcceleratorRetrievalIntent | null;
  tenantId?: string | null;
  portalId?: string | null;
  actorId?: string | null;
  actorClass?: string | null;
  surface?: string | null;
  redactionMode?: "redacted" | "raw" | null;
  visibility?: "redacted" | "raw" | null;
  timeWindowDays?: number | null;
  maxEvidenceItems?: number | null;
  occurredAt?: string | null;
  indexedAt?: string | null;
  embeddedAt?: string | null;
  advertisedAt?: string | null;
} = {}): AcceleratorRetrievalPlan {
  const intent = args.intent ?? inferIntent(args.query);
  const maxEvidenceItems = Math.max(1, args.maxEvidenceItems ?? 12);
  const sourceOrder: readonly AcceleratorRetrievalSource[] = intent === "document_grounded"
    ? ["document_index", "portal_block_index", "portal_data_pack", "portal_ledger", "questionnaire_store"]
    : intent === "recent_activity"
      ? ["portal_ledger", "portal_block_index", "questionnaire_store", "portal_data_pack", "document_index"]
      : intent === "questionnaire"
        ? ["questionnaire_store", "portal_block_index", "portal_ledger", "portal_data_pack", "document_index"]
        : ["portal_block_index", "document_index", "portal_ledger", "questionnaire_store", "portal_data_pack"];

  return {
    schema: ACCELERATOR_RETRIEVAL_PLAN_SCHEMA,
    version: ACCELERATOR_RETRIEVAL_PLAN_VERSION,
    query: args.query ?? null,
    intent,
    scope: {
      tenantId: args.tenantId ?? null,
      portalId: args.portalId ?? null,
      actorId: args.actorId ?? null,
      actorClass: args.actorClass ?? null,
      surface: args.surface ?? null,
      redactionMode: args.redactionMode ?? args.visibility ?? "redacted",
    },
    visibility: args.visibility ?? args.redactionMode ?? "redacted",
    timeWindowDays: args.timeWindowDays ?? 90,
    evidenceBudget: {
      maxPockets: maxEvidenceItems,
      maxChunks: Math.max(1, Math.floor(maxEvidenceItems / 2)),
      maxLedgerEvents: Math.max(1, Math.floor(maxEvidenceItems / 3)),
      maxQuestionnaireLines: Math.max(4, maxEvidenceItems),
    },
    outputs: {
      blockPockets: sourceOrder.includes("portal_block_index"),
      documentChunks: sourceOrder.includes("document_index"),
      ledgerEvents: sourceOrder.includes("portal_ledger"),
      citations: sourceOrder.includes("document_index") || sourceOrder.includes("portal_block_index"),
      projectionFreshnessWarnings: true,
    },
    sourceOrder,
    freshness: compareAcceleratorRetrievalTimes({
      occurredAt: args.occurredAt ?? null,
      indexedAt: args.indexedAt ?? null,
      embeddedAt: args.embeddedAt ?? null,
      advertisedAt: args.advertisedAt ?? null,
    }),
  };
}

export function orderByAcceleratorRetrievalPlan<T extends { source: string }>(
  plan: AcceleratorRetrievalPlan,
  items: readonly T[],
) {
  const order = new Map(plan.sourceOrder.map((source, index) => [source, index]));
  return [...items].sort((left, right) => (
    (order.get(left.source as AcceleratorRetrievalSource) ?? Number.MAX_SAFE_INTEGER)
    - (order.get(right.source as AcceleratorRetrievalSource) ?? Number.MAX_SAFE_INTEGER)
  ));
}
