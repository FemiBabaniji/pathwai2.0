import type { PortalBlueprint, PortalBlueprintRelease } from "./blueprints";

export const PORTAL_BUILDER_PRIMITIVE_ROUTES = {
  publishBlueprint: "accelerator.release.bind_graph",
  instantiateSolution: "accelerator.portal.instantiate_solution",
  instantiateBusinessFunction: "function.portal.instantiate_solution",
  readRuntimeSnapshot: "accelerator.snapshot.read_runtime",
  readLineageTimeline: "accelerator.lineage.read_timeline",
  materializeWidgetOutput: "accelerator.projection.materialize_outbox",
  createRequest: "accelerator.request.create",
  dispatchRequest: "accelerator.request.dispatch",
  captureRequestResponse: "accelerator.request.capture_response",
  evaluateRequestCompletion: "accelerator.request.evaluate_completion",
} as const;

export type PortalBuilderPrimitiveRoutePlan = {
  blueprintId: string;
  releaseId: string | null;
  publish: typeof PORTAL_BUILDER_PRIMITIVE_ROUTES.publishBlueprint;
  instantiate: {
    primitiveId: typeof PORTAL_BUILDER_PRIMITIVE_ROUTES.instantiateSolution;
    businessFunctionId: typeof PORTAL_BUILDER_PRIMITIVE_ROUTES.instantiateBusinessFunction;
    emits: "portal.instantiated";
  };
  runtimeReads: readonly [
    typeof PORTAL_BUILDER_PRIMITIVE_ROUTES.readRuntimeSnapshot,
    typeof PORTAL_BUILDER_PRIMITIVE_ROUTES.readLineageTimeline,
  ];
  projectionMaterialization: typeof PORTAL_BUILDER_PRIMITIVE_ROUTES.materializeWidgetOutput;
  requestLoop: readonly [
    typeof PORTAL_BUILDER_PRIMITIVE_ROUTES.createRequest,
    typeof PORTAL_BUILDER_PRIMITIVE_ROUTES.dispatchRequest,
    typeof PORTAL_BUILDER_PRIMITIVE_ROUTES.captureRequestResponse,
    typeof PORTAL_BUILDER_PRIMITIVE_ROUTES.evaluateRequestCompletion,
  ];
  liveReadsDraft: false;
};

export function buildPortalBuilderPrimitiveRoutePlan(args: {
  blueprint: PortalBlueprint;
  release?: PortalBlueprintRelease | null;
}): PortalBuilderPrimitiveRoutePlan {
  return {
    blueprintId: args.blueprint.blueprintId,
    releaseId: args.release?.releaseId ?? null,
    publish: PORTAL_BUILDER_PRIMITIVE_ROUTES.publishBlueprint,
    instantiate: {
      primitiveId: PORTAL_BUILDER_PRIMITIVE_ROUTES.instantiateSolution,
      businessFunctionId: PORTAL_BUILDER_PRIMITIVE_ROUTES.instantiateBusinessFunction,
      emits: "portal.instantiated",
    },
    runtimeReads: [
      PORTAL_BUILDER_PRIMITIVE_ROUTES.readRuntimeSnapshot,
      PORTAL_BUILDER_PRIMITIVE_ROUTES.readLineageTimeline,
    ],
    projectionMaterialization: PORTAL_BUILDER_PRIMITIVE_ROUTES.materializeWidgetOutput,
    requestLoop: [
      PORTAL_BUILDER_PRIMITIVE_ROUTES.createRequest,
      PORTAL_BUILDER_PRIMITIVE_ROUTES.dispatchRequest,
      PORTAL_BUILDER_PRIMITIVE_ROUTES.captureRequestResponse,
      PORTAL_BUILDER_PRIMITIVE_ROUTES.evaluateRequestCompletion,
    ],
    liveReadsDraft: false,
  };
}

export function assertPortalBuilderRoutePlanTiersToInstantiationPrimitive(
  plan: PortalBuilderPrimitiveRoutePlan,
) {
  if (plan.publish !== "accelerator.release.bind_graph") {
    throw new Error("Portal builder publish must route through accelerator.release.bind_graph.");
  }
  if (plan.instantiate.primitiveId !== "accelerator.portal.instantiate_solution") {
    throw new Error("Portal builder must instantiate through accelerator.portal.instantiate_solution.");
  }
  if (plan.instantiate.businessFunctionId !== "function.portal.instantiate_solution") {
    throw new Error("Portal builder must expose function.portal.instantiate_solution as the business-function alias.");
  }
  if (plan.liveReadsDraft) {
    throw new Error("Published portal runtime cannot read draft projections.");
  }
  return plan;
}
