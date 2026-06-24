import type { AiProvider } from "@/lib/ai/types";
import type {
  LiveFounderMemberSuggestion,
  LiveFounderMemberSuggestionResult,
} from "@/lib/accelerator/assistant/live-member-suggestions";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type {
  PortalAssistantMessage,
  PortalAssistantRequestBody,
} from "@/lib/portal-ai/core/messages";
import type { PortalAssistantTransportResponse } from "@/lib/portal-ai/core/response";
import type {
  PortalAssistantSourceContext,
  PortalAssistantSourceSummary,
} from "@/lib/portal-ai/core/source-context";

export type AcceleratorPortfolioAssistantRequestBody = PortalAssistantRequestBody;
export type AcceleratorPortfolioAssistantMessage = PortalAssistantMessage;
export type AcceleratorPortfolioAssistantSourceSummary = PortalAssistantSourceSummary;
export type AcceleratorPortfolioAssistantSourceContext = PortalAssistantSourceContext;
export type AcceleratorPortfolioAssistantLedgerEntry =
  NonNullable<AcceleratorDataPack["contextLedger"]>[number];

export type AcceleratorPortfolioAssistantConnectionSuggestion = {
  founderName: string;
  founderRole?: string | null;
  headline?: string | null;
  startupName: string;
  score: string;
  reasons: string[];
};

export type AcceleratorPortfolioAssistantResult =
  PortalAssistantTransportResponse<
    LiveFounderMemberSuggestion,
    AcceleratorPortfolioAssistantConnectionSuggestion
  > & {
    answer: string;
    provider: AiProvider;
    model: string;
    memberSuggestionMessage: string | null;
    memberSuggestions: LiveFounderMemberSuggestion[];
    memberSuggestionStatus: LiveFounderMemberSuggestionResult["status"];
    sourceContextIncluded: boolean;
    sourcesUsed: AcceleratorPortfolioAssistantSourceSummary[];
    connectionSuggestionCount: number;
    connectionSuggestions: AcceleratorPortfolioAssistantConnectionSuggestion[];
  };
