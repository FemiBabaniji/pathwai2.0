import type {
  AcceleratorObjectProjectionRecord,
  AcceleratorSourceEvent,
} from "@/lib/accelerator/object-system";
import type { ClientPortalDashboardRelease, ClientPortalNudgeRequest } from "@/lib/accelerator/client-portal";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type { OperatorSolutionBlueprintTemplate } from "./blueprint-templates";

export const ACCELERATOR_OPERATOR_RELEASE_CENTER_SCHEMA = "accelerator.operator_solution.release_center";
export const ACCELERATOR_OPERATOR_RELEASE_CENTER_VERSION = 1;
export const ACCELERATOR_OPERATOR_MONITOR_SCHEMA = "accelerator.operator_solution.monitor";
export const ACCELERATOR_OPERATOR_MONITOR_VERSION = 1;

export type OperatorReleaseCenter = {
  schema: typeof ACCELERATOR_OPERATOR_RELEASE_CENTER_SCHEMA;
  version: typeof ACCELERATOR_OPERATOR_RELEASE_CENTER_VERSION;
  liveRelease: ClientPortalDashboardRelease;
  rollbackPointer: string | null;
  cloneTemplateId: string;
  actions: readonly ("preview" | "publish" | "rollback" | "clone_template")[];
};

export type OperatorSolutionMonitor = {
  schema: typeof ACCELERATOR_OPERATOR_MONITOR_SCHEMA;
  version: typeof ACCELERATOR_OPERATOR_MONITOR_VERSION;
  monitorId: string;
  dashboardReleaseId: string;
  sourceEventCount: number;
  primitiveRunIds: readonly string[];
  nudgeCompletion: {
    total: number;
    completed: number;
  };
  projectionFreshness: {
    fresh: number;
    stale: number;
    failed: number;
  };
  replayControls: readonly ("replay_source_event" | "replay_primitive_run" | "replay_projection")[];
  health: "healthy" | "warning" | "failed";
};

export function buildOperatorReleaseCenter(args: {
  release: ClientPortalDashboardRelease;
  previousReleaseId?: string | null;
  template: OperatorSolutionBlueprintTemplate;
}) {
  return {
    schema: ACCELERATOR_OPERATOR_RELEASE_CENTER_SCHEMA,
    version: ACCELERATOR_OPERATOR_RELEASE_CENTER_VERSION,
    liveRelease: args.release,
    rollbackPointer: args.previousReleaseId ?? null,
    cloneTemplateId: `${args.template.templateId}.clone.${args.release.dashboardReleaseId}`,
    actions: ["preview", "publish", "rollback", "clone_template"],
  } satisfies OperatorReleaseCenter;
}

export function buildOperatorSolutionMonitor(args: {
  release: ClientPortalDashboardRelease;
  sourceEvents: readonly AcceleratorSourceEvent[];
  primitiveRunIds: readonly string[];
  nudges: readonly ClientPortalNudgeRequest[];
  projections: readonly AcceleratorObjectProjectionRecord[];
}) {
  const stale = args.projections.filter((projection) => projection.status === "stale").length;
  const failed = args.projections.filter((projection) => projection.status === "failed").length;
  const fresh = args.projections.length - stale - failed;
  const completed = args.nudges.filter((nudge) => nudge.status === "completed").length;

  return {
    schema: ACCELERATOR_OPERATOR_MONITOR_SCHEMA,
    version: ACCELERATOR_OPERATOR_MONITOR_VERSION,
    monitorId: `operator_solution_monitor_${hashAcceleratorPrimitiveValue({
      releaseId: args.release.dashboardReleaseId,
      sourceEvents: args.sourceEvents.map((event) => event.sourceEventId),
      primitiveRunIds: args.primitiveRunIds,
    }).slice(0, 24)}`,
    dashboardReleaseId: args.release.dashboardReleaseId,
    sourceEventCount: args.sourceEvents.length,
    primitiveRunIds: args.primitiveRunIds,
    nudgeCompletion: {
      total: args.nudges.length,
      completed,
    },
    projectionFreshness: {
      fresh,
      stale,
      failed,
    },
    replayControls: ["replay_source_event", "replay_primitive_run", "replay_projection"],
    health: failed > 0 ? "failed" : stale > 0 || completed < args.nudges.length ? "warning" : "healthy",
  } satisfies OperatorSolutionMonitor;
}

export function assertOperatorSolutionOperable(args: {
  releaseCenter: OperatorReleaseCenter;
  monitor: OperatorSolutionMonitor;
}) {
  if (!args.releaseCenter.actions.includes("rollback") || !args.releaseCenter.actions.includes("clone_template")) {
    throw new Error("Operator release center requires rollback and clone-template actions.");
  }
  if (args.monitor.replayControls.length < 3) {
    throw new Error("Operator monitor requires replay controls for source events, primitive runs, and projections.");
  }
  return args;
}
