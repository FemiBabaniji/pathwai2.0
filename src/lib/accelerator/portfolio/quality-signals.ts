import type {
  PortfolioGapDimension,
  PortfolioGapSeverity,
  PortfolioMutationSource,
  PortfolioWidgetGapSignal,
  PortfolioWidgetId,
  PortfolioWidgetQualitySummary,
} from "./schema";
import { buildPortfolioCompletenessLabel } from "./schema";

type PortfolioQualitySource = {
  source: PortfolioMutationSource;
  updatedAt: string | null;
  confidence?: number | null;
};

type PortfolioQualityField = {
  label: string;
  present: boolean;
  missingSeverity: PortfolioGapSeverity;
  reason: string;
  suggestedAction: string;
};

const POST_INTAKE_SOURCES = new Set<PortfolioMutationSource>([
  "founder_portal_update",
  "operator_update",
  "ai_enrichment",
  "controller_context",
  "client_interaction",
]);

function severityRank(severity: PortfolioGapSeverity) {
  switch (severity) {
    case "high":
      return 0;
    case "medium":
      return 1;
    default:
      return 2;
  }
}

function dimensionRank(dimension: PortfolioGapDimension) {
  switch (dimension) {
    case "completeness":
      return 0;
    case "confidence":
      return 1;
    default:
      return 2;
  }
}

function buildConfidenceLabel(filled: number, total: number) {
  if (filled === 0) return "Low confidence";
  if (total <= 1) return filled === total ? "High confidence" : "Low confidence";
  if (filled === total) return "High confidence";
  if (filled >= Math.ceil(total / 2)) return "Moderate confidence";
  return "Low confidence";
}

function buildFreshnessLabel(args: {
  filled: number;
  sources: readonly PortfolioQualitySource[];
}) {
  if (args.filled === 0) return "No fresh signal yet";
  if (args.sources.some((source) => POST_INTAKE_SOURCES.has(source.source))) {
    return "Refined after intake";
  }
  if (args.sources.some((source) => typeof source.updatedAt === "string" && source.updatedAt.length > 0)) {
    return "Updated from portfolio activity";
  }
  return "Still based on intake";
}

function sortGapSignals(signals: readonly PortfolioWidgetGapSignal[]) {
  return [...signals].sort((left, right) => (
    severityRank(left.severity) - severityRank(right.severity)
    || dimensionRank(left.dimension) - dimensionRank(right.dimension)
    || left.reason.localeCompare(right.reason)
    || left.suggestedAction.localeCompare(right.suggestedAction)
  ));
}

export function buildPortfolioWidgetQualitySummary(args: {
  widgetId: PortfolioWidgetId;
  fields: readonly PortfolioQualityField[];
  sources: readonly PortfolioQualitySource[];
  staleReason?: string | null;
  staleAction?: string | null;
  lowConfidenceReason?: string | null;
  lowConfidenceAction?: string | null;
}) : PortfolioWidgetQualitySummary {
  const filled = args.fields.filter((field) => field.present).length;
  const total = args.fields.length;
  const gapSignals: PortfolioWidgetGapSignal[] = args.fields
    .filter((field) => !field.present)
    .map((field) => ({
      widgetId: args.widgetId,
      severity: field.missingSeverity,
      dimension: "completeness" as const,
      reason: field.reason,
      suggestedAction: field.suggestedAction,
    }));

  const confidenceLabel = buildConfidenceLabel(filled, total);
  const freshnessLabel = buildFreshnessLabel({
    filled,
    sources: args.sources,
  });
  const hasLowConfidenceSource = args.sources.some((source) => typeof source.confidence === "number" && source.confidence < 0.65);

  if (
    filled > 0
    && (filled === 1 && total >= 3 || hasLowConfidenceSource)
    && args.lowConfidenceReason
    && args.lowConfidenceAction
  ) {
    gapSignals.push({
      widgetId: args.widgetId,
      severity: "medium",
      dimension: "confidence",
      reason: args.lowConfidenceReason,
      suggestedAction: args.lowConfidenceAction,
    });
  }

  if (
    filled > 0
    && freshnessLabel === "Still based on intake"
    && args.staleReason
    && args.staleAction
  ) {
    gapSignals.push({
      widgetId: args.widgetId,
      severity: "low",
      dimension: "freshness",
      reason: args.staleReason,
      suggestedAction: args.staleAction,
    });
  }

  const sortedSignals = sortGapSignals(gapSignals);

  return {
    completenessLabel: buildPortfolioCompletenessLabel(
      args.fields.map((field) => (field.present ? field.label : null)),
    ),
    confidenceLabel,
    freshnessLabel,
    gapSignals: sortedSignals,
    primaryGap: sortedSignals[0] ?? null,
  };
}

export function buildPortfolioDropdownPrompt(args: {
  quality: PortfolioWidgetQualitySummary;
  fallbackPrompt: string;
}) {
  if (!args.quality.primaryGap) {
    return args.fallbackPrompt;
  }

  return `${args.quality.primaryGap.reason} ${args.quality.primaryGap.suggestedAction}`;
}
