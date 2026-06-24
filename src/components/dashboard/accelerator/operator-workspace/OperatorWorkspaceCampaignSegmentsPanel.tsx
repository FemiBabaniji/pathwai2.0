"use client";

import { PathwaiFrame, PathwaiTag } from "@/components/pathwai";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { OperatorWorkspaceCompactHeader, OperatorWorkspacePanel } from "./PathwaiOperatorWorkspacePrimitives";
import { CompactSideRailStack, type SideRailStackItem } from "./operator-workspace-side-rail-shared";

export default function OperatorWorkspaceCampaignSegmentsPanel(args: {
  campaignItems: SideRailStackItem[];
  campaignSegmentCount: number;
}) {
  return (
    <OperatorWorkspacePanel padding="14px">
      <OperatorWorkspaceCompactHeader
        label="Campaign-ready segments"
        detail="Shared cohort segments stay visible here so campaign follow-up remains one click away."
        meta={args.campaignSegmentCount > 0 ? <PathwaiTag tone="neutral">{args.campaignSegmentCount} segments</PathwaiTag> : null}
      />

      {args.campaignItems.length > 0 ? (
        <CompactSideRailStack items={args.campaignItems} />
      ) : (
        <PathwaiFrame tone="soft" style={{ padding: "12px 14px" }}>
          <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
            No campaign segments are available from the current workspace snapshot.
          </div>
        </PathwaiFrame>
      )}
    </OperatorWorkspacePanel>
  );
}
