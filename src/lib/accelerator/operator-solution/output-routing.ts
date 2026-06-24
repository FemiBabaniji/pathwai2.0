import {
  buildClientPortalExternalContext,
  type ClientPortalDashboardRelease,
  type ClientPortalNudgeRequest,
} from "@/lib/accelerator/client-portal";
import type {
  AcceleratorObjectProjectionRecord,
  AcceleratorPortalObject,
} from "@/lib/accelerator/object-system";
import {
  assertOutputRouteStrictGovernance,
  buildOutputRoute,
  requiredPolicyClassForOutputTargetKind,
  type AcceleratorOutputRoute,
  type AcceleratorOutputTargetKind,
} from "@/lib/accelerator/output-plane";

export const ACCELERATOR_OPERATOR_OUTPUT_ROUTER_SCHEMA = "accelerator.operator_solution.output_router";
export const ACCELERATOR_OPERATOR_OUTPUT_ROUTER_VERSION = 1;

export type OperatorExternalOutputRoute = {
  routeId: string;
  target: "mcp" | "vector" | "operator_ask" | "webhook_crm" | "report" | "notification";
  policyGated: true;
  releaseAware: true;
  citationReady: true;
};

export type OperatorOutputRouter = {
  schema: typeof ACCELERATOR_OPERATOR_OUTPUT_ROUTER_SCHEMA;
  version: typeof ACCELERATOR_OPERATOR_OUTPUT_ROUTER_VERSION;
  routes: readonly OperatorExternalOutputRoute[];
  freshnessWarnings: readonly string[];
  context: ReturnType<typeof buildClientPortalExternalContext>;
};

export type OperatorDurableOutputRoutePlan = {
  schema: "accelerator.operator_solution.durable_output_route_plan";
  version: 1;
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  routes: readonly AcceleratorOutputRoute[];
};

export function buildOperatorOutputRouter(args: {
  release: ClientPortalDashboardRelease;
  object: AcceleratorPortalObject;
  projections: readonly AcceleratorObjectProjectionRecord[];
  nudges?: readonly ClientPortalNudgeRequest[];
}) {
  const context = buildClientPortalExternalContext(args);
  return {
    schema: ACCELERATOR_OPERATOR_OUTPUT_ROUTER_SCHEMA,
    version: ACCELERATOR_OPERATOR_OUTPUT_ROUTER_VERSION,
    routes: [
      outputRoute("mcp"),
      outputRoute("vector"),
      outputRoute("operator_ask"),
      outputRoute("webhook_crm"),
      outputRoute("report"),
      outputRoute("notification"),
    ],
    freshnessWarnings: context.freshnessWarnings,
    context,
  } satisfies OperatorOutputRouter;
}

export function assertOperatorOutputRouterGoverned(router: OperatorOutputRouter) {
  const offender = router.routes.find((route) => !route.policyGated || !route.releaseAware || !route.citationReady);
  if (offender) {
    throw new Error(`Output route ${offender.routeId} is not governed.`);
  }
  if (router.context.citations.length === 0) {
    throw new Error("Operator output router requires citations.");
  }
  return router;
}

export function buildOperatorDurableOutputRoutePlan(args: {
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  projectionTargetIdsByKind?: Partial<Record<AcceleratorOutputTargetKind, string>>;
  targetKinds?: readonly AcceleratorOutputTargetKind[];
  externalWritebackTargetSystemId?: string | null;
}): OperatorDurableOutputRoutePlan {
  const targetKinds = args.targetKinds ?? DEFAULT_DURABLE_OUTPUT_TARGET_KINDS;
  return {
    schema: "accelerator.operator_solution.durable_output_route_plan",
    version: 1,
    tenantId: args.tenantId,
    dataPlaneId: args.dataPlaneId,
    runtimeScopeId: args.runtimeScopeId,
    routes: targetKinds.map((targetKind) => buildOutputRoute({
      tenantId: args.tenantId,
      dataPlaneId: args.dataPlaneId,
      runtimeScopeId: args.runtimeScopeId,
      projectionTargetId: requireProjectionTargetId(args.projectionTargetIdsByKind?.[targetKind], targetKind),
      targetKind,
      targetSystemId: targetKind === "external_writeback"
        ? requireExternalWritebackTargetSystem(args.externalWritebackTargetSystemId)
        : null,
      requiredCitationPolicy: "strict",
      requiredPolicyClass: requiredPolicyClassForOutputTargetKind(targetKind),
    })),
  };
}

export function assertOperatorDurableOutputRoutePlanGoverned(plan: OperatorDurableOutputRoutePlan) {
  if (plan.routes.length === 0) {
    throw new Error("Durable output route plan requires at least one route.");
  }
  for (const route of plan.routes) {
    if (route.tenantId !== plan.tenantId || route.dataPlaneId !== plan.dataPlaneId || route.runtimeScopeId !== plan.runtimeScopeId) {
      throw new Error(`Output route ${route.outputRouteId} does not match the durable plan scope.`);
    }
    assertOutputRouteStrictGovernance(route);
  }
  return plan;
}

function outputRoute(target: OperatorExternalOutputRoute["target"]): OperatorExternalOutputRoute {
  return {
    routeId: `operator_output.${target}`,
    target,
    policyGated: true,
    releaseAware: true,
    citationReady: true,
  };
}

function requireExternalWritebackTargetSystem(targetSystemId: string | null | undefined) {
  if (!targetSystemId) {
    throw new Error("Durable output route plan requires an external writeback target system.");
  }
  return targetSystemId;
}

function requireProjectionTargetId(projectionTargetId: string | null | undefined, targetKind: AcceleratorOutputTargetKind) {
  if (!projectionTargetId) {
    throw new Error(`Durable output route plan requires a projection target id for ${targetKind}.`);
  }
  return projectionTargetId;
}

const DEFAULT_DURABLE_OUTPUT_TARGET_KINDS: readonly AcceleratorOutputTargetKind[] = [
  "portal_projection",
  "app_runtime",
  "customer_app_state",
  "mcp_resource",
  "vector_index",
  "report_artifact",
  "workflow_task",
  "notification",
  "external_writeback",
];
