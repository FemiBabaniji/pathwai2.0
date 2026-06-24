"use client";

import { useState } from "react";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import type { OperatorWorkspaceFounderDetail } from "@/lib/accelerator/operator-workspace";
import { buildSeverityTagTone, formatReasonKindLabel, formatTimestamp } from "./format";
import FounderAttentionPanel from "./FounderAttentionPanel";
import FounderOverviewSummary from "./FounderOverviewSummary";
import PortfolioSignalsPanel from "./PortfolioSignalsPanel";
import { rankWidgetAuditRow } from "./operator-workspace-overview-shared";
import type { AcceleratorOperatorWorkspaceSection } from "./workspace-types";

export default function PortfolioOverviewPanel(args: {
  detail: OperatorWorkspaceFounderDetail;
  allowRecommendationPanel?: boolean;
  onJumpToSection: (section: AcceleratorOperatorWorkspaceSection) => void;
  portalActionLabel?: string;
  portalHref: string;
  previewActionLabel: string;
  previewHref: string;
}) {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "xs" || breakpoint === "sm";
  const isTablet = breakpoint === "md";
  const [showAllAttention, setShowAllAttention] = useState(false);
  const [showAllWidgets, setShowAllWidgets] = useState(false);
  const [expandedWidgetId, setExpandedWidgetId] = useState<string | null>(null);
  const hasProposalReview = args.detail.proposals.some((proposal) => proposal.status === "proposed" || proposal.status === "edited");
  const hasRecommendationWork = Boolean(args.allowRecommendationPanel) && (args.detail.recommendations.length > 0 || args.detail.matchEdges.length > 0 || args.detail.insights.length > 0);
  const needsFollowUpCampaign = args.detail.attentionReasons.some((reason) => reason.kind === "sparse_profile" || reason.kind === "stale_profile" || reason.kind === "missing_networking_intent" || reason.kind === "campaign_followup_needed");
  const attentionItems = args.detail.attentionReasons.map((reason, index) => ({ key: `${reason.kind}:${reason.detectedAt ?? "undated"}:${index}`, title: formatReasonKindLabel(reason.kind), summary: reason.summary, detectedAtLabel: reason.detectedAt ? formatTimestamp(reason.detectedAt) : null, markerTone: buildSeverityTagTone(reason.severity), markerLabel: reason.severity }));
  const widgetItems = args.detail.widgetHealth.map((widget) => ({ key: widget.widgetId, title: widget.title, summary: widget.primaryGap?.reason ?? "No active portfolio quality gap detected.", markerTone: widget.primaryGap ? buildSeverityTagTone(widget.primaryGap.severity) : "success", markerLabel: widget.primaryGap?.severity ?? "healthy", dimensionLabel: widget.primaryGap?.dimension ?? null, hasGap: Boolean(widget.primaryGap), suggestedAction: widget.primaryGap?.suggestedAction ?? null, completenessLabel: widget.completenessLabel, confidenceLabel: widget.confidenceLabel, freshnessLabel: widget.freshnessLabel }));
  const flaggedWidgetItems = widgetItems.filter((item) => item.hasGap);
  const prioritizedWidgetItems = [...widgetItems].sort((left, right) => rankWidgetAuditRow(left) - rankWidgetAuditRow(right) || left.title.localeCompare(right.title));
  const defaultVisibleWidgetCount = isMobile ? 3 : 4;
  const collapsedWidgetItems = flaggedWidgetItems.length > 0 ? prioritizedWidgetItems.filter((item) => item.hasGap).slice(0, defaultVisibleWidgetCount) : prioritizedWidgetItems.slice(0, defaultVisibleWidgetCount);
  const visibleWidgetItems = showAllWidgets ? prioritizedWidgetItems : collapsedWidgetItems;
  const widgetGapDimensionCounts = flaggedWidgetItems.reduce((counts, item) => { if (item.dimensionLabel) counts.set(item.dimensionLabel, (counts.get(item.dimensionLabel) ?? 0) + 1); return counts; }, new Map<string, number>());
  const founderSupportLine = [args.detail.founderName ?? "Founder pending", args.detail.headline && args.detail.headline !== args.detail.startupName ? args.detail.headline : null].filter(Boolean).join(" · ");

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <FounderOverviewSummary
        attentionCount={attentionItems.length}
        detail={args.detail}
        founderSupportLine={founderSupportLine}
        hasProposalReview={hasProposalReview}
        hasRecommendationWork={hasRecommendationWork}
        latestActivityAt={args.detail.latestActivity[0]?.at ?? null}
        needsFollowUpCampaign={needsFollowUpCampaign}
        onJumpToSection={args.onJumpToSection}
        portalActionLabel={args.portalActionLabel}
        portalHref={args.portalHref}
        previewActionLabel={args.previewActionLabel}
        previewHref={args.previewHref}
        recommendationSignalCount={args.detail.recommendations.length + args.detail.insights.length + args.detail.matchEdges.length}
      />

      <div style={{ display: "grid", gap: 14, gridTemplateColumns: isMobile || isTablet ? "1fr" : "minmax(0, 0.8fr) minmax(0, 1.2fr)", alignItems: "start" }}>
        <FounderAttentionPanel attentionItems={attentionItems} highSeverityAttentionCount={attentionItems.filter((item) => item.markerLabel === "high").length} showAllAttention={showAllAttention} toggleShowAllAttention={() => setShowAllAttention((current) => !current)} />
        <PortfolioSignalsPanel expandedWidgetId={expandedWidgetId} hiddenWidgetCount={Math.max(prioritizedWidgetItems.length - visibleWidgetItems.length, 0)} highSeverityWidgetCount={flaggedWidgetItems.filter((item) => item.markerLabel === "high").length} healthyWidgetCount={widgetItems.length - flaggedWidgetItems.length} isMobile={isMobile} prioritizedWidgetItems={prioritizedWidgetItems} showAllWidgets={showAllWidgets} toggleExpandedWidgetId={(widgetId) => setExpandedWidgetId((current) => current === widgetId ? null : widgetId)} toggleShowAllWidgets={() => setShowAllWidgets((current) => !current)} visibleWidgetItems={visibleWidgetItems} widgetGapDimensionCounts={widgetGapDimensionCounts} />
      </div>
    </div>
  );
}
