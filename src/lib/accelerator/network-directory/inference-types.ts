import type {
  AcceleratorNetworkDirectoryInferenceMode,
  AcceleratorNetworkDirectoryMatch,
} from "./types";

export type AiCandidateSummary = {
  id: string;
  founderName: string;
  startupName: string;
  headline: string | null;
  stage: string | null;
  cohort: string | null;
  founderLocation: string | null;
  industries: string[];
  openTo: string[];
  supportAreas: string[];
  mentorExpertise: string[];
  expertiseOffered: string[];
  peerTopics: string[];
  strengths: string[];
  growthAreas: string[];
  goals: string[];
  qualitiesSought: string[];
  currentTools: string[];
};

export type AiInferenceMatch = {
  profileId?: unknown;
  score?: unknown;
  relationshipSummary?: unknown;
  reasons?: unknown;
  matchedSignals?: unknown;
};

export type AiInferencePayload = {
  matches?: unknown;
  searchSummary?: unknown;
};

export type AcceleratorNetworkDirectoryInferenceResult = {
  matches: AcceleratorNetworkDirectoryMatch[];
  mode: AcceleratorNetworkDirectoryInferenceMode;
  provider: string | null;
  model: string | null;
  auditId: string | null;
  summary: string | null;
};
