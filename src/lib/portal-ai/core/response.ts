import type { AiProvider } from "@/lib/ai/types";
import type { PortalAssistantSourceSummary } from "@/lib/portal-ai/core/source-context";

export const PORTAL_ASSISTANT_COPILOT_MODES = [
  "case_status",
  "next_step",
  "smart_intake",
  "document_evidence",
  "booking",
  "escalation",
] as const;

export type PortalAssistantMode = typeof PORTAL_ASSISTANT_COPILOT_MODES[number];

export const PORTAL_ASSISTANT_NEXT_ACTION_KINDS = [
  "open_request",
  "open_request_group",
  "open_documents_page",
  "open_booking_page",
  "start_upload",
  "acknowledge_info",
  "escalate_consultant",
] as const;

export type PortalAssistantNextActionKind = typeof PORTAL_ASSISTANT_NEXT_ACTION_KINDS[number];

export type PortalAssistantNextAction = {
  actionId: string;
  label: string;
  kind: PortalAssistantNextActionKind;
};

export type PortalAssistantCopilotFields = {
  mode?: PortalAssistantMode;
  requiresConsultantReview?: boolean;
  nextAction?: PortalAssistantNextAction | null;
};

export type PortalAssistantTransportResponse<
  TMemberSuggestion = unknown,
  TConnectionSuggestion = unknown,
> = PortalAssistantCopilotFields & {
  error?: string;
  answer?: string;
  provider?: AiProvider;
  model?: string;
  memberSuggestionMessage?: string | null;
  memberSuggestions?: TMemberSuggestion[];
  memberSuggestionStatus?: "grounded" | "insufficient" | "not_requested";
  sourceContextIncluded?: boolean;
  sourcesUsed?: PortalAssistantSourceSummary[];
  connectionSuggestionCount?: number;
  connectionSuggestions?: TConnectionSuggestion[];
};
