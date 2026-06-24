"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  PathwaiButton,
  PathwaiButtonRow,
  PathwaiFrame,
  PathwaiTag,
} from "@/components/pathwai";
import type {
  OperatorWorkspaceFounderDetail,
  OperatorReviewTask,
  OperatorWorkspaceSnapshot,
} from "@/lib/accelerator/operator-workspace";
import {
  listOperatorCampaignSegments,
  listOperatorResolvedReviewTasks,
  listOperatorReviewTasks,
} from "@/lib/accelerator/operator-workspace";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { PathwaiDashboardTextarea } from "../PathwaiAcceleratorDashboardPrimitives";
import { formatTimestamp } from "./format";
import { OperatorWorkspaceCompactHeader, OperatorWorkspacePanel } from "./PathwaiOperatorWorkspacePrimitives";
import OperatorWorkspaceCampaignSegmentsPanel from "./OperatorWorkspaceCampaignSegmentsPanel";
import OperatorWorkspaceResolvedTasksPanel from "./OperatorWorkspaceResolvedTasksPanel";
import {
  buildAutomationResolutionLabel,
  isWorkspaceAutomationTask,
} from "./operator-workspace-overview-side-rail-helpers";
import { CompactSideRailStack, type SideRailStackItem } from "./operator-workspace-side-rail-shared";
import type { AcceleratorOperatorWorkspaceSection } from "./workspace-types";

export default function OperatorWorkspaceOverviewSideRail(args: {
  detail: OperatorWorkspaceFounderDetail | null;
  onSelectSection: (section: AcceleratorOperatorWorkspaceSection) => void;
  snapshot: OperatorWorkspaceSnapshot;
}) {
  const router = useRouter();
  const reviewTasks = useMemo(() => listOperatorReviewTasks(args.snapshot), [args.snapshot]);
  const campaignSegments = useMemo(() => listOperatorCampaignSegments(args.snapshot), [args.snapshot]);
  const resolvedReviewTasks = useMemo(
    () => listOperatorResolvedReviewTasks(args.snapshot).filter((task) => isWorkspaceAutomationTask(task)),
    [args.snapshot],
  );
  const backlogItems = useMemo<SideRailStackItem[]>(() => reviewTasks.slice(0, 4).map((task) => ({
    key: task.id,
    task,
    title: task.title,
    body: `${task.portalId ? "Founder record" : "Workspace-level task"} · ${task.summary} · ${formatTimestamp(task.createdAt)}`,
    markerLabel: task.priority,
    markerTone: task.priority === "low" ? "success" : task.priority === "medium" ? "warning" : "accent",
  })), [reviewTasks]);
  const campaignItems = useMemo<SideRailStackItem[]>(() => campaignSegments.slice(0, 4).map((segment) => ({
    key: `${segment.purpose}:${segment.audience}:${segment.title}`,
    title: segment.title,
    body: `${segment.targetCount} founder portals ready`,
    markerLabel: segment.purpose.replace(/_/g, " "),
    markerTone: "neutral",
  })), [campaignSegments]);
  const resolvedItems = useMemo<SideRailStackItem[]>(() => resolvedReviewTasks.slice(0, 4).map((task) => ({
    key: task.id,
    task,
    title: task.title,
    body: `${task.portalId ? "Founder record" : "Workspace-level task"} · ${task.summary}`,
    detail: buildAutomationResolutionLabel(task),
    markerLabel: task.automationStatus === "dismissed" ? "dismissed" : "completed",
    markerTone: task.automationStatus === "dismissed" ? "neutral" : "success",
  })), [resolvedReviewTasks]);
  const [requestActionKey, setRequestActionKey] = useState<string | null>(null);
  const [requestActionError, setRequestActionError] = useState<string | null>(null);
  const [dismissComposerRequestId, setDismissComposerRequestId] = useState<string | null>(null);
  const [dismissReason, setDismissReason] = useState("");

  function canOpenWorkspaceOnboarding(task: OperatorReviewTask) {
    return task.automationTrigger === "onboarding_step_incomplete"
      && !task.portalId
      && Boolean(args.snapshot.onboardingState);
  }

  function openDismissComposer(task: OperatorReviewTask) {
    if (!task.automationRequestId) return;
    setDismissComposerRequestId(task.automationRequestId);
    setDismissReason("");
    setRequestActionError(null);
  }

  function closeDismissComposer() {
    setDismissComposerRequestId(null);
    setDismissReason("");
  }

  async function updateAutomationRequestStatus(
    task: OperatorReviewTask,
    status: "acknowledged" | "completed" | "dismissed",
    note?: string | null,
  ) {
    if (!task.automationRequestId) return;

    const actionKey = `${task.automationRequestId}:${status}`;
    const trimmedNote = note?.trim() ?? "";
    const defaultNote = status === "acknowledged"
      ? "Acknowledged from the operator workspace side rail."
      : status === "completed"
        ? "Completed from the operator workspace side rail."
        : "";
    setRequestActionError(null);
    setRequestActionKey(actionKey);
    try {
      const response = await fetch(`/api/accelerator/rollout/automation-requests/${task.automationRequestId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          ...(trimmedNote.length > 0 ? { note: trimmedNote } : defaultNote ? { note: defaultNote } : {}),
        }),
      });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(result?.error ?? "Failed to update automation request status.");
      }
      closeDismissComposer();
      router.refresh();
    } catch (error) {
      setRequestActionError(error instanceof Error ? error.message : "Failed to update automation request status.");
    } finally {
      setRequestActionKey(null);
    }
  }

  const backlogItemsWithActions = backlogItems.map((item) => {
    const task = item.task;
    if (!task || !isWorkspaceAutomationTask(task)) {
      return { ...item, detail: task ? buildAutomationResolutionLabel(task) : undefined };
    }

    const isDismissComposerOpen = dismissComposerRequestId === task.automationRequestId;
    const acknowledgeActionKey = `${task.automationRequestId ?? task.id}:acknowledged`;
    const completeActionKey = `${task.automationRequestId ?? task.id}:completed`;
    const dismissActionKey = `${task.automationRequestId ?? task.id}:dismissed`;

    return {
      ...item,
      detail: buildAutomationResolutionLabel(task),
      actions: (
        <div style={{ display: "grid", gap: 8 }}>
          <PathwaiButtonRow gap={8}>
            <PathwaiButton
              colorway={task.automationStatus === "acknowledged" ? "surface" : "accent"}
              size="compact"
              disabled={requestActionKey !== null || task.automationStatus === "acknowledged"}
              onClick={() => void updateAutomationRequestStatus(task, "acknowledged")}
            >
              {requestActionKey === acknowledgeActionKey ? "Saving..." : task.automationStatus === "acknowledged" ? "Acknowledged" : "Acknowledge"}
            </PathwaiButton>
            <PathwaiButton
              colorway="accent"
              size="compact"
              disabled={requestActionKey !== null}
              onClick={() => void updateAutomationRequestStatus(task, "completed")}
            >
              {requestActionKey === completeActionKey ? "Saving..." : "Complete"}
            </PathwaiButton>
            {!isDismissComposerOpen ? (
              <PathwaiButton colorway="surface" size="compact" disabled={requestActionKey !== null} onClick={() => openDismissComposer(task)}>
                Dismiss
              </PathwaiButton>
            ) : null}
            {canOpenWorkspaceOnboarding(task) ? (
              <PathwaiButton colorway="surface" size="compact" onClick={() => args.onSelectSection("workspace_onboarding")}>
                Open onboarding
              </PathwaiButton>
            ) : null}
          </PathwaiButtonRow>

          {isDismissComposerOpen ? (
            <PathwaiFrame tone="soft" style={{ padding: "10px 12px", display: "grid", gap: 8 }}>
              <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>Optional dismissal reason</div>
              <PathwaiDashboardTextarea
                rows={3}
                value={dismissReason}
                onChange={(event) => setDismissReason(event.target.value)}
                placeholder="Leave a quick note if this follow-up can be safely ignored."
                style={{ minHeight: 88 }}
              />
              <PathwaiButtonRow gap={8}>
                <PathwaiButton colorway="surface" size="compact" disabled={requestActionKey !== null} onClick={closeDismissComposer}>
                  Cancel
                </PathwaiButton>
                <PathwaiButton
                  colorway="accent"
                  size="compact"
                  disabled={requestActionKey !== null}
                  onClick={() => void updateAutomationRequestStatus(task, "dismissed", dismissReason)}
                >
                  {requestActionKey === dismissActionKey ? "Saving..." : "Save dismissal"}
                </PathwaiButton>
              </PathwaiButtonRow>
            </PathwaiFrame>
          ) : null}
        </div>
      ),
    } satisfies SideRailStackItem;
  });

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <OperatorWorkspacePanel padding="14px">
        <OperatorWorkspaceCompactHeader
          label="Queue backlog"
          detail={reviewTasks.length === 0 ? "No review tasks are queued right now." : "Highest-signal review tasks stay visible beside the active founder."}
          meta={reviewTasks.length > 0 ? <PathwaiTag tone="neutral">{reviewTasks.length} tasks</PathwaiTag> : null}
        />

        {backlogItemsWithActions.length > 0 ? (
          <CompactSideRailStack items={backlogItemsWithActions} />
        ) : (
          <PathwaiFrame tone="soft" style={{ padding: "12px 14px" }}>
            <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>No queued review tasks yet.</div>
          </PathwaiFrame>
        )}

        {requestActionError ? (
          <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>{requestActionError}</div>
        ) : null}
      </OperatorWorkspacePanel>

      <OperatorWorkspaceResolvedTasksPanel items={resolvedItems} resolvedReviewTasks={resolvedReviewTasks} />
      <OperatorWorkspaceCampaignSegmentsPanel
        campaignItems={campaignItems}
        campaignSegmentCount={campaignSegments.length}
      />
    </div>
  );
}
