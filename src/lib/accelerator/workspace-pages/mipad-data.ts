import {
  ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKFLOW,
  buildAcceleratorDocumentIngestionTemporalPlan,
} from "@/lib/accelerator/orchestration/temporal/contracts";
import {
  MIPAD_DASHBOARD_BLOCKS,
  MIPAD_PORTAL_SLUG,
  assertMipadEndToEndFlowStructurallyReady,
  assertMipadPortalManageable,
  buildMipadEndToEndFlow,
  buildMipadPortalManagementState,
  type MipadPortalManagementState,
} from "@/lib/accelerator/mipad";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";

type BuildAcceleratorMipadWorkspacePageDataArgs = {
  actorId: string;
  generatedAt?: string | null;
  solutionSlug?: string | null;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
};

export type AcceleratorMipadWorkspaceGateAudit = {
  gateId: string;
  label: string;
  status: "blocked" | "closed";
  engineerAudit: string;
  evidence: string;
};

const MIPAD_WORKSPACE_CREATION_STEPS = [
  "Operator opens Accelerator workspace",
  "Solutions",
  "New solution",
  "selects member_portfolio",
  "chooses honoree_member object class",
  "selects profile, documents, speaker readiness, event readiness, open-to, latest activity widgets",
  "maps manual, Airtable, portal form, upload, and activity sources",
  "publishes dashboard release",
  "creates PortalObjects",
  "runs primitive functions",
  "exposes MCP context",
] as const;

export function buildAcceleratorMipadWorkspacePageData(
  args: BuildAcceleratorMipadWorkspacePageDataArgs,
) {
  const generatedAt = args.generatedAt ?? new Date().toISOString();
  const flow = buildMipadWorkspaceFlow(args, generatedAt);
  const management = assertMipadPortalManageable(buildMipadPortalManagementState(flow));
  const firstHonoree = flow.honorees[0];
  const temporalPlan = buildMipadWorkspaceTemporalPlan({ actorId: args.actorId, firstHonoree, flow });
  const durableEvidence = buildMipadWorkspaceDurableEvidence();

  return {
    generatedAt,
    contextSource: "fixture_flow" as const,
    productionReady: false,
    productionReadinessLabel: "Fixture preview; durable server evidence required",
    tenantName: args.tenantName,
    tenantSlug: args.tenantSlug,
    workspacePath: flow.portal.workspacePath,
    flow: buildMipadWorkspaceFlowSummary(flow),
    creationSteps: MIPAD_WORKSPACE_CREATION_STEPS,
    widgets: buildMipadWorkspaceWidgetRows(),
    connectors: buildMipadWorkspaceConnectorRows(flow),
    honorees: buildMipadWorkspaceHonoreeRows(flow),
    counters: management.counters,
    managementActions: management.actions,
    access: buildMipadWorkspaceAccessSummary(management),
    mcp: buildMipadWorkspaceMcpSummary({
      portalId: flow.portal.portalId,
      tenantId: flow.portal.tenantId,
      releaseId: flow.release.releaseId,
    }),
    temporal: buildMipadWorkspaceTemporalSummary({ firstHonoree, flow, temporalPlan }),
    gateAudits: buildMipadWorkspaceGateAudits({
      connectorCount: flow.connectorBindings.length,
      durableEvidence,
      honoreeCount: flow.honorees.length,
      mcpReady: false,
      projectionCount: management.counters.projections,
      primitiveRunCount: management.counters.primitiveRuns,
      temporalWorkflowId: temporalPlan?.workflowId ?? null,
      workspacePath: flow.portal.workspacePath,
    }),
  };
}

export function loadAcceleratorMipadWorkspacePageData(args: {
  solutionSlug?: string | null;
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  return buildAcceleratorMipadWorkspacePageData({
    actorId: args.workspace.sessionUserEmail ?? args.workspace.tenantRole,
    solutionSlug: args.solutionSlug,
    tenantId: args.workspace.tenant.id,
    tenantName: args.workspace.tenant.name,
    tenantSlug: args.workspace.tenant.slug,
  });
}

export type AcceleratorMipadWorkspacePageData = ReturnType<typeof buildAcceleratorMipadWorkspacePageData>;

function buildMipadWorkspaceFlow(args: BuildAcceleratorMipadWorkspacePageDataArgs, generatedAt: string) {
  return assertMipadEndToEndFlowStructurallyReady(buildMipadEndToEndFlow({
    generatedAt,
    tenantId: args.tenantId,
    tenantName: args.tenantName,
    tenantSlug: args.tenantSlug,
    portalSlug: args.solutionSlug ?? MIPAD_PORTAL_SLUG,
  }));
}

function buildMipadWorkspaceDurableEvidence() {
  return {
    workspaceLoaded: false,
    flowLoaded: false,
    connectorsLoaded: false,
    runtimeLoaded: false,
    temporalExecutionLoaded: false,
  };
}

function buildMipadWorkspaceTemporalPlan(args: {
  actorId: string;
  firstHonoree: ReturnType<typeof buildMipadWorkspaceFlow>["honorees"][number] | undefined;
  flow: ReturnType<typeof buildMipadWorkspaceFlow>;
}) {
  if (!args.firstHonoree) return null;
  return buildAcceleratorDocumentIngestionTemporalPlan({
    tenantId: args.flow.portal.tenantId,
    portalId: args.flow.portal.portalId,
    sourceEventId: args.firstHonoree.sourceEvent.sourceEventId,
    entityId: `document_asset:${args.firstHonoree.fixture.honoreeId}:speaker_sheet`,
    fileRef: `accelerator://tenants/${args.flow.portal.tenantId}/portals/${args.flow.portal.portalId}/documents/${args.firstHonoree.fixture.honoreeId}/speaker-sheet.pdf`,
    primitiveReleaseId: args.flow.release.releaseId,
    actorId: args.actorId,
    inputHash: args.firstHonoree.primitiveRuns[0]?.inputHash ?? args.flow.release.releaseId,
  });
}

function buildMipadWorkspaceFlowSummary(flow: ReturnType<typeof buildMipadWorkspaceFlow>) {
  return {
    tenantId: flow.portal.tenantId,
    portalId: flow.portal.portalId,
    portalSlug: flow.portal.portalSlug,
    solutionId: flow.portal.solutionId,
    solutionType: flow.portal.solutionType,
    releaseId: flow.release.releaseId,
    primaryObjectClass: flow.portal.primaryObjectClass,
    status: flow.portal.status,
  };
}

function buildMipadWorkspaceWidgetRows() {
  return MIPAD_DASHBOARD_BLOCKS.map((block) => ({
    blockId: block.blockId,
    label: block.label,
    widgetId: block.widgetId,
    projectionChannels: block.projectionChannels,
  }));
}

function buildMipadWorkspaceConnectorRows(flow: ReturnType<typeof buildMipadWorkspaceFlow>) {
  return flow.connectorBindings.map((binding) => ({
    bindingId: binding.bindingId,
    label: binding.displayName,
    sourceKind: binding.sourceKind,
    mode: binding.mode,
    connectionState: binding.connectionState,
    credentialBoundary: binding.credentialBoundary,
    readiness: binding.readiness,
    acceptedPayloads: binding.acceptedPayloads,
  }));
}

function buildMipadWorkspaceHonoreeRows(flow: ReturnType<typeof buildMipadWorkspaceFlow>) {
  return flow.honorees.map((entry) => ({
    honoreeId: entry.fixture.honoreeId,
    name: entry.fixture.name,
    objectId: entry.object.objectId,
    sourceEventId: entry.sourceEvent.sourceEventId,
    readinessStatus: entry.readiness.status,
    primitiveRuns: entry.primitiveRuns.length,
    projections: entry.projections.length,
    latestActivityAt: entry.fixture.latestActivityAt,
  }));
}

function buildMipadWorkspaceAccessSummary(
  management: MipadPortalManagementState,
) {
  return {
    memberEntry: management.accessMatrix.memberEntry.every((decision) => decision.allowed),
    tenantOperator: management.accessMatrix.tenantOperator.every((decision) => decision.allowed),
    superTenant: management.accessMatrix.superTenant.every((decision) => decision.allowed),
  };
}

function buildMipadWorkspaceMcpSummary(args: {
  portalId: string;
  releaseId: string;
  tenantId: string;
}) {
  return {
    serverLoadedContextOnly: false,
    readinessPolicyDecision: "deny",
    hierarchyResources: [
      `accelerator://tenants/${args.tenantId}/portals`,
      `accelerator://portals/${args.portalId}/dashboard`,
      `accelerator://projection-status/${args.portalId}`,
      `accelerator://release-context/${args.releaseId}`,
    ],
  };
}

function buildMipadWorkspaceTemporalSummary(args: {
  firstHonoree: ReturnType<typeof buildMipadWorkspaceFlow>["honorees"][number] | undefined;
  flow: ReturnType<typeof buildMipadWorkspaceFlow>;
  temporalPlan: ReturnType<typeof buildMipadWorkspaceTemporalPlan>;
}) {
  if (!args.temporalPlan) return buildEmptyTemporalSummary();
  const honoreeId = args.firstHonoree?.fixture.honoreeId ?? "honoree_mipad_unknown";
  return {
    workflowType: args.temporalPlan.workflowType,
    taskQueue: args.temporalPlan.taskQueue,
    workflowId: args.temporalPlan.workflowId,
    activities: args.temporalPlan.activities,
    signals: args.temporalPlan.signals,
    queries: args.temporalPlan.queries,
    timers: args.temporalPlan.timers,
    hierarchyResourceScopes: [
      `tenant:${args.flow.portal.tenantId}`,
      `portal:${args.flow.portal.portalId}`,
      `honoree:${honoreeId}`,
      `document_asset:${honoreeId}:speaker_sheet`,
    ],
  };
}

function buildEmptyTemporalSummary() {
  return {
    workflowType: ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKFLOW,
    taskQueue: "accelerator-primitives",
    workflowId: null,
    activities: [],
    signals: [],
    queries: [],
    timers: [],
    hierarchyResourceScopes: [],
  };
}

function buildMipadWorkspaceGateAudits(args: {
  connectorCount: number;
  durableEvidence: ReturnType<typeof buildMipadWorkspaceDurableEvidence>;
  honoreeCount: number;
  mcpReady: boolean;
  projectionCount: number;
  primitiveRunCount: number;
  temporalWorkflowId: string | null;
  workspacePath: string;
}): AcceleratorMipadWorkspaceGateAudit[] {
  return [{
    gateId: "gate-1-workspace",
    label: "Workspace Exists",
    status: args.durableEvidence.workspaceLoaded ? "closed" : "blocked",
    engineerAudit: "Fixture route proof cannot close the workspace gate without a durable workspace loader.",
    evidence: args.durableEvidence.workspaceLoaded ? args.workspacePath : "durable tenant workspace row required",
  }, {
    gateId: "gate-2-flow",
    label: "Solution Flow Matches Build",
    status: args.durableEvidence.flowLoaded ? "closed" : "blocked",
    engineerAudit: "Generated honoree fixtures are structural examples, not production flow evidence.",
    evidence: args.durableEvidence.flowLoaded ? `${args.honoreeCount} honoree PortalObjects and ${args.projectionCount} projections` : "durable PortalObjects, source events, primitive runs, and projections required",
  }, {
    gateId: "gate-3-connectors",
    label: "External Source Readiness",
    status: args.durableEvidence.connectorsLoaded ? "closed" : "blocked",
    engineerAudit: "Connector fixture readiness does not count as live external-source readiness.",
    evidence: args.durableEvidence.connectorsLoaded ? `${args.connectorCount} connector bindings with secret-ref boundaries` : "durable connector bindings and credential-bound health checks required",
  }, {
    gateId: "gate-4-runtime",
    label: "Primitive Runtime",
    status: args.durableEvidence.runtimeLoaded ? "closed" : "blocked",
    engineerAudit: "Primitive plans and fixture runs cannot close runtime without persisted run evidence.",
    evidence: args.durableEvidence.runtimeLoaded ? `${args.primitiveRunCount} primitive runs` : "durable primitive run rows required",
  }, {
    gateId: "gate-5-mcp",
    label: "MCP Context",
    status: args.mcpReady ? "closed" : "blocked",
    engineerAudit: "Fixture MCP context is not treated as server-loaded production evidence.",
    evidence: args.mcpReady ? "readiness resource loaded through durable server context" : "durable MCP resource loader is required before this gate can close",
  }, {
    gateId: "gate-6-temporal",
    label: "Temporal Orchestration",
    status: args.durableEvidence.temporalExecutionLoaded ? "closed" : "blocked",
    engineerAudit: "A constructed Temporal plan is not a persisted workflow execution.",
    evidence: args.durableEvidence.temporalExecutionLoaded ? args.temporalWorkflowId ?? "Temporal workflow unavailable" : "durable workflow/run/activity state required",
  }];
}
