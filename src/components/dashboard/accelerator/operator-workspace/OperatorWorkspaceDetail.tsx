"use client";

import dynamic from "next/dynamic";
import { AcceleratorWorkspacePaneLoading } from "../loading/AcceleratorWorkspacePaneLoading";
import type { OperatorReviewTask, OperatorWorkspaceFounderDetail, OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type { AcceleratorOperatorWorkspaceSection } from "./workspace-types";
import OperatorWorkspaceSelectionEmptyState from "./OperatorWorkspaceSelectionEmptyState";

const PortfolioOverviewPanel = dynamic(() => import("./PortfolioOverviewPanel"), {
  loading: () => <AcceleratorWorkspacePaneLoading />,
});

const WorkspaceOnboardingPanel = dynamic(() => import("./WorkspaceOnboardingPanel"), {
  loading: () => <AcceleratorWorkspacePaneLoading />,
});

const OperatorMentorRegistryPanel = dynamic(() => import("./OperatorMentorRegistryPanel").then((mod) => mod.OperatorMentorRegistryPanel), {
  loading: () => <AcceleratorWorkspacePaneLoading />,
});

const SimplifiedCampaignAdminPage = dynamic(() => import("../campaigns/SimplifiedCampaignAdminPage").then((mod) => mod.SimplifiedCampaignAdminPage), {
  loading: () => <AcceleratorWorkspacePaneLoading />,
});

export default function OperatorWorkspaceDetail({
  activeOnboardingTask,
  activeQueueRefinements,
  activeSection,
  directoryHref,
  hasActiveQueueRefinement,
  hasVisibleRecords,
  portalHref,
  previewActionLabel,
  previewHref,
  recommendationPanelEnabled,
  resetQueueFilters,
  selectedDetail,
  setActiveSection,
  snapshot,
}: {
  activeOnboardingTask: OperatorReviewTask | null;
  activeQueueRefinements: readonly string[];
  activeSection: AcceleratorOperatorWorkspaceSection;
  directoryHref: string | null;
  hasActiveQueueRefinement: boolean;
  hasVisibleRecords: boolean;
  portalHref: string | null;
  previewActionLabel: string;
  previewHref: string | null;
  recommendationPanelEnabled: boolean;
  resetQueueFilters: () => void;
  selectedDetail: OperatorWorkspaceFounderDetail | null;
  setActiveSection: (section: AcceleratorOperatorWorkspaceSection) => void;
  snapshot: OperatorWorkspaceSnapshot;
}) {
  if (activeSection === "workspace_onboarding") {
    return <WorkspaceOnboardingPanel snapshot={snapshot} task={activeOnboardingTask} />;
  }
  if (activeSection === "mentors") {
    return <OperatorMentorRegistryPanel detail={selectedDetail} snapshot={snapshot} />;
  }
  if (activeSection === "campaigns") {
    return <SimplifiedCampaignAdminPage seed={snapshot.campaignStudio} directoryHref={directoryHref} />;
  }
  if (selectedDetail && previewHref && portalHref) {
    return <PortfolioOverviewPanel detail={selectedDetail} portalHref={portalHref} previewHref={previewHref} previewActionLabel={previewActionLabel} allowRecommendationPanel={recommendationPanelEnabled} onJumpToSection={setActiveSection} />;
  }
  return (
    <OperatorWorkspaceSelectionEmptyState
      title={!hasVisibleRecords ? hasActiveQueueRefinement ? "No founders match this queue view." : "No founder records are ready for review yet." : undefined}
      body={!hasVisibleRecords ? hasActiveQueueRefinement ? "Reset or loosen the active search and filters to reopen the founder workspace." : "As new founder records become operator-ready, the active founder workspace will appear here automatically." : undefined}
      refinements={!hasVisibleRecords ? activeQueueRefinements : undefined}
      actionLabel={!hasVisibleRecords && hasActiveQueueRefinement ? "Reset queue view" : undefined}
      onAction={!hasVisibleRecords && hasActiveQueueRefinement ? resetQueueFilters : undefined}
    />
  );
}
