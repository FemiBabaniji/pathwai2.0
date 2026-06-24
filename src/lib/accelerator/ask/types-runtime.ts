import type { FounderNotificationCampaignPurpose } from "@/lib/accelerator/notifications/founder-campaigns";
import type {
  AskAction,
  AskAgentSpecialist,
  AskAgentToolName,
  AskAnswerBlock,
  AskAnswerStatus,
  AskArtifact,
  AskCitationRef,
  AskConfidenceLabel,
  AskDeferredIntentId,
  AskExecutionStep,
  AskIntentId,
  AskResolutionConfidence,
  AskRoutingDecision,
  AskStreamStep,
} from "./types-core";
import type { AskRetrievalDiagnostics } from "./types-retrieval";

export type AskGenerationMetadata = {
  mode: "deterministic" | "llm_fallback" | "agentic_reviewed";
  provider?: string | null;
  model?: string | null;
  auditId?: string | null;
};

export type AskAgentTraceStep = {
  id: string;
  specialist: AskAgentSpecialist;
  label: string;
  detail?: string | null;
  toolName?: AskAgentToolName | null;
  countLabel?: string | null;
  provider?: string | null;
  model?: string | null;
  auditId?: string | null;
  durationMs?: number | null;
};

export type AskAgentTrace = {
  routingReason: string;
  steps: readonly AskAgentTraceStep[];
};

export type AskExportData = {
  filename: string;
  columns: readonly {
    key: string;
    label: string;
  }[];
  rows: readonly Record<string, string | number | null>[];
};

export type AskAnswerScope = {
  surface: "operator_ask" | "portal_assistant";
  level: "portfolio" | "cohort" | "founder";
  label: string;
  founderPortalIds: readonly string[];
  founderPortalId?: string | null;
  cohortLabel?: string | null;
  strictFounderScoped: boolean;
};

export type AskAnswerPayload = {
  questionText: string;
  intentId: AskIntentId | AskDeferredIntentId | "unsupported";
  status: AskAnswerStatus;
  title: string;
  scopeSummary: string;
  scope?: AskAnswerScope;
  freshness: {
    generatedAt: string | null;
    label: string;
    warning?: string | null;
  };
  confidence: {
    label: AskConfidenceLabel;
    score: number | null;
    rationale: string;
  };
  blocks: readonly AskAnswerBlock[];
  executionSteps: readonly AskExecutionStep[];
  citations: readonly AskCitationRef[];
  artifacts: readonly AskArtifact[];
  actions: readonly AskAction[];
  generation?: AskGenerationMetadata;
  agentTrace?: AskAgentTrace | null;
  retrievalDiagnostics?: AskRetrievalDiagnostics | null;
  exportData?: AskExportData | null;
};

export type AskResolutionContext = {
  cohortLabel?: string | null;
  founderPortalId?: string | null;
  founderName?: string | null;
  startupName?: string | null;
  campaignPurpose?: FounderNotificationCampaignPurpose | null;
};

export type AskIntentResolution = {
  queryText: string;
  normalizedQuery: string;
  intentId: AskIntentId | AskDeferredIntentId | "unsupported";
  status: AskAnswerStatus;
  routing: AskRoutingDecision;
  routingReason: string;
  resolutionConfidence: AskResolutionConfidence;
  title: string;
  reason?: string | null;
  context: AskResolutionContext;
  matchedPortalIds: readonly string[];
};

export type AskFallbackEvidenceRef = AskCitationRef & {
  relatedPortalIds?: readonly string[];
  promptText: string;
  score?: number | null;
};

export type AskFallbackEvidence = {
  tenantSummary: string;
  freshnessLabel: string;
  freshnessWarning?: string | null;
  supportedActions: readonly string[];
  refs: readonly AskFallbackEvidenceRef[];
};

export type AskLlmFallbackDraft = {
  status?: AskAnswerStatus;
  scopeSummary?: string;
  confidenceLabel?: AskConfidenceLabel;
  confidenceRationale?: string;
  blocks?: readonly {
    paragraph?: string;
    citationIds?: readonly string[];
  }[];
};

export type AskThreadSummary = {
  id: string;
  title: string;
  latestQuestionText: string | null;
  latestIntentId: string | null;
  latestStatus: AskAnswerStatus | "idle";
  latestConfidenceLabel: AskConfidenceLabel | null;
  latestMessageAt: string | null;
  messageCount: number;
  saved: boolean;
  exportCount: number;
  lastExportedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AskMessageRecord = {
  id: string;
  role: "user" | "assistant";
  contentText: string;
  questionText: string | null;
  resolvedIntentId: string | null;
  answerStatus: AskAnswerStatus | null;
  confidenceLabel: AskConfidenceLabel | null;
  confidenceScore: number | null;
  scopeSummary: string | null;
  freshnessLabel: string | null;
  freshnessGeneratedAt: string | null;
  latencyMs: number | null;
  answerPayload: AskAnswerPayload | null;
  exportData: AskExportData | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AskThreadDetail = {
  thread: AskThreadSummary;
  messages: readonly AskMessageRecord[];
  latestAssistantMessage: AskMessageRecord | null;
};

export type AskStreamEvent =
  | {
      type: "start";
      questionText: string;
      threadId: string | null;
    }
  | {
      type: "snapshot_loaded";
      founderCount: number;
      freshnessLabel: string;
      generatedAt: string | null;
      mentorCount: number;
    }
  | {
      type: "step_started";
      step: AskStreamStep;
    }
  | {
      type: "step_completed";
      step: AskStreamStep;
    }
  | {
      type: "answer_block";
      block: AskAnswerBlock;
      index: number;
    }
  | {
      type: "artifact";
      artifact: AskArtifact;
      index: number;
    }
  | {
      type: "actions";
      actions: readonly AskAction[];
    }
  | {
      type: "complete";
      detail: AskThreadDetail;
      latencyMs: number;
    }
  | {
      type: "error";
      message: string;
    };
