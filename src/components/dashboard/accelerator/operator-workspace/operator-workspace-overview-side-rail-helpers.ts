import type { OperatorReviewTask } from "@/lib/accelerator/operator-workspace";
import { formatTimestamp } from "./format";

export function isWorkspaceAutomationTask(task: OperatorReviewTask) {
  return task.type === "nudge_review" && !task.portalId && Boolean(task.automationRequestId);
}

export function buildAutomationResolutionLabel(task: OperatorReviewTask) {
  const resolution = task.automationResolution;
  if (!resolution || !isWorkspaceAutomationTask(task)) {
    return null;
  }

  if (
    resolution.status !== "acknowledged"
    && resolution.status !== "completed"
    && resolution.status !== "dismissed"
  ) {
    return null;
  }

  const actorLabel = resolution.actorUserId ?? "operator";
  const statusLabel = resolution.status === "acknowledged"
    ? "Acknowledged"
    : resolution.status === "completed"
      ? "Completed"
      : "Dismissed";
  const noteSuffix = resolution.status === "dismissed" && resolution.note
    ? ` · ${resolution.note}`
    : "";
  return `${statusLabel} by ${actorLabel} at ${formatTimestamp(resolution.updatedAt)}${noteSuffix}`;
}
