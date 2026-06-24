import type { FounderEditableWidgetId } from "@/lib/accelerator/founder-profile-draft";
import type { PortfolioFieldScope } from "./field-scopes";
import { resolvePortfolioSourceTrustTier, type PortfolioSourceTrustTier } from "./source-policy";

export type PortfolioMutationSource =
  | "founder_intake"
  | "accelerator_intake"
  | "airtable_ingestion"
  | "founder_portal_update"
  | "ai_enrichment"
  | "operator_update"
  | "controller_context"
  | "client_interaction";

export type PortfolioEventKind =
  | "PORTFOLIO_INTAKE_RECEIVED"
  | "PORTFOLIO_CONTEXT_INGESTED"
  | "PORTFOLIO_WIDGET_EDITED"
  | "PORTFOLIO_AI_ENRICHMENT_PROPOSED"
  | "PORTFOLIO_AI_ENRICHMENT_APPLIED"
  | "PORTFOLIO_CLIENT_INTERACTION_RECORDED"
  | "PORTFOLIO_MATCHES_REFRESHED"
  | "PORTFOLIO_PUBLISH_REQUESTED";

export type PortfolioSurface = "default" | "dropdown" | "drilldown";
export type PortfolioSurfacePurpose = "glance" | "expand" | "detail";
export type PortfolioLayoutSlot =
  | "hero"
  | "metrics"
  | "main_left"
  | "main_right"
  | "network"
  | "footer";

export type PortfolioWidgetId =
  | FounderEditableWidgetId
  | "announcements_feed"
  | "media_kit"
  | "readiness_scorecard"
  | "tasks_list"
  | "latest_activity"
  | "venture_website"
  | "documents"
  | "intro_video";

export type PortfolioImplementationPhase = 1 | 2 | 3;
export type PortfolioImplementationStatus = "stub" | "planned" | "legacy" | "integrated";
export type PortfolioControllerStatus = "supported" | "planned" | "not_applicable";

export type SourcedValue<T> = {
  value: T;
  source: PortfolioMutationSource;
  trustTier: PortfolioSourceTrustTier;
  updatedAt: string | null;
  confidence?: number | null;
  eventId?: string | null;
};

export type PortfolioLink = {
  kind: "linkedin" | "instagram" | "twitter" | "link" | "website" | "schedule";
  href: string;
  label: string;
};

export type PortfolioActivityItem = {
  summary: string;
  at: string | null;
  source: PortfolioMutationSource;
  trustTier?: PortfolioSourceTrustTier;
  requiredScopes?: readonly PortfolioFieldScope[];
  accessGate?: string | null;
  widgetId?: PortfolioWidgetId | null;
};

export type PortfolioWidgetAction = {
  id: string;
  label: string;
  event: string;
  kind: "primary" | "secondary" | "quiet";
};

export function createSourcedValue<T>(
  value: T,
  source: PortfolioMutationSource,
  updatedAt: string | null = null,
): SourcedValue<T> {
  return {
    value,
    source,
    trustTier: resolvePortfolioSourceTrustTier(source),
    updatedAt,
  };
}

export function compactPortfolioStrings(values: ReadonlyArray<string | null | undefined | false>) {
  return values.filter((value): value is string => typeof value === "string" && value.trim().length > 0);
}

export function truncatePortfolioCopy(value: string | null | undefined, max = 96) {
  const input = (value ?? "").trim();
  if (!input) return "";
  if (input.length <= max) return input;
  return `${input.slice(0, max).trimEnd()}...`;
}

export function buildPortfolioCompletenessLabel(values: ReadonlyArray<string | null | undefined>) {
  const filled = values.filter((value) => typeof value === "string" && value.trim().length > 0).length;
  const total = values.length;
  if (total === 0) return "No configured fields";
  if (filled === total) return "Fully populated";
  if (filled === 0) return "Needs inputs";
  return `${filled}/${total} fields populated`;
}
