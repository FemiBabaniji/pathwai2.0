import {
  buildClientPortalDesignSession,
  saveClientPortalDesignSession,
  type ClientPortalDesignSession,
  type ClientPortalDesignSessionStore,
  type ClientPortalMode,
} from "@/lib/accelerator/client-portal";
import type { AcceleratorPortalObjectClass } from "@/lib/accelerator/object-system";
import type { PortalBlueprintKind } from "@/lib/accelerator/portal-builder";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

export const ACCELERATOR_OPERATOR_SOLUTION_SESSION_SCHEMA = "accelerator.operator_solution.design_session";
export const ACCELERATOR_OPERATOR_SOLUTION_SESSION_VERSION = 1;

export type OperatorSolutionArchetypeId =
  | "sales_room"
  | "client_delivery_room"
  | "member_portfolio"
  | "onboarding_room"
  | "network_match_room"
  | "document_collection_room";

export type OperatorSolutionDesignSession = {
  schema: typeof ACCELERATOR_OPERATOR_SOLUTION_SESSION_SCHEMA;
  version: typeof ACCELERATOR_OPERATOR_SOLUTION_SESSION_VERSION;
  solutionDesignSessionId: string;
  tenantId: string;
  actorId: string;
  archetypeId: OperatorSolutionArchetypeId;
  portalMode: ClientPortalMode;
  objectClass: Extract<AcceleratorPortalObjectClass, "client" | "member">;
  blueprintKind: PortalBlueprintKind;
  clientPortalDesignSession: ClientPortalDesignSession;
  workspaceRoutePlan: readonly OperatorSolutionWorkspaceRoute[];
  assumptions: {
    audience: string;
    businessGoal: string;
    requiredContext: readonly string[];
    requiredDocuments: readonly string[];
    sourceSystems: readonly string[];
    aiConsumers: readonly string[];
    privacyConstraints: readonly string[];
    successMetrics: readonly string[];
  };
  createdAt: string;
  updatedAt: string;
};

export type OperatorSolutionWorkspaceRoute = {
  routeId: string;
  label: string;
  path: string;
  module: "solutions" | "blueprints" | "portal_builder" | "source_wiring" | "nudge_studio" | "ai_mcp_outputs" | "release_center" | "operations_monitor";
};

export const OPERATOR_SOLUTION_ARCHETYPES = [{
  archetypeId: "sales_room",
  portalMode: "sales_room",
  objectClass: "client",
  blueprintKind: "client_portal",
}, {
  archetypeId: "client_delivery_room",
  portalMode: "delivery",
  objectClass: "client",
  blueprintKind: "client_portal",
}, {
  archetypeId: "member_portfolio",
  portalMode: "portfolio_space",
  objectClass: "member",
  blueprintKind: "member_portal",
}, {
  archetypeId: "onboarding_room",
  portalMode: "onboarding",
  objectClass: "client",
  blueprintKind: "client_portal",
}, {
  archetypeId: "network_match_room",
  portalMode: "member_dashboard",
  objectClass: "member",
  blueprintKind: "member_portal",
}, {
  archetypeId: "document_collection_room",
  portalMode: "onboarding",
  objectClass: "client",
  blueprintKind: "client_portal",
}] as const satisfies readonly {
  archetypeId: OperatorSolutionArchetypeId;
  portalMode: ClientPortalMode;
  objectClass: Extract<AcceleratorPortalObjectClass, "client" | "member">;
  blueprintKind: PortalBlueprintKind;
}[];

export function buildOperatorSolutionDesignSession(args: {
  tenantId: string;
  actorId: string;
  archetypeId: OperatorSolutionArchetypeId;
  portalId?: string | null;
  generatedAt?: string | null;
  assumptions?: Partial<OperatorSolutionDesignSession["assumptions"]>;
}) {
  const archetype = getOperatorSolutionArchetype(args.archetypeId);
  const generatedAt = args.generatedAt ?? new Date().toISOString();
  const clientPortalDesignSession = buildClientPortalDesignSession({
    tenantId: args.tenantId,
    actorId: args.actorId,
    portalId: args.portalId ?? null,
    portalMode: archetype.portalMode,
    objectClass: archetype.objectClass,
    blueprintKind: archetype.blueprintKind,
    assumptions: {
      audience: args.assumptions?.audience,
      requiredInputs: args.assumptions?.requiredContext,
      externalOutputs: ["ui", "mcp", "vector", "records", "notification"],
    },
    generatedAt,
  });
  const sessionHash = hashAcceleratorPrimitiveValue({
    tenantId: args.tenantId,
    actorId: args.actorId,
    archetypeId: args.archetypeId,
    portalId: args.portalId ?? null,
  });

  return {
    schema: ACCELERATOR_OPERATOR_SOLUTION_SESSION_SCHEMA,
    version: ACCELERATOR_OPERATOR_SOLUTION_SESSION_VERSION,
    solutionDesignSessionId: `solution_design_session_${sessionHash.slice(0, 24)}`,
    tenantId: args.tenantId,
    actorId: args.actorId,
    archetypeId: args.archetypeId,
    portalMode: archetype.portalMode,
    objectClass: archetype.objectClass,
    blueprintKind: archetype.blueprintKind,
    clientPortalDesignSession,
    workspaceRoutePlan: buildOperatorSolutionWorkspaceRoutePlan(args.tenantId),
    assumptions: {
      audience: args.assumptions?.audience ?? "operator-defined client/member audience",
      businessGoal: args.assumptions?.businessGoal ?? "launch governed accelerator portal",
      requiredContext: args.assumptions?.requiredContext ?? ["email", "name", "status"],
      requiredDocuments: args.assumptions?.requiredDocuments ?? ["intake_packet"],
      sourceSystems: args.assumptions?.sourceSystems ?? ["airtable", "portal_form", "manual"],
      aiConsumers: args.assumptions?.aiConsumers ?? ["operator_ask", "mcp", "vector"],
      privacyConstraints: args.assumptions?.privacyConstraints ?? ["tenant_scoped", "server_loaded_context"],
      successMetrics: args.assumptions?.successMetrics ?? ["source_event_completion", "projection_freshness"],
    },
    createdAt: generatedAt,
    updatedAt: generatedAt,
  } satisfies OperatorSolutionDesignSession;
}

export async function saveOperatorSolutionDesignSession(args: {
  solutionStore: { saveSolutionDesignSession: (session: OperatorSolutionDesignSession) => Promise<void> | void };
  clientPortalStore: ClientPortalDesignSessionStore;
  session: OperatorSolutionDesignSession;
}) {
  await args.solutionStore.saveSolutionDesignSession(args.session);
  await saveClientPortalDesignSession(args.clientPortalStore, args.session.clientPortalDesignSession);
  return args.session;
}

export function assertOperatorSolutionPrimitiveBoundary(session: OperatorSolutionDesignSession) {
  const invalidRoutes = session.workspaceRoutePlan.filter((route) => !route.path.startsWith("/dashboard/accelerator/solutions"));
  if (invalidRoutes.length > 0) {
    throw new Error(`Operator solution routes left workspace shell: ${invalidRoutes.map((route) => route.path).join(", ")}`);
  }
  return session;
}

export function buildOperatorSolutionWorkspaceRoutePlan(tenantId: string): OperatorSolutionWorkspaceRoute[] {
  const root = `/dashboard/accelerator/solutions/${tenantId}`;
  return [
    route("solutions", "Solutions", root, "solutions"),
    route("blueprints", "Blueprints", `${root}/blueprints`, "blueprints"),
    route("portal-builder", "Portal Builder", `${root}/portal-builder`, "portal_builder"),
    route("source-wiring", "Source Wiring", `${root}/source-wiring`, "source_wiring"),
    route("nudge-studio", "Nudge Studio", `${root}/nudge-studio`, "nudge_studio"),
    route("ai-mcp-outputs", "AI/MCP Outputs", `${root}/ai-mcp-outputs`, "ai_mcp_outputs"),
    route("release-center", "Release Center", `${root}/release-center`, "release_center"),
    route("operations-monitor", "Operations Monitor", `${root}/operations-monitor`, "operations_monitor"),
  ];
}

export function getOperatorSolutionArchetype(archetypeId: OperatorSolutionArchetypeId) {
  const archetype = OPERATOR_SOLUTION_ARCHETYPES.find((candidate) => candidate.archetypeId === archetypeId);
  if (!archetype) throw new Error(`Unknown operator solution archetype: ${archetypeId}`);
  return archetype;
}

function route(
  routeId: string,
  label: string,
  path: string,
  module: OperatorSolutionWorkspaceRoute["module"],
): OperatorSolutionWorkspaceRoute {
  return { routeId, label, path, module };
}
