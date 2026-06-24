"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { PathwaiButton, PathwaiTag } from "@/components/pathwai";
import type {
  OperatorWorkspaceFounderDetail,
  OperatorWorkspaceSnapshot,
} from "@/lib/accelerator/operator-workspace";
import { listOperatorReviewTasks } from "@/lib/accelerator/operator-workspace";
import { prefetchInternalRouteOnce } from "@/lib/navigation/client-route-prefetch";
import { buildSectionLabel } from "./format";
import OperatorWorkspaceOverviewSideRail from "./OperatorWorkspaceOverviewSideRail";
import {
  OperatorWorkspaceCompactHeader,
  OperatorWorkspaceEmptyState,
  OperatorWorkspacePanel,
  OperatorWorkspaceRefinementMeta,
} from "./PathwaiOperatorWorkspacePrimitives";
import { SideRailLoading } from "./operator-workspace-side-rail-shared";
import type { AcceleratorOperatorWorkspaceSection } from "./workspace-types";

const ProposalReviewPanel = dynamic(() => import("./ProposalReviewPanel"), {
  loading: () => <SideRailLoading />,
});

const RecommendationsPanel = dynamic(() => import("./RecommendationsPanel"), {
  loading: () => <SideRailLoading />,
});

const ActivityPanel = dynamic(() => import("./ActivityPanel"), {
  loading: () => <SideRailLoading />,
});

export function OperatorWorkspaceSideRail(args: {
  activeSection: AcceleratorOperatorWorkspaceSection;
  activeQueueRefinements: readonly string[];
  campaignsHref: string | null;
  detail: OperatorWorkspaceFounderDetail | null;
  hasActiveQueueRefinement: boolean;
  hasVisibleRecords: boolean;
  onSelectSection: (section: AcceleratorOperatorWorkspaceSection) => void;
  recommendationPanelEnabled: boolean;
  snapshot: OperatorWorkspaceSnapshot;
  surfaceMode?: "workspace" | "operator_console";
}) {
  const router = useRouter();
  const reviewTasks = useMemo(() => listOperatorReviewTasks(args.snapshot), [args.snapshot]);
  const hasWorkspaceOnboardingSection = Boolean(
    args.snapshot.onboardingState
    && (
      !args.snapshot.onboardingState.isComplete
      || reviewTasks.some((task) => (
        task.type === "nudge_review"
        && task.automationTrigger === "onboarding_step_incomplete"
        && !task.portalId
      ))
    ),
  );
  const isOperatorConsole = args.surfaceMode === "operator_console";
  const sections: AcceleratorOperatorWorkspaceSection[] = isOperatorConsole
    ? [
        ...(hasWorkspaceOnboardingSection ? ["workspace_onboarding" as const] : []),
        "campaigns",
        "mentors",
      ]
    : [
        "overview",
        ...(hasWorkspaceOnboardingSection ? ["workspace_onboarding" as const] : []),
        "proposals",
        "campaigns",
        "mentors",
        ...(args.recommendationPanelEnabled ? ["recommendations" as const] : []),
        "activity",
      ];
  const shouldShowQueueRecovery = !args.detail
    && args.activeSection !== "campaigns"
    && args.activeSection !== "mentors"
    && args.activeSection !== "workspace_onboarding";

  function prefetchCampaignWorkspace() {
    if (!args.campaignsHref) {
      return;
    }

    prefetchInternalRouteOnce({
      href: args.campaignsHref,
      router,
    });
  }

  if (shouldShowQueueRecovery) {
    return (
      <div style={{ display: "grid", gap: 14 }}>
        <OperatorWorkspaceEmptyState
          title={args.hasVisibleRecords
            ? "Select a founder to open the workspace panels."
            : args.hasActiveQueueRefinement
              ? "The queue is narrowed to zero founders."
              : "No founder records are available yet."}
          body={args.hasVisibleRecords
            ? "Choose a founder from the queue to unlock proposals, recommendations, and activity in the side rail."
            : args.hasActiveQueueRefinement
              ? "Reset or relax the active queue refinements to bring founder work back into view."
              : "When operator-ready founder records arrive, the detail tools will appear here automatically."}
          meta={args.activeQueueRefinements.length > 0 ? (
            <OperatorWorkspaceRefinementMeta labels={args.activeQueueRefinements} />
          ) : undefined}
        />
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <OperatorWorkspacePanel padding="14px">
        <OperatorWorkspaceCompactHeader
          label="Workspace panels"
          detail={isOperatorConsole
            ? "Keep this surface narrow: campaigns for bulk outreach, mentors for tagging and assignment, and the directory one click away."
            : "Jump between overview, proposals, campaigns, recommendations, and activity without leaving the active founder record."}
          meta={args.detail ? <PathwaiTag tone="neutral">{args.detail.startupName}</PathwaiTag> : null}
        />

        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "1fr" }}>
          {sections.map((section, index) => (
            <PathwaiButton
              key={section}
              block
              justify="space-between"
              colorway={args.activeSection === section ? "accent" : "surface"}
              size="compact"
              onClick={() => args.onSelectSection(section)}
            >
              <span>{buildSectionLabel(section)}</span>
              <span style={{ color: "inherit", fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase" }}>
                {String(index + 1).padStart(2, "0")}
              </span>
            </PathwaiButton>
          ))}
        </div>
      </OperatorWorkspacePanel>

      {args.activeSection === "overview" ? (
        <OperatorWorkspaceOverviewSideRail
          detail={args.detail}
          onSelectSection={args.onSelectSection}
          snapshot={args.snapshot}
        />
      ) : null}
      {args.activeSection === "proposals" ? <ProposalReviewPanel detail={args.detail} /> : null}
      {args.activeSection === "campaigns" ? (
        <OperatorWorkspacePanel padding="14px">
          <OperatorWorkspaceCompactHeader
            label="Campaign studio preview"
            detail="Segment previews are already available from the shared snapshot."
          />
          {args.campaignsHref ? (
            <PathwaiButton
              href={args.campaignsHref}
              colorway="accent"
              size="compact"
              onFocus={prefetchCampaignWorkspace}
              onMouseEnter={prefetchCampaignWorkspace}
            >
              Open campaign workspace
            </PathwaiButton>
          ) : null}
        </OperatorWorkspacePanel>
      ) : null}
      {args.activeSection === "recommendations" && args.recommendationPanelEnabled ? (
        <RecommendationsPanel detail={args.detail} snapshot={args.snapshot} />
      ) : null}
      {args.activeSection === "activity" ? <ActivityPanel detail={args.detail} /> : null}
    </div>
  );
}
