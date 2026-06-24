import type { LiveFounderMemberSuggestionResult } from "@/lib/accelerator/assistant/live-member-suggestions";
import type { AcceleratorPortfolioAssistantConnectionSuggestion } from "./portfolio-assistant-types";

export const CONNECTION_SUGGESTION_TIMEOUT_MS = 6_000;

export type ConnectionSuggestionContext = {
  summaryText: string;
  matches: AcceleratorPortfolioAssistantConnectionSuggestion[];
};

type ConnectionSuggestionsResponse = {
  matches?: Array<{
    score?: string;
    reasons?: string[];
    profile?: {
      founderName?: string;
      founderRole?: string | null;
      headline?: string | null;
      startupName?: string;
    };
  }>;
};

export function shouldLoadConnectionSuggestions(message: string | null) {
  if (!message) return false;

  const normalized = message.toLowerCase();
  return [
    "connect",
    "connection",
    "connections",
    "intro",
    "intros",
    "introduce",
    "match",
    "matches",
    "mentor",
    "mentors",
    "network",
    "meet next",
    "who should",
  ].some((keyword) => normalized.includes(keyword));
}

export function shouldLoadMemberSuggestions(message: string | null) {
  if (!message) return false;

  const normalized = message.toLowerCase();
  if (normalized.includes("mentor")) {
    return false;
  }

  return /\b(should meet|who should .* meet|meet next|meet|intro|introduce|introductions?|connection|connections|connect|peer intro|peer match|strongest next connection)\b/i.test(message);
}

export function buildMemberSuggestionSummaryText(result: LiveFounderMemberSuggestionResult) {
  if (result.status === "not_requested") {
    return "No founder-to-founder member suggestions were requested for this question.";
  }

  if (result.suggestions.length === 0) {
    return result.message ?? "No grounded founder-to-founder member suggestions cleared the current evidence bar.";
  }

  return [
    result.message ? `Note: ${result.message}` : null,
    ...result.suggestions.map((suggestion, index) => (
      `${index + 1}. ${suggestion.founderName} — ${suggestion.startupName}\nConfidence: ${suggestion.confidenceLabel}\nReasons: ${suggestion.reasons.join("; ")}\nEvidence count: ${suggestion.evidenceCount}${suggestion.warningLabel ? `\nWarning: ${suggestion.warningLabel}` : ""}`
    )),
  ].filter(Boolean).join("\n");
}

function buildForwardedHeaders(request: Request) {
  const headers: Record<string, string> = {
    "content-type": "application/json",
  };

  const forwardedKeys = ["cookie", "authorization", "host", "x-forwarded-host", "user-agent"] as const;
  for (const key of forwardedKeys) {
    const value = request.headers.get(key);
    if (value) {
      headers[key] = value;
    }
  }

  return headers;
}

export async function loadConnectionSuggestionContext(args: {
  request: Request;
  tenantSlug: string | null;
  fromSlug: string;
  accessPortalSlug?: string | null;
  token?: string | null;
  invite?: string | null;
  enabled: boolean;
}): Promise<ConnectionSuggestionContext> {
  if (!args.enabled || !args.tenantSlug) {
    return {
      summaryText: "",
      matches: [],
    };
  }

  try {
    const endpoint = new URL("/api/accelerator/network-directory/infer", args.request.url);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: buildForwardedHeaders(args.request),
      body: JSON.stringify({
        tenantSlug: args.tenantSlug,
        fromSlug: args.fromSlug,
        accessPortalSlug: args.accessPortalSlug ?? args.fromSlug,
        token: args.token,
        invite: args.invite,
        limit: 3,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(CONNECTION_SUGGESTION_TIMEOUT_MS),
    });

    if (!response.ok) {
      return {
        summaryText: "",
        matches: [],
      };
    }

    const payload = await response.json() as ConnectionSuggestionsResponse;
    const matches = (payload.matches ?? [])
      .flatMap((match) => {
        const founderName = match.profile?.founderName?.trim() ?? "";
        const startupName = match.profile?.startupName?.trim() ?? "";
        if (!founderName && !startupName) return [];

        return [{
          founderName: founderName || "Unknown founder",
          founderRole: typeof match.profile?.founderRole === "string" ? match.profile.founderRole.trim() || null : null,
          headline: typeof match.profile?.headline === "string" ? match.profile.headline.trim() || null : null,
          startupName: startupName || "Unknown startup",
          score: match.score?.trim() || "Match",
          reasons: Array.isArray(match.reasons)
            ? match.reasons.filter((reason) => typeof reason === "string" && reason.trim().length > 0).slice(0, 3)
            : [],
        }] satisfies AcceleratorPortfolioAssistantConnectionSuggestion[];
      });

    if (matches.length === 0) {
      return {
        summaryText: "",
        matches: [],
      };
    }

    return {
      summaryText: [
        "[Connection suggestions]",
        ...matches.map((match, index) => {
          const reasons = match.reasons.length > 0 ? `Reasons: ${match.reasons.join("; ")}` : "Reasons: not provided";
          return `${index + 1}. ${match.founderName} — ${match.startupName}\nScore: ${match.score}\n${reasons}`;
        }),
      ].join("\n"),
      matches,
    };
  } catch {
    return {
      summaryText: "",
      matches: [],
    };
  }
}
