import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import type {
  AcceleratorDocumentAccessPolicy,
  AcceleratorDocumentPortalGroup,
  AcceleratorDocumentRetentionPolicy,
  AcceleratorDocumentScanStatus,
  AcceleratorDocumentSensitivity,
} from "@/lib/accelerator/document-metadata";
import type { PublicRuntimeDocumentPolicyState } from "@/lib/public-runtime/contracts/document-policy-state";
import type {
  PortfolioActivityItem,
  PortfolioContextSubmission,
  PortfolioEnrichmentProposal,
  PortfolioMatchFeedback,
  PortfolioMutationSource,
} from "./schema";
import type { PortfolioFieldScope } from "./field-scopes";
import type { PortfolioSourceTrustTier } from "./source-policy";

export type PortfolioFieldProvenance = {
  source: PortfolioMutationSource;
  trustTier?: PortfolioSourceTrustTier;
  accessGate?: string | null;
  requiredScopes: PortfolioFieldScope[];
  updatedAt: string | null;
  confidence?: number | null;
  eventId?: string | null;
  gatedReason?: string | null;
  gatedAt?: string | null;
  lastValueHash?: string | null;
  ungatedAt?: string | null;
  ungatedUntil?: string | null;
  ungatedReason?: string | null;
  conflictFlag?: "operator_override" | null;
  conflictUpdatedAt?: string | null;
};

export type PortfolioDocumentProcessingStatus =
  | "pending"
  | "processing"
  | "ready"
  | "unsupported"
  | "error";

export type PortfolioDocumentProcessingRecord = {
  status: PortfolioDocumentProcessingStatus;
  processedAt: string | null;
  chunkCount: number | null;
  contentHash: string | null;
  contextId: string | null;
  error: string | null;
  contentType?: string | null;
  sourceKind?: "pdf" | "html" | "text" | "unsupported" | null;
  label?: string | null;
  portalGroup?: AcceleratorDocumentPortalGroup | null;
  documentClassification?: FounderDocumentClassification | null;
  policy: PublicRuntimeDocumentPolicyState | null;
};

export type PortfolioStoredState = {
  updatedAt?: string | null;
  provenance: Record<string, PortfolioFieldProvenance>;
  latestActivity: readonly PortfolioActivityItem[];
  contextSubmissions: readonly PortfolioContextSubmission[];
  proposals: readonly PortfolioEnrichmentProposal[];
  matchFeedback: readonly PortfolioMatchFeedback[];
  documentProcessing?: Record<string, PortfolioDocumentProcessingRecord>;
};

export type PortfolioProvenanceViewer = {
  scopes?: readonly PortfolioFieldScope[] | null;
  accessGates?: readonly string[] | null;
};

export type {
  AcceleratorDocumentAccessPolicy,
  AcceleratorDocumentPortalGroup,
  AcceleratorDocumentRetentionPolicy,
  AcceleratorDocumentScanStatus,
  AcceleratorDocumentSensitivity,
};
