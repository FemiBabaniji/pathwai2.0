import { generateJsonCompletion } from "@/lib/ai/client";
import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type {
  AskAgentToolName,
  AskIntentResolution,
} from "../types";
import {
  askModelByProvider,
  readString,
} from "./shared";
import type {
  AskAgentAiStepMeta,
  AskAgentPlannerDraft,
  AskAgentToolRequest,
} from "./types";

const SUPPORTED_AGENT_TOOLS = [
  "search_snapshot",
  "load_founder",
  "load_mentor",
  "load_activity",
  "load_insights",
  "load_recommendations",
  "load_campaign_segments",
] as const satisfies readonly AskAgentToolName[];

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function isToolName(value: unknown): value is AskAgentToolName {
  return typeof value === "string" && SUPPORTED_AGENT_TOOLS.includes(value as AskAgentToolName);
}

function requestHasConcreteIds(request: AskAgentToolRequest) {
  if (request.tool === "load_founder") {
    return typeof request.args.portalId === "string" && request.args.portalId.trim().length > 0;
  }
  if (request.tool === "load_mentor") {
    return typeof request.args.mentorId === "string" && request.args.mentorId.trim().length > 0;
  }
  if (
    request.tool === "load_activity"
    || request.tool === "load_insights"
    || request.tool === "load_recommendations"
    || request.tool === "load_campaign_segments"
  ) {
    return Array.isArray(request.args.refIds)
      && request.args.refIds.some((entry) => typeof entry === "string" && entry.trim().length > 0);
  }
  return true;
}

function sanitizePlannerDraft(args: {
  draft: AskAgentPlannerDraft | null | undefined;
  resolution: AskIntentResolution;
}) {
  const rawPasses = Array.isArray(args.draft?.retrievalPasses) ? args.draft?.retrievalPasses : [];
  const retrievalPasses = rawPasses
    .flatMap((pass) => {
      const requests: AskAgentToolRequest[] = Array.isArray(pass?.requests)
        ? pass.requests
          .flatMap((request: { tool?: unknown; args?: Record<string, unknown> }) => {
            if (!isToolName(request?.tool)) return [];
            const normalizedRequest = {
              tool: request.tool,
              args: readRecord(request.args),
            } satisfies AskAgentToolRequest;
            if (!requestHasConcreteIds(normalizedRequest)) {
              return [];
            }
            return [normalizedRequest];
          })
          .slice(0, 3)
        : [];
      if (requests.length === 0) return [];
      const withSearchFirst = requests.some((request: AskAgentToolRequest) => request.tool === "search_snapshot")
        ? requests
        : [{
            tool: "search_snapshot",
            args: {
              query: args.resolution.queryText,
            },
          } satisfies AskAgentToolRequest, ...requests].slice(0, 3);
      return [{
        goal: readString(pass?.goal) ?? "Retrieve the smallest evidence slice needed to answer the question.",
        requests: withSearchFirst,
      }];
    })
    .slice(0, 2);

  if (retrievalPasses.length === 0) {
    retrievalPasses.push({
      goal: "Search the snapshot for the strongest initial evidence.",
      requests: [{
        tool: "search_snapshot",
        args: {
          query: args.resolution.queryText,
        },
      }],
    });
  }

  return {
    summary: readString(args.draft?.summary) ?? "Planned a reviewed Ask run over bounded snapshot tools.",
    routingRationale: readString(args.draft?.routingRationale) ?? args.resolution.routingReason,
    reasoningFocus: readString(args.draft?.reasoningFocus) ?? "Resolve the strongest grounded answer from the retrieved evidence only.",
    retrievalPasses,
  };
}

export async function runAskAgentPlanner(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  signal?: AbortSignal;
  evidencePreview: {
    tenantSummary: string;
    freshnessLabel: string;
    founderCount: number;
    mentorCount: number;
    insightCount: number;
    recommendationCount: number;
    historyCount: number;
    activityCount: number;
    campaignSegmentCount: number;
  };
}) {
  const startedAt = Date.now();
  const completion = await generateJsonCompletion<AskAgentPlannerDraft>({
    tenantId: args.snapshot.tenantId,
    purpose: "accelerator_ask_agentic_planner",
    preferredProviders: ["openai", "anthropic"],
    modelByProvider: askModelByProvider(),
    temperature: 0.1,
    maxTokens: 800,
    systemPrompt: [
      "You are the planner specialist for a reviewed accelerator operator Ask agent.",
      "Choose only from the allowed read-only tools and plan the smallest retrieval sequence needed.",
      "search_snapshot is the primary retrieval tool and should be the first step unless concrete IDs are already known.",
      "Use load_founder or load_mentor only to expand specific candidates already surfaced by search.",
      "Use load_activity, load_insights, load_recommendations, and load_campaign_segments only when concrete refIds are already known.",
      "Return at most 2 retrieval passes and at most 3 tool requests per pass.",
      "Do not answer the user question directly.",
      "Return JSON only with keys: summary, routingRationale, reasoningFocus, retrievalPasses.",
    ].join(" "),
    messages: [{
      role: "user",
      content: [
        `Question: ${args.resolution.queryText}`,
        `Routing reason: ${args.resolution.routingReason}`,
        `Resolution confidence: ${args.resolution.resolutionConfidence}`,
        `Tenant summary: ${args.evidencePreview.tenantSummary}`,
        `Freshness: ${args.evidencePreview.freshnessLabel}`,
        `Evidence availability: founders=${args.evidencePreview.founderCount}, mentors=${args.evidencePreview.mentorCount}, insights=${args.evidencePreview.insightCount}, recommendations=${args.evidencePreview.recommendationCount}, history=${args.evidencePreview.historyCount}, activities=${args.evidencePreview.activityCount}, campaign_segments=${args.evidencePreview.campaignSegmentCount}`,
        `Named founder: ${args.resolution.context.startupName ?? "none"}`,
        `Named cohort: ${args.resolution.context.cohortLabel ?? "none"}`,
        "Allowed tools:",
        "- search_snapshot(query, kinds?, portalIds?, limit?)",
        "- load_founder(portalId)",
        "- load_mentor(mentorId)",
        "- load_activity(refIds[])",
        "- load_insights(refIds[])",
        "- load_recommendations(refIds[])",
        "- load_campaign_segments(refIds[])",
      ].join("\n"),
    }],
    metadata: {
      feature: "accelerator_ask",
      intentId: args.resolution.intentId,
      specialist: "planner",
    },
    signal: args.signal,
  });

  return {
    draft: sanitizePlannerDraft({
      draft: completion.value,
      resolution: args.resolution,
    }),
    meta: {
      provider: completion.provider,
      model: completion.model,
      auditId: completion.auditId,
      durationMs: Math.max(1, Date.now() - startedAt),
    } satisfies AskAgentAiStepMeta,
  };
}
