"use client";

import { PathwaiButton, PathwaiButtonRow, PathwaiTag } from "@/components/pathwai";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { OperatorWorkspaceCompactFactGrid, OperatorWorkspacePanel } from "./PathwaiOperatorWorkspacePrimitives";
import type { AcceleratorOperatorWorkspaceSection } from "./workspace-types";
import type { OperatorWorkspaceFounderDetail } from "@/lib/accelerator/operator-workspace";
import { formatTimestamp } from "./format";
import { twoLineClampStyle } from "./operator-workspace-overview-shared";

export default function FounderOverviewSummary({
  attentionCount,
  detail,
  founderSupportLine,
  hasProposalReview,
  hasRecommendationWork,
  latestActivityAt,
  needsFollowUpCampaign,
  onJumpToSection,
  portalActionLabel,
  portalHref,
  previewActionLabel,
  previewHref,
  recommendationSignalCount,
}: {
  attentionCount: number;
  detail: OperatorWorkspaceFounderDetail;
  founderSupportLine: string;
  hasProposalReview: boolean;
  hasRecommendationWork: boolean;
  latestActivityAt: string | null;
  needsFollowUpCampaign: boolean;
  onJumpToSection: (section: AcceleratorOperatorWorkspaceSection) => void;
  portalActionLabel?: string;
  portalHref: string;
  previewActionLabel: string;
  previewHref: string;
  recommendationSignalCount: number;
}) {
  return (
    <OperatorWorkspacePanel padding="16px">
      <div style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
          <div style={{ display: "grid", gap: 6, minWidth: 0, flex: "1 1 320px" }}>
            <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>Founder record workspace</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              <h2 style={{ margin: 0, color: pathwaiStyle.palette.text, ...T.sectionTitle, fontSize: "clamp(20px, 1.6vw, 24px)", lineHeight: 1.04, textWrap: "balance" }}>{detail.startupName}</h2>
              <PathwaiTag tone="accent">{detail.readinessLabel ?? "Readiness pending"}{detail.readinessScore !== null ? ` · ${detail.readinessScore}%` : ""}</PathwaiTag>
              <PathwaiTag tone={attentionCount > 0 ? "warning" : "success"}>{attentionCount} active signal{attentionCount === 1 ? "" : "s"}</PathwaiTag>
            </div>
            <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody, ...twoLineClampStyle }}>{founderSupportLine}</div>
          </div>

          <PathwaiButtonRow gap={8}>
            <PathwaiButton href={portalHref} colorway="dark" size="compact">{portalActionLabel ?? "Open founder portal"}</PathwaiButton>
            <PathwaiButton href={previewHref} colorway="surface" size="compact">{previewActionLabel}</PathwaiButton>
            {hasProposalReview ? <PathwaiButton colorway="accent" size="compact" onClick={() => onJumpToSection("proposals")}>Review proposals</PathwaiButton> : null}
            {needsFollowUpCampaign ? <PathwaiButton colorway="surface" size="compact" onClick={() => onJumpToSection("campaigns")}>Campaign studio</PathwaiButton> : null}
            {hasRecommendationWork ? <PathwaiButton colorway="surface" size="compact" onClick={() => onJumpToSection("recommendations")}>Recommendations</PathwaiButton> : null}
          </PathwaiButtonRow>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {latestActivityAt ? <PathwaiTag tone="neutral">Updated {formatTimestamp(latestActivityAt)}</PathwaiTag> : null}
          {detail.proposals.length > 0 ? <PathwaiTag tone={hasProposalReview ? "accent" : "neutral"}>{detail.proposals.length} proposal{detail.proposals.length === 1 ? "" : "s"}</PathwaiTag> : null}
          {recommendationSignalCount > 0 ? <PathwaiTag tone="neutral">{recommendationSignalCount} recommendation signal{recommendationSignalCount === 1 ? "" : "s"}</PathwaiTag> : null}
        </div>

        <OperatorWorkspaceCompactFactGrid items={[
          { label: "Founder", value: detail.founderName ?? "Founder pending" },
          { label: "Email", value: detail.founderEmail ?? "Email pending" },
          { label: "Stage", value: detail.stage ?? "Stage pending" },
          { label: "Location", value: detail.founderLocation ?? "Location pending" },
        ]} />
      </div>
    </OperatorWorkspacePanel>
  );
}
