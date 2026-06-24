import type { FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  isPortfolioMutationSource,
  readPortfolioSourceTrustTier,
  resolvePortfolioSourceTrustTier,
} from "@/lib/accelerator/portfolio/source-policy";
import {
  FOUNDER_HISTORY_TRACKED_FIELDS,
  type FounderHistoryTrackedField,
} from "./schema";

const TRACKED_FIELDS_BY_DRAFT_KEY: Partial<Record<keyof FounderProfileDraft, readonly FounderHistoryTrackedField[]>> = {
  founderBio: ["founderBio"],
  startupOneLiner: ["headline"],
  pitchSummary: ["headline"],
  startupStage: ["stage"],
  revenueStatus: ["revenueStatus"],
  startupIndustries: ["industries"],
  openToSelections: ["openTo"],
  supportAreas: ["supportAreas"],
  supportQuestions: ["supportQuestions"],
  mentorExpertise: ["mentorExpertise"],
  strengths: ["strengths", "expertiseOffered"],
  growthAreas: ["growthAreas"],
  programGoals: ["goals"],
  qualitiesSought: ["qualitiesSought"],
} satisfies Partial<Record<keyof FounderProfileDraft, readonly FounderHistoryTrackedField[]>>;

const TRACKED_FIELDS_BY_CANONICAL_PREFIX: ReadonlyArray<{
  prefix: string;
  fields: readonly FounderHistoryTrackedField[];
}> = [
  { prefix: "identity.summary", fields: ["headline"] },
  { prefix: "venture.oneLiner", fields: ["headline"] },
  { prefix: "snapshot.bio", fields: ["founderBio"] },
  { prefix: "venture.stage", fields: ["stage"] },
  { prefix: "venture.revenueStatus", fields: ["revenueStatus"] },
  { prefix: "venture.industries", fields: ["industries"] },
  { prefix: "networkIntent.openTo", fields: ["openTo"] },
  { prefix: "networkIntent.supportAreas", fields: ["supportAreas"] },
  { prefix: "networkIntent.supportQuestions", fields: ["supportQuestions"] },
  { prefix: "networkIntent.mentorExpertise", fields: ["mentorExpertise"] },
  { prefix: "snapshot.strengths", fields: ["strengths", "expertiseOffered"] },
  { prefix: "snapshot.growthAreas", fields: ["growthAreas"] },
  { prefix: "program.goals", fields: ["goals"] },
  { prefix: "networkIntent.qualitiesSought", fields: ["qualitiesSought"] },
];

const TRACKED_FIELDS_BY_WIDGET_ID: Record<string, readonly FounderHistoryTrackedField[]> = {
  founder_snapshot: ["founderBio", "strengths", "expertiseOffered", "growthAreas"],
  metric_strip: ["stage", "revenueStatus"],
  venture_summary: ["headline", "industries"],
  program_goals: ["goals"],
  open_to: [
    "openTo",
    "supportAreas",
    "supportQuestions",
    "mentorExpertise",
    "qualitiesSought",
  ],
};

const HISTORY_EVENT_TYPES = [
  "founder_questionnaire_submitted",
  "founder_context_submitted",
  "founder_ai_enrichment_proposed",
  "founder_ai_enrichment_confirmed",
  "founder_ai_enrichment_edited",
  "founder_ai_enrichment_rejected",
  "founder_ai_enrichment_reverted",
  "founder_portal_updated",
  "operator_proposal_approved",
  "operator_proposal_rejected",
  "operator_proposal_edited",
  "operator_proposal_deferred",
  "accelerator_founder_network_outcome_recorded",
] as const;

export function listFounderHistoryEventTypes() {
  return [...HISTORY_EVENT_TYPES];
}

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((entry) => readString(entry))
        .filter((entry): entry is string => Boolean(entry))
    : [];
}

export function unique<T>(values: readonly T[]) {
  return [...new Set(values)];
}

function readProposalSourceTrustTierFromPayload(payload: Record<string, unknown>) {
  const metadata = asRecord(payload.metadata);
  const explicitTrustTier = readPortfolioSourceTrustTier(
    payload.portfolioMutationTrustTier ?? metadata.sourceTrustTier ?? payload.sourceTrustTier,
  );
  if (explicitTrustTier) {
    return explicitTrustTier;
  }

  const source = readString(payload.portfolioMutationSource)
    ?? readString(metadata.source)
    ?? readString(payload.source);
  return isPortfolioMutationSource(source)
    ? resolvePortfolioSourceTrustTier(source)
    : null;
}

export function isAiLabeledProposalPayload(payload: Record<string, unknown>) {
  const trustTier = readProposalSourceTrustTierFromPayload(payload);
  return trustTier === null || trustTier === "ai_inferred_unconfirmed";
}

export function readTrackedFieldsFromDraftKey(value: unknown) {
  const draftKey = readString(value);
  if (!draftKey) return [];
  return [...(TRACKED_FIELDS_BY_DRAFT_KEY[draftKey as keyof FounderProfileDraft] ?? [])];
}

export function readTrackedFieldsFromCanonicalPath(value: unknown) {
  const canonicalPath = readString(value);
  if (!canonicalPath) return [];

  return TRACKED_FIELDS_BY_CANONICAL_PREFIX.flatMap((entry) => (
    canonicalPath.startsWith(entry.prefix) ? [...entry.fields] : []
  ));
}

export function readTrackedFieldsFromWidgetId(value: unknown) {
  const widgetId = readString(value);
  if (!widgetId) return [];
  return [...(TRACKED_FIELDS_BY_WIDGET_ID[widgetId] ?? [])];
}

export function collectTrackedFieldsFromPayload(payload: Record<string, unknown>) {
  const trackedFields = unique([
    ...readTrackedFieldsFromWidgetId(payload.widgetId),
    ...readStringArray(payload.widgetIds).flatMap((widgetId) => readTrackedFieldsFromWidgetId(widgetId)),
    ...readStringArray(payload.changedCanonicalPaths).flatMap((canonicalPath) => readTrackedFieldsFromCanonicalPath(canonicalPath)),
    ...readStringArray(payload.sections).flatMap((section) => (
      section.includes(".")
        ? readTrackedFieldsFromCanonicalPath(section)
        : readTrackedFieldsFromWidgetId(section)
    )),
    ...(Array.isArray(payload.changes)
      ? payload.changes.flatMap((entry) => {
          const change = asRecord(entry);
          return unique([
            ...readTrackedFieldsFromDraftKey(change.draftKey),
            ...readTrackedFieldsFromCanonicalPath(change.canonicalPath),
          ]);
        })
      : []),
  ]);

  return trackedFields.filter((fieldKey): fieldKey is FounderHistoryTrackedField => (
    (FOUNDER_HISTORY_TRACKED_FIELDS as readonly string[]).includes(fieldKey)
  ));
}
