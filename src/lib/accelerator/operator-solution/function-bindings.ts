import {
  assertPortalFunctionBindingRuntimeOnly,
  buildPortalFunctionBindingsForBlock,
  listPortalBuilderBlocks,
  type PortalFunctionBinding,
} from "@/lib/accelerator/portal-builder";
import type { OperatorSolutionDesignSession } from "./scaffold";

export const ACCELERATOR_OPERATOR_FUNCTION_BINDING_STUDIO_SCHEMA = "accelerator.operator_solution.function_binding_studio";
export const ACCELERATOR_OPERATOR_FUNCTION_BINDING_STUDIO_VERSION = 1;

export type OperatorFunctionBindingStudio = {
  schema: typeof ACCELERATOR_OPERATOR_FUNCTION_BINDING_STUDIO_SCHEMA;
  version: typeof ACCELERATOR_OPERATOR_FUNCTION_BINDING_STUDIO_VERSION;
  solutionDesignSessionId: string;
  bindings: readonly PortalFunctionBinding[];
  approvedPrimitiveIds: readonly string[];
  reviewGates: readonly {
    bindingId: string;
    reason: "client_visible" | "high_impact" | "document_evidence";
    required: boolean;
  }[];
  backendCodeEditable: false;
};

export function buildOperatorFunctionBindingStudio(session: OperatorSolutionDesignSession) {
  const blocks = listPortalBuilderBlocks()
    .filter((block) => block.supportedObjectClasses.includes(session.objectClass));
  const bindings = blocks.flatMap(buildPortalFunctionBindingsForBlock).map(assertPortalFunctionBindingRuntimeOnly);

  return {
    schema: ACCELERATOR_OPERATOR_FUNCTION_BINDING_STUDIO_SCHEMA,
    version: ACCELERATOR_OPERATOR_FUNCTION_BINDING_STUDIO_VERSION,
    solutionDesignSessionId: session.solutionDesignSessionId,
    bindings,
    approvedPrimitiveIds: [...new Set(bindings.map((binding) => binding.primitiveId))],
    reviewGates: bindings
      .filter((binding) => binding.requiresReview || binding.requiresConfirmation)
      .map((binding) => ({
        bindingId: binding.bindingId,
        reason: binding.risk === "high" ? "high_impact" : "client_visible",
        required: true,
      })),
    backendCodeEditable: false,
  } satisfies OperatorFunctionBindingStudio;
}

export function assertOperatorFunctionStudioNoBackendCode(studio: OperatorFunctionBindingStudio) {
  if (studio.backendCodeEditable) {
    throw new Error("Operator function binding studio cannot expose backend code edits.");
  }
  if (studio.bindings.some((binding) => !binding.runtimeOnly)) {
    throw new Error("Operator function bindings must execute through primitive runtime.");
  }
  return studio;
}
