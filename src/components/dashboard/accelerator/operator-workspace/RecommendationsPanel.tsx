"use client";

import { PathwaiRailList, PathwaiTag } from "@/components/pathwai";
import type { OperatorWorkspaceFounderDetail, OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { OperatorWorkspaceCompactHeader, OperatorWorkspacePanel } from "./PathwaiOperatorWorkspacePrimitives";

export default function RecommendationsPanel({
  detail,
  snapshot,
}: {
  detail: OperatorWorkspaceFounderDetail | null;
  snapshot: OperatorWorkspaceSnapshot;
}) {
  const recordsByPortalId = new Map(snapshot.index.records.map((record) => [record.portalId, record] as const));
  const items = [
    ...(detail?.recommendations ?? []).map((recommendation) => ({ key: `recommendation:${recommendation.action}:${recommendation.relatedPortalIds.join(":")}`, title: recommendation.action, body: [recommendation.rationale, `Related founders: ${recommendation.relatedPortalIds.map((portalId) => recordsByPortalId.get(portalId)?.startupName ?? portalId).join(", ")}`, recommendation.targetWidgetId ? `Target widget: ${recommendation.targetWidgetId}` : null].filter(Boolean).join(" · "), markerLabel: "Recommendation", markerTone: "accent" as const })),
    ...(detail?.insights ?? []).map((insight) => ({ key: `insight:${insight.title}:${insight.relatedPortalIds.join(":")}`, title: insight.title, body: insight.summary, markerLabel: "Insight", markerTone: "neutral" as const })),
    ...(detail?.matchEdges ?? []).map((edge) => ({ key: `match:${edge.sourcePortalId}:${edge.targetPortalId}`, title: `Match score ${edge.score}: ${recordsByPortalId.get(edge.targetPortalId)?.startupName ?? edge.targetPortalId}`, body: [edge.reasons.join(" · "), edge.confidence !== null && edge.confidence !== undefined ? `Confidence ${Math.round(edge.confidence * 100)}%` : null].filter(Boolean).join(" · "), markerLabel: "Match", markerTone: "success" as const })),
  ];

  if (items.length === 0) {
    return <OperatorWorkspacePanel padding="14px"><OperatorWorkspaceCompactHeader label="Recommendations and match context" detail="Choose a founder with active recommendations or match opportunities." /></OperatorWorkspacePanel>;
  }

  return (
    <OperatorWorkspacePanel padding="14px">
      <OperatorWorkspaceCompactHeader label="Recommendations and match context" detail="Recommendation, insight, and match context stays attached to the current founder record." meta={<PathwaiTag tone="neutral">{items.length} items</PathwaiTag>} />
      <PathwaiRailList items={items} rowPadding="14px 14px" renderMarker={(item) => <PathwaiTag tone={item.markerTone}>{item.markerLabel}</PathwaiTag>} />
    </OperatorWorkspacePanel>
  );
}
