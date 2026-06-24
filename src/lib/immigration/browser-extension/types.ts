import type {
  SmartIntakeCanonicalAnswerConfirmationState,
  SmartIntakeCanonicalAnswerSourceKind,
} from "@/lib/immigration/smart-intakes/types";

export type BrowserExtensionCaseSummary = {
  portalId: string;
  matterId: string;
  displayName: string;
  pathway: string | null;
  stream: string | null;
  fileNumber: string | null;
};

export type BrowserExtensionPersonSummary = {
  id: string;
  displayName: string;
  roleKey: string | null;
  relationshipLabel: string | null;
  isPrimaryContact: boolean;
  accompanying: boolean;
};

export type BrowserExtensionPairStartResponse = {
  pairingCode: string;
  pairingExpiresAt: string;
};

export type BrowserExtensionClientMetadata = {
  browserLabel?: string | null;
  clientLabel?: string | null;
};

export type BrowserExtensionPairCompleteRequest = {
  pairingCode: string;
  clientMetadata?: BrowserExtensionClientMetadata | null;
};

export type BrowserExtensionPairCompleteResponse = {
  sessionToken: string;
  sessionExpiresAt: string;
  context: BrowserExtensionSessionContext;
};

export type BrowserExtensionSessionContext = {
  portalId: string;
  matterId: string;
  caseSummary: BrowserExtensionCaseSummary;
  people: readonly BrowserExtensionPersonSummary[];
  defaultPersonId: string | null;
  sessionExpiresAt: string;
};

export type BrowserExtensionPortalStatus = {
  state: "idle" | "active";
  sessionExpiresAt?: string | null;
  pairedAt?: string | null;
  pairingCodeDisplay?: string | null;
  caseDisplayName?: string | null;
  streamLabel?: string | null;
  browserLabel?: string | null;
  clientLabel?: string | null;
};

export type BrowserExtensionAssistantPageContext = {
  pageUrl: string;
  pageTitle?: string | null;
  pageSignature?: string | null;
  pageContentHash?: string | null;
  hostAllowed?: boolean | null;
  detectedFieldCount?: number | null;
  fillReadyCount?: number | null;
  suggestOnlyCount?: number | null;
  unresolvedCount?: number | null;
};

export type BrowserExtensionAssistantRequest = {
  personId: string;
  messages: readonly {
    role: "user" | "assistant";
    content: string;
  }[];
  page?: BrowserExtensionAssistantPageContext | null;
};

export type IrccFieldKind =
  | "text"
  | "select"
  | "radio"
  | "checkbox";

export type IrccFieldOption = {
  value: string;
  text: string;
};

export type IrccFieldLocator = {
  selector: string;
  selectorType: "css";
};

export type IrccPageFieldSnapshot = {
  fieldKey: string;
  label: string;
  normalizedLabel: string;
  kind: IrccFieldKind;
  locator: IrccFieldLocator;
  section: string | null;
  nearby: readonly string[];
  nearbyTextHash: string;
  optionSignature: string;
  maxLength: number | null;
  options: readonly IrccFieldOption[];
  isRequired: boolean;
  present: boolean;
  isBlank: boolean;
  currentValue: string | boolean | null;
};

export type IrccPageSnapshot = {
  pageUrl: string;
  pageTitle: string | null;
  pageSignature: string;
  pageContentHash: string;
  hostAllowed: boolean;
  headings: readonly string[];
  fields: readonly IrccPageFieldSnapshot[];
};

export type IrccEvidenceRef = {
  type: "canonical_answer" | "document_chunk" | "learned_mapping" | "ai_verification";
  label: string;
  canonicalPath?: string | null;
  documentId?: string | null;
  personId?: string | null;
  chunkId?: string | null;
  snippet?: string | null;
  confidence?: number | null;
  similarity?: number | null;
  metadata?: Record<string, unknown> | null;
};

export type IrccFieldResolutionStatus =
  | "fill_ready"
  | "suggest_only"
  | "unresolved";

export type IrccResolvedFieldSuggestion = {
  fieldKey: string;
  label: string;
  kind: IrccFieldKind;
  locator: IrccFieldLocator;
  status: IrccFieldResolutionStatus;
  value: string | boolean | null;
  displayValue: string | null;
  confidence: number;
  verified: boolean;
  reason: string | null;
  sourceCanonicalPath: string | null;
  sourceKind: SmartIntakeCanonicalAnswerSourceKind | "document_context" | "ai_synthesized" | null;
  confirmationState: SmartIntakeCanonicalAnswerConfirmationState | null;
  hasConflict: boolean;
  usedMatterFallback: boolean;
  normalizedLabel: string;
  nearbyTextHash: string;
  optionSignature: string;
  evidence: readonly IrccEvidenceRef[];
};

export type IrccResolvePageRequest = {
  personId: string;
  page: IrccPageSnapshot;
  forceRefresh?: boolean | null;
};

export type IrccResolvePageResponse = {
  pageUrl: string;
  pageTitle: string | null;
  pageSignature: string;
  pageContentHash: string;
  resolvedAt: string;
  cacheHit: boolean;
  orderedFieldKeys: readonly string[];
  suggestions: Record<string, IrccResolvedFieldSuggestion>;
  fillReadyCount: number;
  suggestOnlyCount: number;
  unresolvedCount: number;
};

export type IrccConfirmFieldRequest = {
  personId: string;
  pageUrl: string;
  pageSignature: string;
  pageTitle?: string | null;
  pageContentHash?: string | null;
  confirmations: readonly {
    fieldKey: string;
    label: string;
    fieldKind: IrccFieldKind;
    normalizedLabel: string;
    nearbyTextHash: string;
    optionSignature: string;
    canonicalPath: string;
    acceptedValue: string | boolean | null;
    confidence: number;
    modification: "accepted" | "edited";
    evidence?: readonly IrccEvidenceRef[];
  }[];
};

export type IrccFillEventRequest = {
  personId: string | null;
  pageUrl: string;
  pageSignature: string;
  eventType: "filled" | "fill_failed";
  attemptedCount: number;
  filledCount: number;
  skippedCount: number;
  failedCount: number;
  details?: Record<string, unknown> | null;
};
