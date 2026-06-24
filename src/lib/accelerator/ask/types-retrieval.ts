import type {
  AskCitationRef,
  AskRetrievalQuestionClass,
} from "./types-core";

export type AskRetrievalFacetSet = {
  founderPortalIds: readonly string[];
  mentorIds: readonly string[];
  cohortLabels: readonly string[];
  stageLabels: readonly string[];
  industries: readonly string[];
  locations: readonly string[];
  recencyDays?: number | null;
};

export type AskRetrievalQuery = {
  rawQuestion: string;
  normalizedQuestion: string;
  questionClass: AskRetrievalQuestionClass;
  requestedOutcome: string;
  relationshipKind?: "founder_intro" | "mentor_match" | "campaign_target" | null;
  hardFilters: AskRetrievalFacetSet;
  softHints: readonly string[];
};

export type AskRetrievalDoc = {
  docId: string;
  kind:
    | "founder_profile"
    | "founder_need"
    | "founder_activity"
    | "founder_change"
    | "founder_recommendation"
    | "founder_insight"
    | "mentor_capability"
    | "mentor_assignment_context"
    | "campaign_segment"
    | "cohort_theme";
  entityType: "founder" | "mentor" | "cohort" | "campaign_segment";
  entityId: string;
  relatedPortalIds: readonly string[];
  relatedMentorIds: readonly string[];
  cohortLabels: readonly string[];
  stageLabels: readonly string[];
  industries: readonly string[];
  locations: readonly string[];
  title: string;
  summary: string;
  canonicalText: string;
  freshnessAt: string | null;
  evidenceStrength: number;
  citation: AskCitationRef | null;
};

export type AskRetrievalCandidate = {
  id: string;
  entityType: AskRetrievalDoc["entityType"];
  entityId: string;
  score: number;
  reasonSummary: string;
  supportDocIds: readonly string[];
};

export type AskRelationshipCandidate = {
  id: string;
  sourceEntityType: "founder" | "mentor";
  sourceEntityId: string;
  targetEntityType: "founder" | "mentor";
  targetEntityId: string;
  relationKind: "founder_intro" | "mentor_match" | "campaign_target";
  title: string;
  score: number;
  reasons: readonly string[];
  supportDocIds: readonly string[];
  conflictFlags: readonly string[];
};

export type AskEvidenceBundle = {
  query: AskRetrievalQuery;
  docs: readonly AskRetrievalDoc[];
  entityCandidates: readonly AskRetrievalCandidate[];
  relationshipCandidates: readonly AskRelationshipCandidate[];
};

export type AskRetrievalDiagnostics = {
  questionClass: AskRetrievalQuestionClass;
  totalDocCount: number;
  matchedDocCount: number;
  evidenceDocCount: number;
  entityCandidateCount: number;
  relationshipCandidateCount: number;
  evidenceTypeCount: number;
  ambiguityFlags: readonly string[];
  conflictFlags: readonly string[];
  minimumEvidenceSatisfied: boolean;
};
