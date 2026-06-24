"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  buildAcceleratorPortalHref,
} from "@/lib/accelerator/preview";
import {
  getOperatorWorkspaceFounderDetail,
  listOperatorAttentionQueue,
  type OperatorWorkspaceSnapshot,
} from "@/lib/accelerator/operator-workspace";
import {
  buildAttentionFilterOptions,
  buildStatusFilterOptions,
  matchRecordAgainstFilters,
} from "./format";
import { OperatorWorkspaceHeader } from "./OperatorWorkspaceHeader";
import OperatorWorkspaceDetail from "./OperatorWorkspaceDetail";
import {
  OperatorWorkspaceShell,
} from "./PathwaiOperatorWorkspacePrimitives";
import { OperatorWorkspaceQueueRail } from "./OperatorWorkspaceQueueRail";
import { OperatorWorkspaceSideRail } from "./OperatorWorkspaceSideRail";
import type {
  AcceleratorOperatorWorkspaceSection,
  WorkspaceAttentionFilter,
  WorkspaceStatusFilter,
} from "./workspace-types";

export type { AcceleratorOperatorWorkspaceSection } from "./workspace-types";

export function AcceleratorOperatorWorkspace({
  snapshot,
  directoryHref = null,
  fleetHref = null,
  campaignsHref = null,
  headerPlacement = "top",
  initialPortalId = null,
  initialSection = "overview",
  presentation = "workspace",
  previewActionLabel = "Founder portal",
  surfaceMode = "workspace",
}: {
  snapshot: OperatorWorkspaceSnapshot;
  directoryHref?: string | null;
  fleetHref?: string | null;
  campaignsHref?: string | null;
  headerPlacement?: "bottom" | "top";
  initialPortalId?: string | null;
  initialSection?: AcceleratorOperatorWorkspaceSection;
  presentation?: "workspace" | "preview";
  previewActionLabel?: string;
  surfaceMode?: "workspace" | "operator_console";
}) {
  const defaultQueueRecords = useMemo(() => listOperatorAttentionQueue(snapshot), [snapshot]);
  const initialSelectedPortalId = useMemo(() => {
    const requestedPortalId = initialPortalId?.trim() ? initialPortalId : null;
    if (requestedPortalId && defaultQueueRecords.some((record) => record.portalId === requestedPortalId)) {
      return requestedPortalId;
    }

    return defaultQueueRecords[0]?.portalId ?? requestedPortalId ?? null;
  }, [defaultQueueRecords, initialPortalId]);
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [statusFilter, setStatusFilter] = useState<WorkspaceStatusFilter>("all");
  const [attentionFilter, setAttentionFilter] = useState<WorkspaceAttentionFilter>("all");
  const [selectedPortalId, setSelectedPortalId] = useState<string | null>(() => initialSelectedPortalId);
  const [activeSection, setActiveSection] = useState<AcceleratorOperatorWorkspaceSection>(initialSection);
  const normalizedSearchQuery = useMemo(
    () => deferredSearchQuery.trim().toLowerCase(),
    [deferredSearchQuery],
  );
  const hasSearchQuery = searchQuery.trim().length > 0;
  const recommendationPanelEnabled = snapshot.rolloutSummary
    ? snapshot.rolloutSummary.rollout.features.operator_recommendation_panel.enabled
    : true;
  const statusFilters = useMemo(() => buildStatusFilterOptions({
    records: defaultQueueRecords,
    searchQuery: normalizedSearchQuery,
    attentionFilter,
  }), [attentionFilter, defaultQueueRecords, normalizedSearchQuery]);
  const attentionFilters = useMemo(() => buildAttentionFilterOptions({
    records: defaultQueueRecords,
    searchQuery: normalizedSearchQuery,
    statusFilter,
    selectedFilter: attentionFilter,
  }), [attentionFilter, defaultQueueRecords, normalizedSearchQuery, statusFilter]);

  const filteredRecords = useMemo(() => {
    return defaultQueueRecords.filter((record) => matchRecordAgainstFilters({
      record,
      searchQuery: normalizedSearchQuery,
      statusFilter,
      attentionFilter,
    }));
  }, [attentionFilter, defaultQueueRecords, normalizedSearchQuery, statusFilter]);
  const activeStatusLabel = statusFilters.find((filter) => filter.id === statusFilter)?.label ?? "All founders";
  const activeAttentionLabel = attentionFilters.find((filter) => filter.id === attentionFilter)?.label ?? "All reasons";
  const activeQueueRefinements = useMemo(() => {
    const labels: string[] = [];

    if (hasSearchQuery) {
      labels.push(`Search: ${searchQuery.trim()}`);
    }

    if (statusFilter !== "all") {
      labels.push(activeStatusLabel);
    }

    if (attentionFilter !== "all") {
      labels.push(activeAttentionLabel);
    }

    return labels;
  }, [
    activeAttentionLabel,
    activeStatusLabel,
    attentionFilter,
    hasSearchQuery,
    searchQuery,
    statusFilter,
  ]);
  const hasActiveQueueRefinement = activeQueueRefinements.length > 0;
  const hasVisibleRecords = filteredRecords.length > 0;
  const activeOnboardingTask = useMemo(() => (
    snapshot.reviewTasks.find((task) => (
      task.type === "nudge_review"
      && task.automationTrigger === "onboarding_step_incomplete"
      && !task.portalId
    )) ?? null
  ), [snapshot.reviewTasks]);

  function resetQueueFilters() {
    setSearchQuery("");
    setStatusFilter("all");
    setAttentionFilter("all");
    setActiveSection("overview");
  }

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- queue filters intentionally reconcile the selected founder with the visible result set */
    if (filteredRecords.length === 0) {
      setSelectedPortalId(null);
      return;
    }

    if (!selectedPortalId || !filteredRecords.some((record) => record.portalId === selectedPortalId)) {
      setSelectedPortalId(filteredRecords[0]?.portalId ?? null);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [filteredRecords, selectedPortalId]);

  const selectedDetail = selectedPortalId
    ? getOperatorWorkspaceFounderDetail({
        snapshot,
        portalId: selectedPortalId,
      })
    : null;

  const portalHref = selectedDetail
    ? buildAcceleratorPortalHref({
        portalSlug: selectedDetail.portalSlug,
        shareToken: selectedDetail.portalShareToken,
      })
    : null;
  const previewHref = portalHref;

  return (
    <OperatorWorkspaceShell
      headerPlacement={headerPlacement}
      presentation={presentation}
      header={(
        <OperatorWorkspaceHeader
          snapshot={snapshot}
          directoryHref={directoryHref}
          fleetHref={fleetHref}
          surfaceMode={surfaceMode}
        />
      )}
      queueRail={(
        <OperatorWorkspaceQueueRail
          activeQueueRefinements={activeQueueRefinements}
          filteredRecords={filteredRecords}
          hasActiveQueueRefinement={hasActiveQueueRefinement}
          selectedPortalId={selectedPortalId}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          statusFilters={statusFilters}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          attentionFilters={attentionFilters}
          attentionFilter={attentionFilter}
          onAttentionFilterChange={setAttentionFilter}
          onSelectPortal={setSelectedPortalId}
        />
      )}
      detail={<OperatorWorkspaceDetail activeOnboardingTask={activeOnboardingTask} activeQueueRefinements={activeQueueRefinements} activeSection={activeSection} directoryHref={directoryHref} hasActiveQueueRefinement={hasActiveQueueRefinement} hasVisibleRecords={hasVisibleRecords} portalHref={portalHref} previewActionLabel={previewActionLabel} previewHref={previewHref} recommendationPanelEnabled={recommendationPanelEnabled} resetQueueFilters={resetQueueFilters} selectedDetail={selectedDetail} setActiveSection={setActiveSection} snapshot={snapshot} />}
      sideRail={(
        <OperatorWorkspaceSideRail
          snapshot={snapshot}
          activeQueueRefinements={activeQueueRefinements}
          detail={selectedDetail}
          activeSection={activeSection}
          hasActiveQueueRefinement={hasActiveQueueRefinement}
          hasVisibleRecords={hasVisibleRecords}
          onSelectSection={setActiveSection}
          campaignsHref={campaignsHref}
          recommendationPanelEnabled={recommendationPanelEnabled}
          surfaceMode={surfaceMode}
        />
      )}
    />
  );
}
