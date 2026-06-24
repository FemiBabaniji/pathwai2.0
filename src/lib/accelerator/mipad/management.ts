import { buildMipadAccessMatrix } from "./access-control";
import { auditMipadEndToEndFlow } from "./audit";
import type { MipadEndToEndFlow } from "./runtime";

export type MipadPortalManagementAction =
  | "create_portal"
  | "configure_external_sources"
  | "publish_release"
  | "rollback_release"
  | "replay_source_event"
  | "rerun_primitive"
  | "refresh_projection"
  | "inspect_mcp_context"
  | "request_missing_context"
  | "export_portal_report";

export type MipadPortalManagementState = {
  schema: "accelerator.mipad.management_state";
  version: 1;
  portalId: string;
  solutionId: string;
  releaseId: string;
  operatorWorkspacePath: string;
  actions: readonly MipadPortalManagementAction[];
  health: "healthy" | "warning" | "failed";
  connectorHealth: readonly {
    sourceKind: string;
    state: string;
    status: string;
  }[];
  counters: {
    sourceEvents: number;
    portalObjects: number;
    primitiveRuns: number;
    projections: number;
    mcpResources: number;
  };
  accessMatrix: ReturnType<typeof buildMipadAccessMatrix>;
  gateAudit: ReturnType<typeof auditMipadEndToEndFlow>;
};

export function buildMipadPortalManagementState(flow: MipadEndToEndFlow) {
  const gateAudit = auditMipadEndToEndFlow(flow);
  const connectorHealth = flow.connectorBindings.map((binding) => ({
    sourceKind: binding.sourceKind,
    state: binding.connectionState,
    status: binding.healthCheck.status,
  }));
  const failedConnectors = connectorHealth.filter((entry) => entry.status !== "passing").length;
  const firstHonoree = flow.honorees[0];

  return {
    schema: "accelerator.mipad.management_state",
    version: 1,
    portalId: flow.portal.portalId,
    solutionId: flow.portal.solutionId,
    releaseId: flow.release.releaseId,
    operatorWorkspacePath: flow.portal.workspacePath,
    actions: [
      "create_portal",
      "configure_external_sources",
      "publish_release",
      "rollback_release",
      "replay_source_event",
      "rerun_primitive",
      "refresh_projection",
      "inspect_mcp_context",
      "request_missing_context",
      "export_portal_report",
    ],
    health: gateAudit.status === "closed" && failedConnectors === 0 ? "healthy" : "warning",
    connectorHealth,
    counters: {
      sourceEvents: flow.honorees.length,
      portalObjects: flow.honorees.length,
      primitiveRuns: flow.honorees.reduce((total, entry) => total + entry.primitiveRuns.length, 0),
      projections: flow.honorees.reduce((total, entry) => total + entry.projections.length, 0),
      mcpResources: 2 + (flow.honorees.length * 4),
    },
    accessMatrix: buildMipadAccessMatrix({
      tenantId: flow.portal.tenantId,
      portalId: flow.portal.portalId,
      honoreeId: firstHonoree?.fixture.honoreeId ?? "honoree_mipad_unknown",
    }),
    gateAudit,
  } satisfies MipadPortalManagementState;
}

export function assertMipadPortalManageable(state: MipadPortalManagementState) {
  const requiredActions: readonly MipadPortalManagementAction[] = [
    "configure_external_sources",
    "publish_release",
    "rollback_release",
    "replay_source_event",
    "rerun_primitive",
    "refresh_projection",
    "inspect_mcp_context",
    "request_missing_context",
  ];
  const missing = requiredActions.filter((action) => !state.actions.includes(action));
  if (missing.length > 0) {
    throw new Error(`MIPAD portal management is missing actions: ${missing.join(", ")}`);
  }
  if (state.health !== "healthy") {
    throw new Error(`MIPAD portal management health is ${state.health}.`);
  }
  return state;
}
