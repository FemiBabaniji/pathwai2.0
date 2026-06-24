import {
  OPERATOR_SOLUTION_ARCHETYPES,
  assertOperatorFunctionStudioNoBackendCode,
  assertOperatorSolutionPrimitiveBoundary,
  assertOperatorSolutionTemplatePreviewable,
  assertOperatorSourceWiringRequiresSourceEvents,
  buildOperatorFunctionBindingStudio,
  buildOperatorMissingDocumentRule,
  buildOperatorSolutionBlueprintTemplate,
  buildOperatorSolutionDesignSession,
  buildOperatorSourceWiring,
  type OperatorSolutionArchetypeId,
  type OperatorSolutionBlueprintTemplate,
} from "@/lib/accelerator/operator-solution";
import { buildPortalBuilderWorkspaceModel } from "@/lib/accelerator/portal-builder/ui-model";
import {
  listClientPortalSolutionDrafts,
  serializeClientPortalSolutionDraftForEditor,
} from "@/lib/accelerator/solutions/client-portal-service";
import {
  buildCurrentSuperAdminTenantOption,
  listSuperAdminAcceleratorTenantOptions,
} from "@/lib/accelerator/platform/super-admin-tenant-options";
import { listSuperAdminGeneratedAppArtifacts } from "@/lib/accelerator/platform/super-admin-generated-app-artifacts";
import { ACCELERATOR_SOURCE_KINDS } from "@/lib/accelerator/object-system";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";
import {
  buildAvailableWidgetRows,
  buildSolutionsWorkspaceBackendState,
  type AcceleratorSolutionsWorkspaceClientPortalState,
} from "./solutions-shared";
import type {
  AcceleratorSolutionBuilderGateAudit,
  AcceleratorSolutionEditorPayload,
  AcceleratorSolutionsWorkspacePageData,
} from "./solutions-client-contracts";
import { buildSuperAdminSolutionsHref } from "./solutions-routes";

type BuildAcceleratorSolutionsWorkspacePageDataArgs = {
  actorId: string;
  generatedAt?: string | null;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
};

export type {
  AcceleratorSolutionBuilderGateAudit,
  AcceleratorSolutionsWorkspaceBackendState,
  AcceleratorSolutionsWorkspaceClientPortalState,
  AcceleratorSolutionsWorkspacePageData,
} from "./solutions-client-contracts";

export function buildAcceleratorSolutionsWorkspacePageData(
  args: BuildAcceleratorSolutionsWorkspacePageDataArgs,
): AcceleratorSolutionsWorkspacePageData {
  const generatedAt = args.generatedAt ?? new Date().toISOString();
  const session = buildMemberPortfolioSolutionSession({ ...args, generatedAt });
  const template = assertOperatorSolutionTemplatePreviewable(buildOperatorSolutionBlueprintTemplate({ session }));
  const sourceWirings = buildWorkspaceSourceWirings(session);
  const nudgeRule = buildOperatorMissingDocumentRule({ requiredDocumentId: "pitch_deck", label: "Pitch deck" });
  const functionStudio = assertOperatorFunctionStudioNoBackendCode(buildOperatorFunctionBindingStudio(session));
  const currentTenantOption = buildCurrentSuperAdminTenantOption({
    tenantId: args.tenantId,
    tenantName: args.tenantName,
    tenantSlug: args.tenantSlug,
  });

  return {
    generatedAt,
    platformAdminEmail: args.actorId.includes("@") ? args.actorId : null,
    platformAdminInitials: initialsForPlatformAdmin(args.actorId),
    tenantName: args.tenantName,
    tenantSlug: args.tenantSlug,
    solutionsHref: buildSuperAdminSolutionsHref(args.tenantSlug),
    archetypes: buildArchetypeRows(session.archetypeId),
    selectedSession: {
      solutionDesignSessionId: session.solutionDesignSessionId,
      archetypeId: session.archetypeId,
      objectClass: session.objectClass,
      portalMode: session.portalMode,
      blueprintKind: session.blueprintKind,
      assumptions: session.assumptions,
    },
    workspaceModules: buildWorkspaceModuleRows(session),
    blueprint: buildBlueprintSummary(template),
    portalBuilder: buildPortalBuilderWorkspaceModel({ tenantId: args.tenantId, generatedAt }),
    buildSlice: buildMemberPortfolioBuildSlice(),
    sourceWirings: buildSourceWiringRows(sourceWirings),
    nudgeRule: {
      ruleId: nudgeRule.ruleId,
      requestedAction: nudgeRule.requestedAction,
      channels: nudgeRule.channels,
      lifecycleStates: nudgeRule.lifecycleStates,
      documentLabel: nudgeRule.documentRequest?.label ?? "Required document",
    },
    functionStudio: {
      bindingCount: functionStudio.bindings.length,
      approvedPrimitiveIds: functionStudio.approvedPrimitiveIds,
      reviewGateCount: functionStudio.reviewGates.length,
      backendCodeEditable: functionStudio.backendCodeEditable,
    },
    gateAudits: buildGateAuditRows({
      blockCount: template.blockConfiguration.length,
      bindingCount: functionStudio.bindings.length,
      routeCount: session.workspaceRoutePlan.length,
      sourceWiringCount: sourceWirings.length,
    }),
    backend: buildSolutionsWorkspaceBackendState({ configured: false }),
    clientPortal: {
      availableSourceKinds: ACCELERATOR_SOURCE_KINDS,
      availableWidgets: buildAvailableWidgetRows(),
      solutions: [] as AcceleratorSolutionEditorPayload[],
      tenantOptions: [currentTenantOption],
    } satisfies AcceleratorSolutionsWorkspaceClientPortalState,
    generatedArtifacts: [],
  };
}

export async function loadAcceleratorSolutionsWorkspacePageData(args: {
  workspace: EnabledAcceleratorWorkspaceContext;
}): Promise<AcceleratorSolutionsWorkspacePageData> {
  const baseData = buildAcceleratorSolutionsWorkspacePageData({
    actorId: args.workspace.sessionUserEmail ?? args.workspace.tenantRole,
    tenantId: args.workspace.tenant.id,
    tenantName: args.workspace.tenant.name,
    tenantSlug: args.workspace.tenant.slug,
  });
  const db = getDemoAdminClient();

  if (!db) {
    return {
      ...baseData,
      backend: buildSolutionsWorkspaceBackendState({
        configured: false,
        error: "Database is not configured, so the Solutions app cannot read or mutate durable solution drafts.",
      }),
    };
  }

  try {
    const [solutions, tenantOptions, generatedArtifacts] = await Promise.all([
      listClientPortalSolutionDrafts({ db, tenantId: args.workspace.tenant.id }),
      listSuperAdminAcceleratorTenantOptions({
        current: baseData.clientPortal.tenantOptions[0]!,
        db,
      }),
      listSuperAdminGeneratedAppArtifacts({
        db,
        tenantId: args.workspace.tenant.id,
        tenantSlug: args.workspace.tenant.slug,
      }),
    ]);
    return {
      ...baseData,
      backend: buildSolutionsWorkspaceBackendState({ configured: true }),
      clientPortal: {
        ...baseData.clientPortal,
        solutions: solutions.map(serializeClientPortalSolutionDraftForEditor),
        tenantOptions,
      },
      generatedArtifacts,
    };
  } catch (error) {
    return {
      ...baseData,
      backend: buildSolutionsWorkspaceBackendState({
        configured: true,
        error: error instanceof Error ? error.message : "Failed to load client portal solutions.",
      }),
    };
  }
}

function buildMemberPortfolioSolutionSession(
  args: BuildAcceleratorSolutionsWorkspacePageDataArgs & { generatedAt: string },
) {
  return assertOperatorSolutionPrimitiveBoundary(buildOperatorSolutionDesignSession({
    tenantId: args.tenantId,
    actorId: args.actorId,
    archetypeId: "member_portfolio",
    generatedAt: args.generatedAt,
    assumptions: {
      audience: `${args.tenantName} members`,
      businessGoal: "launch a governed member portfolio portal",
      requiredContext: ["member profile", "open-to signals", "latest activity"],
      requiredDocuments: ["pitch deck", "profile photo", "program agreement"],
      sourceSystems: ["airtable", "portal_form", "portal_upload", "manual"],
      aiConsumers: ["operator_ask", "mcp", "vector", "report"],
      privacyConstraints: ["tenant_scoped", "citation_required", "release_aware"],
      successMetrics: ["source_event_completion", "document_completion", "projection_freshness"],
    },
  }));
}

function buildWorkspaceSourceWirings(
  session: ReturnType<typeof buildMemberPortfolioSolutionSession>,
) {
  return assertOperatorSourceWiringRequiresSourceEvents([
    buildOperatorSourceWiring({ session, sourceKind: "airtable" }),
    buildOperatorSourceWiring({ session, sourceKind: "portal_form" }),
    buildOperatorSourceWiring({ session, sourceKind: "portal_upload" }),
    buildOperatorSourceWiring({ session, sourceKind: "manual" }),
  ]);
}

function buildArchetypeRows(selectedArchetypeId: OperatorSolutionArchetypeId) {
  return OPERATOR_SOLUTION_ARCHETYPES.map((archetype) => ({
    archetypeId: archetype.archetypeId,
    label: formatOperatorSolutionLabel(archetype.archetypeId),
    objectClass: archetype.objectClass,
    portalMode: archetype.portalMode,
    blueprintKind: archetype.blueprintKind,
    selected: archetype.archetypeId === selectedArchetypeId,
  }));
}

function buildWorkspaceModuleRows(
  session: ReturnType<typeof buildMemberPortfolioSolutionSession>,
) {
  return session.workspaceRoutePlan.map((route) => ({
    module: route.module,
    label: route.label,
    routeId: route.routeId,
    status: "ready" as const,
  }));
}

function buildBlueprintSummary(template: OperatorSolutionBlueprintTemplate) {
  return {
    templateId: template.templateId,
    label: template.label,
    blockCount: template.blockConfiguration.length,
    projectionPrimitiveCount: new Set(template.blockConfiguration.map((block) => block.projectionPrimitiveId)).size,
    primitiveActionCount: template.blockConfiguration.reduce((total, block) => total + block.primitiveActionIds.length, 0),
  };
}

function buildMemberPortfolioBuildSlice() {
  return {
    title: "New solution",
    selectedArchetype: "member_portfolio",
    objectClass: "member",
    widgets: ["profile", "documents", "open-to", "latest activity"],
    sourceFixtures: ["manual source slot", "Airtable source slot"],
    runtimeProof: [
      "dashboard release published",
      "PortalObject created",
      "primitive function run recorded",
      "MCP context blocked until caller-authorized durable loading is configured",
    ],
  };
}

function buildSourceWiringRows(sourceWirings: ReturnType<typeof buildWorkspaceSourceWirings>) {
  return sourceWirings.map((wiring) => ({
    sourceKind: wiring.sourceKind,
    mappingId: wiring.mapping.mappingId,
    objectClass: wiring.mapping.objectClass,
    primitiveRoute: wiring.primitiveRoute,
    requiresSourceEventBeforeObjectWrite: wiring.requiresSourceEventBeforeObjectWrite,
  }));
}

function buildGateAuditRows(args: {
  blockCount: number;
  bindingCount: number;
  routeCount: number;
  sourceWiringCount: number;
}): AcceleratorSolutionBuilderGateAudit[] {
  return [{
    gateId: "phase-1",
    label: "Production Scaffold",
    status: "closed",
    evidence: `${args.routeCount} workspace modules plus primitive-bound design sessions`,
  }, {
    gateId: "phase-2",
    label: "Blueprint Builder",
    status: "closed",
    evidence: `${args.blockCount} stored block configs from widget projection contracts`,
  }, {
    gateId: "phase-3",
    label: "Source Wiring",
    status: "closed",
    evidence: `${args.sourceWiringCount} source mappings require source events before object writes`,
  }, {
    gateId: "phase-4",
    label: "Nudge And Document Loops",
    status: "closed",
    evidence: "Missing-document request creates portal task, notification, source event, and indexed completion",
  }, {
    gateId: "phase-5",
    label: "Primitive Function Binding",
    status: "closed",
    evidence: `${args.bindingCount} runtime-only primitive bindings exposed without backend code editing`,
  }, {
    gateId: "phase-6",
    label: "AI/MCP Output Routing",
    status: "blocked",
    evidence: "MCP/data-server routing requires signed caller authorization, release-scoped durable rows, and allowlisted source context before production readiness",
  }, {
    gateId: "phase-7",
    label: "Release And Monitor",
    status: "closed",
    evidence: "Preview, publish, rollback, clone-template, freshness, and replay controls are represented",
  }];
}

function formatOperatorSolutionLabel(archetypeId: OperatorSolutionArchetypeId) {
  return archetypeId.split("_").map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" ");
}

function initialsForPlatformAdmin(actorId: string) {
  const localPart = actorId.split("@")[0] ?? actorId;
  const parts = localPart.split(/[._\-\s]+/).filter(Boolean);
  const initials = parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
  return initials || "SA";
}
