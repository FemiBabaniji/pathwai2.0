import type { AiProvider } from "@/lib/ai/types";
import type {
  AskAgentSpecialist,
  AskAgentToolName,
  AskAnswerBlock,
  AskAnswerStatus,
  AskConfidenceLabel,
  AskFallbackEvidenceRef,
  AskRetrievalCandidate,
  AskRetrievalDiagnostics,
  AskRetrievalQuery,
  AskRelationshipCandidate,
} from "../types";

export type AskAgentToolRequest = {
  tool: AskAgentToolName;
  args: Record<string, unknown>;
};

export type AskAgentPlannerDraft = {
  summary?: string;
  routingRationale?: string;
  reasoningFocus?: string;
  retrievalPasses?: readonly {
    goal?: string;
    requests?: readonly {
      tool?: string;
      args?: Record<string, unknown>;
    }[];
  }[];
};

export type AskAgentReasoningDraft = {
  status?: AskAnswerStatus;
  scopeSummary?: string;
  confidenceLabel?: AskConfidenceLabel;
  confidenceRationale?: string;
  evidenceSufficient?: boolean;
  evidenceGap?: string | null;
  findings?: readonly {
    paragraph?: string;
    citationIds?: readonly string[];
  }[];
};

export type AskAgentSynthesisDraft = {
  status?: AskAnswerStatus;
  scopeSummary?: string;
  confidenceLabel?: AskConfidenceLabel;
  confidenceRationale?: string;
  blocks?: readonly {
    paragraph?: string;
    citationIds?: readonly string[];
  }[];
};

export type AskAgentToolResult = {
  tool: AskAgentToolName;
  label: string;
  detail?: string | null;
  refs: readonly AskFallbackEvidenceRef[];
  retrievalQuery?: AskRetrievalQuery | null;
  retrievalDiagnostics?: AskRetrievalDiagnostics | null;
  entityCandidates?: readonly AskRetrievalCandidate[];
  relationshipCandidates?: readonly AskRelationshipCandidate[];
};

export type AskAgentAiStepMeta = {
  provider: AiProvider;
  model: string;
  auditId: string | null;
  durationMs: number;
};

export type AskAgentTraceAccumulatorStep = {
  id: string;
  specialist: AskAgentSpecialist;
  label: string;
  detail?: string | null;
  toolName?: AskAgentToolName | null;
  countLabel?: string | null;
  provider?: AiProvider | null;
  model?: string | null;
  auditId?: string | null;
  durationMs?: number | null;
};

export type AskAgentReasoningResult = {
  status: AskAnswerStatus;
  scopeSummary: string;
  confidenceLabel: AskConfidenceLabel;
  confidenceRationale: string;
  evidenceSufficient: boolean;
  evidenceGap: string | null;
  findings: readonly AskAnswerBlock[];
};
