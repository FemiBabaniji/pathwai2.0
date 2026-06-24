import {
  buildAcceleratorObjectMcpResourceUri,
  buildAcceleratorProjectionCitation,
  type AcceleratorObjectProjectionRecord,
  type AcceleratorPortalObject,
} from "@/lib/accelerator/object-system";
import { ACCELERATOR_MCP_OUTPUT_TOOLS } from "@/lib/accelerator/output-plane";
import type { ClientPortalDashboardRelease } from "./dashboard-releases";
import type { ClientPortalNudgeRequest } from "./nudges";

export const ACCELERATOR_CLIENT_PORTAL_CONTEXT_SCHEMA = "accelerator.client_portal.context";
export const ACCELERATOR_CLIENT_PORTAL_CONTEXT_VERSION = 1;

export const CLIENT_PORTAL_MCP_RESOURCES = [{
  name: "accelerator.client_portal.dashboard",
  uriTemplate: "accelerator://dashboards/{dashboardReleaseId}",
  permissionClass: "accelerator.object.read",
}, {
  name: "accelerator.client_portal.nudges",
  uriTemplate: "accelerator://objects/{objectClass}/{objectId}/nudges",
  permissionClass: "accelerator.object_projection.read",
}, {
  name: "accelerator.client_portal.documents",
  uriTemplate: "accelerator://objects/{objectClass}/{objectId}/documents",
  permissionClass: "accelerator.document.read",
}, {
  name: "accelerator.client_portal.projection_status",
  uriTemplate: "accelerator://dashboards/{dashboardReleaseId}/projection-status",
  permissionClass: "accelerator.object_projection.read",
}] as const;

export const CLIENT_PORTAL_MCP_TOOLS = [{
  name: ACCELERATOR_MCP_OUTPUT_TOOLS.proposeOutputMaterialization,
  primitiveId: "accelerator.output.propose_materialization",
}, {
  name: ACCELERATOR_MCP_OUTPUT_TOOLS.inspectOutputReceipt,
  primitiveId: "accelerator.output.inspect_receipt",
}, {
  name: ACCELERATOR_MCP_OUTPUT_TOOLS.inspectProjectionFreshness,
  primitiveId: "accelerator.output.inspect_freshness",
}, {
  name: ACCELERATOR_MCP_OUTPUT_TOOLS.readCitationPacket,
  primitiveId: "accelerator.output.read_citation_packet",
}] as const;

export type ClientPortalExternalContext = {
  schema: typeof ACCELERATOR_CLIENT_PORTAL_CONTEXT_SCHEMA;
  version: typeof ACCELERATOR_CLIENT_PORTAL_CONTEXT_VERSION;
  dashboardReleaseId: string;
  objectId: string;
  objectClass: AcceleratorPortalObject["objectClass"];
  resources: readonly string[];
  tools: typeof CLIENT_PORTAL_MCP_TOOLS;
  citations: readonly ReturnType<typeof buildAcceleratorProjectionCitation>[];
  nudges: readonly {
    nudgeId: string;
    reason: string;
    requestedAction: string;
    status: string;
  }[];
  freshnessWarnings: readonly string[];
};

export function buildClientPortalExternalContext(args: {
  release: ClientPortalDashboardRelease;
  object: AcceleratorPortalObject;
  projections: readonly AcceleratorObjectProjectionRecord[];
  nudges?: readonly ClientPortalNudgeRequest[];
}): ClientPortalExternalContext {
  const freshnessWarnings = [
    ...args.projections
      .filter((projection) => projection.status === "stale" || projection.status === "failed")
      .map((projection) => `${projection.channel}:${projection.status}`),
    ...(args.nudges ?? [])
      .filter((nudge) => nudge.status !== "completed")
      .map((nudge) => `nudge:${nudge.requestedAction}:${nudge.status}`),
  ];

  return {
    schema: ACCELERATOR_CLIENT_PORTAL_CONTEXT_SCHEMA,
    version: ACCELERATOR_CLIENT_PORTAL_CONTEXT_VERSION,
    dashboardReleaseId: args.release.dashboardReleaseId,
    objectId: args.object.objectId,
    objectClass: args.object.objectClass,
    resources: [
      `accelerator://dashboards/${args.release.dashboardReleaseId}`,
      buildAcceleratorObjectMcpResourceUri({
        objectClass: args.object.objectClass,
        objectId: args.object.objectId,
      }),
      `accelerator://objects/${args.object.objectClass}/${args.object.objectId}/nudges`,
      `accelerator://dashboards/${args.release.dashboardReleaseId}/projection-status`,
    ],
    tools: CLIENT_PORTAL_MCP_TOOLS,
    citations: args.projections.map(buildAcceleratorProjectionCitation),
    nudges: (args.nudges ?? []).map((nudge) => ({
      nudgeId: nudge.nudgeId,
      reason: nudge.reason,
      requestedAction: nudge.requestedAction,
      status: nudge.status,
    })),
    freshnessWarnings,
  };
}

export function assertClientPortalExternalContextIsPolicyReady(context: ClientPortalExternalContext) {
  if (context.resources.some((resource) => !resource.startsWith("accelerator://"))) {
    throw new Error("Client portal external context must expose accelerator MCP resources only.");
  }
  if (context.tools.some((tool) => String(tool.primitiveId) === "accelerator.object.apply_patch")) {
    throw new Error("Client portal MCP context must not expose direct object mutation tools.");
  }
  if (context.citations.length === 0) {
    throw new Error("Client portal external context requires source/object/projection citations.");
  }
  return context;
}
