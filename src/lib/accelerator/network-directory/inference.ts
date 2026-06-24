import { generateJsonCompletion } from "@/lib/ai/client";
import type { AcceleratorNetworkDirectoryMatch, AcceleratorNetworkDirectoryProfile } from "./types";
import {
  buildCandidateProfiles,
  buildFallbackResult,
  buildInferenceFallbackMatches,
  normalizeAiMatches,
  readString,
  summarizeProfile,
} from "./inference-helpers";
import type {
  AcceleratorNetworkDirectoryInferenceResult,
  AiInferencePayload,
} from "./inference-types";

const DEFAULT_AI_MODEL = "gpt-4o-mini";

export type { AcceleratorNetworkDirectoryInferenceResult } from "./inference-types";

export async function inferAcceleratorNetworkDirectoryMatches(args: {
  tenantId: string;
  tenantName: string;
  profiles: AcceleratorNetworkDirectoryProfile[];
  query?: string;
  sourceProfile?: AcceleratorNetworkDirectoryProfile | null;
  limit?: number | null;
  fallbackMatches?: AcceleratorNetworkDirectoryMatch[];
}): Promise<AcceleratorNetworkDirectoryInferenceResult> {
  const query = args.query?.trim() ?? "";
  const sourceProfile = args.sourceProfile ?? null;
  const fallbackMatches = buildInferenceFallbackMatches({
    profiles: args.profiles,
    query,
    sourceProfile,
    fallbackMatches: args.fallbackMatches,
  });
  const slicedFallback = args.limit && args.limit > 0
    ? fallbackMatches.slice(0, args.limit)
    : fallbackMatches;

  if ((!query && !sourceProfile) || (query.length > 0 && query.length < 3 && !sourceProfile)) {
    return buildFallbackResult(slicedFallback);
  }

  const candidates = buildCandidateProfiles({
    profiles: args.profiles,
    fallbackMatches,
    sourceProfile,
  });
  if (candidates.length === 0) {
    return buildFallbackResult(slicedFallback);
  }

  try {
    const completion = await generateJsonCompletion<AiInferencePayload>({
      tenantId: args.tenantId,
      purpose: "accelerator_network_directory_match_inference",
      preferredProviders: ["openai", "anthropic"],
      modelByProvider: {
        openai: process.env.OPENAI_ACCELERATOR_MATCH_MODEL || DEFAULT_AI_MODEL,
      },
      temperature: 0.15,
      maxTokens: 1200,
      systemPrompt: [
        "You rank founder-to-founder networking matches inside an accelerator directory.",
        "Use only the provided candidate data.",
        "Return JSON only in the shape { searchSummary, matches: [{ profileId, score, relationshipSummary, reasons, matchedSignals }] }.",
        "Only include profileId values from the provided candidates.",
        "Score each match from 0 to 100.",
        "Prefer candidates who can directly help with the source founder's current needs, align to the search query, offer reciprocal value, and share useful stage, industry, cohort, or location context.",
        "Set searchSummary to one concise sentence explaining the strongest pattern you used to rank the results.",
        "Keep relationshipSummary to one or two concise sentences.",
        "Keep reasons to short factual statements grounded in the provided metadata.",
        "Do not invent biographies, traction, or relationships.",
      ].join(" "),
      messages: [{
        role: "user",
        trust: "trusted",
        content: JSON.stringify({
          tenantName: args.tenantName,
          query: query || null,
          sourceProfile: sourceProfile ? summarizeProfile(sourceProfile) : null,
          candidates: candidates.map((profile) => summarizeProfile(profile)),
        }),
      }],
      metadata: {
        tenantName: args.tenantName,
        query: query || null,
        sourceProfileId: sourceProfile?.id ?? null,
        candidateCount: candidates.length,
      },
    });

    const aiMatches = normalizeAiMatches({
      raw: completion.value,
      candidates,
      fallbackMatches,
      limit: args.limit && args.limit > 0 ? args.limit : null,
      provider: completion.provider,
      model: completion.model,
    });
    const usedIds = new Set(aiMatches.map((match) => match.profile.id));
    const supplementedMatches = [...aiMatches];

    for (const fallback of fallbackMatches) {
      if (usedIds.has(fallback.profile.id)) continue;
      supplementedMatches.push(fallback);
      if (args.limit && args.limit > 0 && supplementedMatches.length >= args.limit) break;
    }

    return {
      matches: supplementedMatches,
      mode: aiMatches.length > 0 ? "ai" : "rules",
      provider: aiMatches.length > 0 ? completion.provider : null,
      model: aiMatches.length > 0 ? completion.model : null,
      auditId: aiMatches.length > 0 ? completion.auditId : null,
      summary: aiMatches.length > 0 ? readString(completion.value?.searchSummary) : null,
    };
  } catch (error) {
    console.error("[accelerator-network-directory] AI inference failed:", error);
    return buildFallbackResult(slicedFallback);
  }
}
