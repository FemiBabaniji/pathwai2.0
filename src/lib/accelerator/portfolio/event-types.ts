import type {
  FounderEditableWidgetId,
  FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import type { PortfolioMutationSource } from "./schema";

export type PortfolioDraftMutationEvent = {
  kind: "draft_updated";
  source: PortfolioMutationSource;
  widgetId?: FounderEditableWidgetId | null;
  updates: Partial<FounderProfileDraft>;
  summary?: string | null;
  at?: string | null;
};

export type PortfolioVisibleFieldEditEvent = {
  kind: "field_edited";
  source: Extract<PortfolioMutationSource, "operator_update" | "controller_context">;
  path: string;
  value: unknown;
  summary?: string | null;
  at?: string | null;
};

export type PortfolioMutationEvent =
  | PortfolioDraftMutationEvent
  | PortfolioVisibleFieldEditEvent;
