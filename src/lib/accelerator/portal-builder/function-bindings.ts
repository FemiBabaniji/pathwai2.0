import {
  assertAcceleratorBusinessFunctionProjectionOnly,
  type AcceleratorBusinessFunction,
  type AcceleratorPortalObjectClass,
} from "@/lib/accelerator/object-system";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type { PortalBuilderBlock } from "./blocks";

export const ACCELERATOR_PORTAL_FUNCTION_BINDING_SCHEMA = "accelerator.portal_function_binding";
export const ACCELERATOR_PORTAL_FUNCTION_BINDING_VERSION = 1;

export type PortalFunctionBindingRisk = "low" | "medium" | "high";

export type PortalFunctionBinding = {
  schema: typeof ACCELERATOR_PORTAL_FUNCTION_BINDING_SCHEMA;
  version: typeof ACCELERATOR_PORTAL_FUNCTION_BINDING_VERSION;
  bindingId: string;
  blockId: string;
  actionId: string;
  primitiveId: string;
  businessFunctionId: string;
  allowedObjectClasses: readonly AcceleratorPortalObjectClass[];
  policyClass: string;
  inputSchema: string;
  outputSchema: string;
  workflowBlockType: string;
  projectionEffects: AcceleratorBusinessFunction["projectionEffects"];
  cacheTags: readonly string[];
  mcpExposure: AcceleratorBusinessFunction["mcpExposure"];
  idempotency: AcceleratorBusinessFunction["idempotency"];
  risk: PortalFunctionBindingRisk;
  requiresConfirmation: boolean;
  requiresReview: boolean;
  runtimeOnly: true;
};

export function buildPortalFunctionBindingsForBlock(block: PortalBuilderBlock): PortalFunctionBinding[] {
  return block.primitiveActionBindings
    .filter((action) => action.businessFunctionId)
    .map((action) => {
      const businessFunction = assertAcceleratorBusinessFunctionProjectionOnly(action.businessFunctionId ?? "");
      const bindingHash = hashAcceleratorPrimitiveValue({
        blockId: block.blockId,
        actionId: action.actionId,
        primitiveId: action.primitiveId,
        businessFunctionId: businessFunction.functionId,
      });

      return {
        schema: ACCELERATOR_PORTAL_FUNCTION_BINDING_SCHEMA,
        version: ACCELERATOR_PORTAL_FUNCTION_BINDING_VERSION,
        bindingId: `portal_function_binding_${bindingHash.slice(0, 24)}`,
        blockId: block.blockId,
        actionId: action.actionId,
        primitiveId: action.primitiveId,
        businessFunctionId: businessFunction.functionId,
        allowedObjectClasses: businessFunction.allowedObjectClasses,
        policyClass: policyClassForAction(action.actionId),
        inputSchema: businessFunction.inputSchema,
        outputSchema: businessFunction.outputSchema,
        workflowBlockType: `workflow.block.${action.actionId.replace("block.action.", "")}`,
        projectionEffects: businessFunction.projectionEffects,
        cacheTags: businessFunction.cacheTags,
        mcpExposure: businessFunction.mcpExposure,
        idempotency: businessFunction.idempotency,
        risk: riskForAction(action.actionId),
        requiresConfirmation: action.requiresConfirmation || riskForAction(action.actionId) !== "low",
        requiresReview: action.requiresReview || riskForAction(action.actionId) === "high",
        runtimeOnly: true,
      } satisfies PortalFunctionBinding;
    });
}

export function assertPortalFunctionBindingRuntimeOnly(binding: PortalFunctionBinding) {
  if (!binding.runtimeOnly) {
    throw new Error(`Function binding ${binding.bindingId} must execute through primitive runtime.`);
  }
  return binding;
}

export function hashPortalFunctionBindings(bindings: readonly PortalFunctionBinding[]) {
  return hashAcceleratorPrimitiveValue(bindings);
}

function riskForAction(actionId: string): PortalFunctionBindingRisk {
  if (/extract_evidence/.test(actionId)) return "high";
  if (/apply_patch|update_profile|materialize/.test(actionId)) return "medium";
  return "low";
}

function policyClassForAction(actionId: string) {
  if (/extract_evidence/.test(actionId)) return "accelerator.document.write";
  if (/compute_readiness/.test(actionId)) return "accelerator.business_function.execute";
  return "accelerator.object_projection.write";
}
