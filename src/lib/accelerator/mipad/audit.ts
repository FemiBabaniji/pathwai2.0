import { buildAcceleratorProjectionCitation } from "@/lib/accelerator/object-system";
import { MIPAD_PRIMITIVE_CONTRACTS } from "./contracts";
import type { MipadEndToEndFlow } from "./runtime";

export type MipadFlowAudit = ReturnType<typeof auditMipadEndToEndFlow>;

export function auditMipadEndToEndFlow(flow: MipadEndToEndFlow) {
  const issues = [
    flow.portal.primaryObjectClass !== "honoree_member" ? "portal primary object class is not honoree_member" : null,
    flow.connectorBindings.some((binding) => binding.connectionState !== "connected")
      ? "one or more external connectors are not connected"
      : null,
    flow.honorees.some((entry) => entry.object.objectClass !== "honoree_member") ? "honoree object class drifted" : null,
    flow.honorees.some((entry) => entry.primitiveRuns.length !== MIPAD_PRIMITIVE_CONTRACTS.length)
      ? "missing MIPAD primitive runs"
      : null,
    flow.honorees.some((entry) => entry.projections.some((projection) => projection.releaseId !== flow.release.releaseId))
      ? "projection escaped release scope"
      : null,
  ].filter((issue): issue is string => Boolean(issue));
  const status = issues.length === 0 ? "closed" : "open";

  return {
    schema: "accelerator.mipad.flow_audit",
    version: 1,
    status,
    issues,
    gates: [
      "portal_created",
      "external_sources_connected",
      "source_events_ingested",
      "objects_created",
      "primitives_run",
      "projections_materialized",
      "mcp_context_ready",
    ].map((gateId) => ({ gateId, status })),
    citations: flow.honorees.flatMap((entry) => entry.projections.map(buildAcceleratorProjectionCitation)),
  } as const;
}

export function assertMipadEndToEndFlowStructurallyReady(flow: MipadEndToEndFlow) {
  const audit = auditMipadEndToEndFlow(flow);
  if (audit.issues.length > 0) {
    throw new Error(`MIPAD fixture flow is not structurally ready: ${audit.issues.join("; ")}`);
  }
  return flow;
}
