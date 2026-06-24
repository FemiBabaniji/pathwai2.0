import type {
  AskFallbackEvidenceRef,
  AskRetrievalDoc,
  AskRetrievalQuestionClass,
} from "../types";

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
    : [];
}

export function readLimit(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(1, Math.min(16, Math.round(value)))
    : fallback;
}

export function readKinds(value: unknown) {
  return Array.isArray(value)
    ? value.filter((entry): entry is AskFallbackEvidenceRef["kind"] => (
      entry === "founder"
      || entry === "data_pack"
      || entry === "mentor"
      || entry === "insight"
      || entry === "recommendation"
      || entry === "campaign_segment"
      || entry === "history"
      || entry === "activity"
      || entry === "document"
    ))
    : [];
}

export function mapEvidenceKindsToDocKinds(kinds: readonly AskFallbackEvidenceRef["kind"][]) {
  const docKinds = new Set<AskRetrievalDoc["kind"]>();
  for (const kind of kinds) {
    if (kind === "founder") {
      docKinds.add("founder_profile");
      docKinds.add("founder_need");
    } else if (kind === "data_pack") {
      docKinds.add("founder_profile");
    } else if (kind === "mentor") {
      docKinds.add("mentor_capability");
      docKinds.add("mentor_assignment_context");
    } else if (kind === "insight") {
      docKinds.add("founder_insight");
      docKinds.add("cohort_theme");
    } else if (kind === "recommendation") {
      docKinds.add("founder_recommendation");
    } else if (kind === "campaign_segment") {
      docKinds.add("campaign_segment");
    } else if (kind === "history") {
      docKinds.add("founder_change");
    } else if (kind === "activity" || kind === "document") {
      docKinds.add("founder_activity");
    }
  }

  return [...docKinds];
}

export function searchLabel(questionClass: AskRetrievalQuestionClass) {
  if (questionClass === "matchmaking") return "Searched matchmaking evidence";
  if (questionClass === "mentor_fit") return "Searched mentor-fit evidence";
  if (questionClass === "campaign_targeting") return "Searched campaign-targeting evidence";
  if (questionClass === "response_status") return "Searched response-status evidence";
  if (questionClass === "theme_clustering") return "Searched cohort-theme evidence";
  if (questionClass === "help_needed") return "Searched help-needed evidence";
  if (questionClass === "status_lookup") return "Searched founder-status evidence";
  if (questionClass === "recent_change_scan") return "Searched recent-change evidence";
  return "Searched normalized snapshot evidence";
}
