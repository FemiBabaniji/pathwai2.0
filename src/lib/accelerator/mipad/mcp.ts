import { buildAcceleratorProjectionCitation } from "@/lib/accelerator/object-system";
import {
  requireTenantCapability,
  resolveTenantSecurityMcpRedactionMode,
  type TenantSecurityContext,
} from "@/lib/accelerator/authorization";
import {
  MIPAD_EVENT_SLUG,
  MIPAD_EVENT_WINDOW,
} from "./contracts";
import { buildMipadPortalManagementState } from "./management";
import type { MipadEndToEndFlow, MipadHonoreeRuntime } from "./runtime";

export type MipadMcpResourceDefinition = {
  name: string;
  uriTemplate: string;
  permissionClass: "accelerator.object.read" | "accelerator.object_projection.read" | "accelerator.document.read";
};

const MIPAD_LOCAL_FIXTURE_MCP_RESOURCES = [{
  name: "accelerator.tenant.solution.member_portfolio",
  uriTemplate: "mcp://accelerator/tenants/{tenantId}/portals/{portalId}/solution/honoree-portfolio",
  permissionClass: "accelerator.object.read",
}, {
  name: "accelerator.tenant.portal_object.honoree",
  uriTemplate: "mcp://accelerator/tenants/{tenantId}/portals/{portalId}/honorees/{honoreeId}",
  permissionClass: "accelerator.object.read",
}, {
  name: "accelerator.tenant.portal_object.timeline",
  uriTemplate: "mcp://accelerator/tenants/{tenantId}/portals/{portalId}/honorees/{honoreeId}/timeline",
  permissionClass: "accelerator.object_projection.read",
}, {
  name: "accelerator.tenant.portal_object.readiness",
  uriTemplate: "mcp://accelerator/tenants/{tenantId}/portals/{portalId}/honorees/{honoreeId}/readiness",
  permissionClass: "accelerator.object_projection.read",
}, {
  name: "accelerator.tenant.portal_object.documents",
  uriTemplate: "mcp://accelerator/tenants/{tenantId}/portals/{portalId}/honorees/{honoreeId}/documents",
  permissionClass: "accelerator.document.read",
}, {
  name: "accelerator.tenant.event.recognition_week_2026",
  uriTemplate: "mcp://accelerator/tenants/{tenantId}/portals/{portalId}/events/recognition-week-2026",
  permissionClass: "accelerator.object.read",
}, {
  name: "accelerator.tenant.portal_object.speaker_bureau",
  uriTemplate: "mcp://accelerator/tenants/{tenantId}/portals/{portalId}/speaker-bureau/{honoreeId}",
  permissionClass: "accelerator.object_projection.read",
}] as const satisfies readonly MipadMcpResourceDefinition[];

export function listMipadMcpResourceDefinitions(args: {
  includeLocalFixtureResources?: boolean;
} = {}) {
  if (args.includeLocalFixtureResources !== true || process.env.NODE_ENV === "production") {
    return [];
  }
  return [...MIPAD_LOCAL_FIXTURE_MCP_RESOURCES];
}

export function buildMipadMcpResourcePayload(args: {
  contextSource?: "durable_server_loader" | "fixture_flow";
  uri: string;
  variables?: Record<string, string> | null;
  flow?: MipadEndToEndFlow | null;
  securityContext?: TenantSecurityContext | null;
}) {
  if (!args.flow) {
    throw new Error("MIPAD fixture MCP payloads require an explicit local fixture flow; production MCP uses the generic tenant/portal/release durable loader.");
  }
  const flow = args.flow;
  const contextSource = args.contextSource ?? "fixture_flow";
  if (contextSource === "durable_server_loader") {
    throw new Error("MIPAD MCP durable_server_loader context must be built by the durable MCP resource loader.");
  }
  const uri = args.uri;
  const honoree = readHonoreeFromUri(uri, flow, args.variables ?? {});
  const security = authorizeMipadMcpResource({
    uri,
    honoreeId: honoree?.fixture.honoreeId ?? null,
    tenantId: flow.portal.tenantId,
    context: args.securityContext ?? null,
  });
  const base = {
    schema: "accelerator.tenant_portal.fixture_mcp_resource",
    version: 1,
    uri,
    tenantId: flow.portal.tenantId,
    tenantSlug: flow.portal.tenantSlug,
    portalId: flow.portal.portalId,
    solutionType: flow.portal.solutionType,
    releaseId: flow.release.releaseId,
    serverLoadedContextOnly: false,
    contextSource,
    productionReady: false,
    readinessMode: "fixture_context_only",
    access: {
      tenantScoped: true,
      permissionClass: permissionForUri(uri),
      policyDecision: security.allowed ? "allow" : "deny",
      reason: security.reason,
      redactionMode: security.redactionMode,
      admissionDecisionId: args.securityContext?.admissionDecisionId ?? null,
      accessPolicyVersion: args.securityContext?.accessPolicyVersion ?? null,
    },
  };
  if (!security.allowed) return { ...base, kind: "denied" };

  if (uri.endsWith("/solution/honoree-portfolio")) {
    return { ...base, kind: "solution", portal: flow.portal, release: flow.release, management: buildMipadPortalManagementState(flow) };
  }
  if (uri.endsWith(`/events/${MIPAD_EVENT_SLUG}`)) {
    return { ...base, kind: "event", event: buildEventPayload(flow) };
  }
  if (!honoree) throw new Error(`Unknown MIPAD honoree resource: ${uri}`);
  if (uri.endsWith("/timeline")) return { ...base, kind: "timeline", honoreeId: honoree.fixture.honoreeId, timeline: buildTimeline(honoree) };
  if (uri.endsWith("/readiness")) return { ...base, kind: "readiness", honoreeId: honoree.fixture.honoreeId, readiness: buildReadinessPayload(honoree) };
  if (uri.endsWith("/documents")) {
    return {
      ...base,
      kind: "documents",
      honoreeId: honoree.fixture.honoreeId,
      documents: buildDocumentsPayload(honoree, security.redactionMode),
    };
  }
  if (uri.includes("/speaker-bureau/")) return { ...base, kind: "speaker_bureau", honoreeId: honoree.fixture.honoreeId, speaker: buildSpeakerPayload(honoree) };
  return { ...base, kind: "honoree", honoree: buildHonoreePayload(honoree) };
}

export function readMipadMcpResource(uri: string, flow: MipadEndToEndFlow) {
  return buildMipadMcpResourcePayload({ uri, flow });
}

function buildHonoreePayload(honoree: MipadHonoreeRuntime) {
  return {
    object: honoree.object,
    profile: {
      name: honoree.fixture.name,
      category: honoree.fixture.category,
      organization: honoree.fixture.organization,
      role: honoree.fixture.role,
      location: honoree.fixture.location,
    },
    facts: buildFacts(honoree),
  };
}

function buildTimeline(honoree: MipadHonoreeRuntime) {
  return {
    sourceEvents: [honoree.sourceEvent],
    objectEvents: honoree.objectEvents,
    primitiveRuns: honoree.primitiveRuns,
    projections: honoree.projections.map(buildAcceleratorProjectionCitation),
  };
}

function buildReadinessPayload(honoree: MipadHonoreeRuntime) {
  return {
    ...honoree.readiness,
    latestActivityAt: honoree.fixture.latestActivityAt,
    facts: buildFacts(honoree),
  };
}

function buildDocumentsPayload(honoree: MipadHonoreeRuntime, redactionMode: string = "none") {
  return {
    redactionMode,
    status: honoree.fixture.documentStatus,
    missing: Object.entries(honoree.fixture.documentStatus)
      .filter(([, value]) => value === "missing")
      .map(([key]) => key),
    sourceEventId: honoree.sourceEvent.sourceEventId,
  };
}

function authorizeMipadMcpResource(args: {
  uri: string;
  honoreeId: string | null;
  tenantId: string;
  context: TenantSecurityContext | null;
}) {
  if (!args.context) return { allowed: false, reason: "tenant_security_context_required", redactionMode: "denied" };
  if (args.context.tenantId !== args.tenantId) return { allowed: false, reason: "tenant_mismatch", redactionMode: "denied" };
  const resource = {
    tenantId: args.tenantId,
    objectType: args.honoreeId ? "portal_object" as const : "mcp_resource" as const,
    objectId: args.honoreeId ?? args.uri,
  };
  const capability = requireTenantCapability({
    context: args.context,
    capability: args.context.tenantRole === "member" || args.context.tenantRole === "external"
      ? "portal.own.read"
      : "mcp.read",
    resource,
  });
  if (!capability.allowed) return { allowed: false, reason: capability.reason, redactionMode: "denied" };
  return {
    allowed: true,
    reason: null,
    redactionMode: resolveTenantSecurityMcpRedactionMode({
      context: args.context,
      resource,
      exposesRawDocuments: args.uri.endsWith("/documents"),
    }),
  };
}

function buildSpeakerPayload(honoree: MipadHonoreeRuntime) {
  return {
    openTo: honoree.fixture.openTo,
    topics: honoree.fixture.speakerTopics,
    readinessStatus: honoree.readiness.status,
    sourceEventId: honoree.sourceEvent.sourceEventId,
  };
}

function buildEventPayload(flow: MipadEndToEndFlow) {
  return {
    eventSlug: MIPAD_EVENT_SLUG,
    eventWindow: MIPAD_EVENT_WINDOW,
    honoreeCount: flow.honorees.length,
    readiness: flow.honorees.map((entry) => ({
      honoreeId: entry.fixture.honoreeId,
      score: entry.readiness.score,
      status: entry.readiness.status,
    })),
  };
}

function buildFacts(honoree: MipadHonoreeRuntime) {
  const projection = honoree.projections.find((entry) => entry.channel === "object_projection.mcp_resource") ?? honoree.projections[0];
  const releaseId = projection?.releaseId ?? honoree.objectEvents.at(-1)?.releaseId ?? "release_unknown";
  return [{
    factId: `${honoree.fixture.honoreeId}.profile`,
    label: "Honoree profile",
    observedAt: honoree.sourceEvent.occurredAt,
    sourceEventId: honoree.sourceEvent.sourceEventId,
    primitiveRunId: honoree.primitiveRuns[0]?.runId,
    projectionId: projection?.projectionId,
    releaseId,
  }, {
    factId: `${honoree.fixture.honoreeId}.readiness`,
    label: "Readiness projection",
    observedAt: honoree.primitiveRuns.at(-1)?.observedAt,
    sourceEventId: honoree.sourceEvent.sourceEventId,
    primitiveRunId: honoree.primitiveRuns.at(-1)?.runId,
    projectionId: projection?.projectionId,
    releaseId,
  }];
}

function readHonoreeFromUri(uri: string, flow: MipadEndToEndFlow, variables: Record<string, string>) {
  const honoreeId = variables.honoreeId ?? uri.match(/honorees\/([^/]+)/)?.[1] ?? uri.match(/speaker-bureau\/([^/]+)/)?.[1];
  if (!honoreeId) return null;
  return flow.honorees.find((entry) => entry.fixture.honoreeId === honoreeId) ?? null;
}

function permissionForUri(uri: string): MipadMcpResourceDefinition["permissionClass"] {
  const definition = [...MIPAD_LOCAL_FIXTURE_MCP_RESOURCES].sort((left, right) => (
    right.uriTemplate.length - left.uriTemplate.length
  )).find((entry) => matchesTemplate(uri, entry.uriTemplate));
  return definition?.permissionClass ?? "accelerator.object.read";
}

function matchesTemplate(uri: string, template: string) {
  const pattern = `^${template
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace("\\{tenantId\\}", "[^/]+")
    .replace("\\{portalId\\}", "[^/]+")
    .replace("\\{honoreeId\\}", "[^/]+")}$`;
  return new RegExp(pattern).test(uri);
}
