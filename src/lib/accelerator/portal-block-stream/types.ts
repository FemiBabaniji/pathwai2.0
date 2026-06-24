import type { AcceleratorDocumentArtifactLineage } from "@/lib/accelerator/documents/artifact-lifecycle";
import type {
  PortfolioContextSubmission,
  PortfolioEnrichmentProposal,
  PortfolioMutationSource,
} from "@/lib/accelerator/portfolio/schema";
import type { FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import type { FounderQuestionnaireBlockTokenPacket } from "@/lib/accelerator/questionnaires/block-token-stream";

export const ACCELERATOR_PORTAL_BLOCK_STREAM_SCHEMA = "accelerator.portal.block_stream";
export const ACCELERATOR_PORTAL_BLOCK_STREAM_VERSION = 1;

export type AcceleratorPortalBlockStreamKind =
  | "questionnaire_definition"
  | "questionnaire_draft"
  | "questionnaire_response"
  | "context_submission"
  | "profile_mutation"
  | "document_ingestion"
  | "document_removal";

export type AcceleratorPortalBlockKind =
  | "questionnaire_block"
  | "questionnaire_request_field"
  | "context_submission"
  | "proposal_change"
  | "profile_patch"
  | "document_asset";

export type AcceleratorPortalBlockTokenInput = {
  kind: AcceleratorPortalBlockKind;
  blockId: string;
  label: string;
  value?: string | number | boolean | null;
  ref?: string | null;
  parentRef?: string | null;
  metadata?: Record<string, unknown>;
};

export type AcceleratorPortalBlockToken = AcceleratorPortalBlockTokenInput & {
  token: string;
  index: number;
  previousHash: string | null;
  stateHash: string;
};

export type AcceleratorPortalBlockStreamPacket = {
  schema: typeof ACCELERATOR_PORTAL_BLOCK_STREAM_SCHEMA;
  version: typeof ACCELERATOR_PORTAL_BLOCK_STREAM_VERSION;
  streamId: string;
  streamKind: AcceleratorPortalBlockStreamKind;
  portalId: string | null;
  tenantId: string | null;
  source: PortfolioMutationSource | "questionnaire";
  sourceEventId: string | null;
  workflowRunId: string | null;
  actorId: string | null;
  occurredAt: string | null;
  primitiveReleaseId: string | null;
  generatedAt: string | null;
  tokens: AcceleratorPortalBlockToken[];
  blockString: string;
  headHash: string | null;
};

export type AcceleratorQuestionnaireBlockStreamArgs = {
  packet: FounderQuestionnaireBlockTokenPacket;
  portalId?: string | null;
  tenantId?: string | null;
  source?: PortfolioMutationSource | "questionnaire";
  sourceEventId?: string | null;
  workflowRunId?: string | null;
  actorId?: string | null;
  primitiveReleaseId?: string | null;
};

export type AcceleratorContextSubmissionBlockStreamArgs = {
  submission: PortfolioContextSubmission;
  proposal?: PortfolioEnrichmentProposal | null;
  portalId?: string | null;
  tenantId?: string | null;
  workflowRunId?: string | null;
  primitiveReleaseId?: string | null;
};

export type AcceleratorProfileMutationBlockStreamArgs = {
  portalId: string;
  tenantId: string;
  source: Extract<PortfolioMutationSource, "founder_portal_update" | "operator_update" | "ai_enrichment">;
  widgetId: string | null;
  updates: Partial<FounderProfileDraft>;
  changedCanonicalPaths: readonly string[];
  summary: string;
  generatedAt: string;
  sourceEventId?: string | null;
  workflowRunId?: string | null;
  actorId?: string | null;
  primitiveReleaseId?: string | null;
};

export type AcceleratorDocumentBlockStreamArgs = {
  portalId: string;
  tenantId: string;
  action: "uploaded" | "removed";
  fileName: string;
  fileRef: string;
  storagePath?: string | null;
  documentClassification?: string | null;
  portalGroup?: string | null;
  contentType?: string | null;
  contentHash?: string | null;
  contextId?: string | null;
  artifactLineage?: AcceleratorDocumentArtifactLineage | null;
  sourceEventId?: string | null;
  workflowRunId?: string | null;
  actorId?: string | null;
  primitiveReleaseId?: string | null;
  generatedAt: string;
};
