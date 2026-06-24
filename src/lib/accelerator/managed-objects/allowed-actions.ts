import type {
  ManagedObjectActionDecision,
  ManagedObjectArchetype,
  ManagedObjectFieldBag,
  ManagedObjectState,
} from "./contracts";
import { evaluateManagedObjectState } from "./state-machine";

export function deriveManagedObjectAllowedActions(args: {
  archetype: ManagedObjectArchetype;
  fields?: ManagedObjectFieldBag | null;
  state: ManagedObjectState;
}) {
  const evaluation = evaluateManagedObjectState({
    archetype: args.archetype,
    fields: args.fields ?? {},
    state: args.state,
  });
  return evaluation.readyForCurrentState ? evaluation.allowedActions : [];
}

export function deriveManagedObjectActionDecision(args: {
  action: string;
  archetype: ManagedObjectArchetype;
  fields?: ManagedObjectFieldBag | null;
  state: ManagedObjectState;
}): ManagedObjectActionDecision {
  const stateDefinition = args.archetype.lifecycle.find((candidate) => candidate.state === args.state);
  if (!stateDefinition) {
    return {
      archetypeId: args.archetype.archetypeId,
      action: args.action,
      state: args.state,
      allowed: false,
      reason: "unknown_state",
      missingRequiredFields: [],
      missingAnyOfRequirements: [],
      policyGates: [],
      primitiveBinding: null,
      reviewRequired: false,
    };
  }

  const primitiveBinding = args.archetype.primitives.find((candidate) => (
    candidate.action === args.action && candidate.allowedStates.includes(args.state)
  )) ?? null;
  const reviewRequired = args.archetype.reviewPolicy.operatorReviewRequiredForStates.includes(args.state)
    || args.archetype.reviewPolicy.operatorReviewRequiredForActions.includes(args.action);

  if (!stateDefinition.allowedActions.includes(args.action)) {
    return {
      archetypeId: args.archetype.archetypeId,
      action: args.action,
      state: args.state,
      allowed: false,
      reason: "action_not_declared_for_state",
      missingRequiredFields: [],
      missingAnyOfRequirements: [],
      policyGates: stateDefinition.policyGates,
      primitiveBinding,
      reviewRequired,
    };
  }

  const evaluation = evaluateManagedObjectState({
    archetype: args.archetype,
    fields: args.fields ?? {},
    state: args.state,
  });
  if (!evaluation.readyForCurrentState) {
    return {
      archetypeId: args.archetype.archetypeId,
      action: args.action,
      state: args.state,
      allowed: false,
      reason: "state_missing_requirements",
      missingRequiredFields: evaluation.missingRequiredFields,
      missingAnyOfRequirements: evaluation.missingAnyOfRequirements,
      policyGates: evaluation.policyGates,
      primitiveBinding,
      reviewRequired,
    };
  }

  const missingPrimitiveGates = primitiveBinding?.requiredPolicyGates.filter((gate) => (
    !evaluation.policyGates.includes(gate)
  )) ?? [];
  if (missingPrimitiveGates.length > 0) {
    return {
      archetypeId: args.archetype.archetypeId,
      action: args.action,
      state: args.state,
      allowed: false,
      reason: "primitive_policy_gate_missing",
      missingRequiredFields: [],
      missingAnyOfRequirements: [],
      policyGates: evaluation.policyGates,
      primitiveBinding,
      reviewRequired,
    };
  }

  return {
    archetypeId: args.archetype.archetypeId,
    action: args.action,
    state: args.state,
    allowed: true,
    reason: null,
    missingRequiredFields: [],
    missingAnyOfRequirements: [],
    policyGates: evaluation.policyGates,
    primitiveBinding,
    reviewRequired,
  };
}

export function assertManagedObjectActionAllowed(args: {
  action: string;
  archetype: ManagedObjectArchetype;
  fields?: ManagedObjectFieldBag | null;
  state: ManagedObjectState;
}) {
  const decision = deriveManagedObjectActionDecision(args);
  if (decision.reason === "unknown_state") {
    throw new Error(`State ${args.state} is not defined by ${args.archetype.archetypeId}.`);
  }
  if (decision.reason === "action_not_declared_for_state") {
    throw new Error(`Action ${args.action} is not allowed while ${args.archetype.archetypeId} is in ${args.state}.`);
  }
  if (decision.reason === "state_missing_requirements") {
    throw new Error(`Action ${args.action} is blocked because ${args.archetype.archetypeId} is missing required state fields.`);
  }
  if (decision.reason === "primitive_policy_gate_missing") {
    throw new Error(`Action ${args.action} is blocked because ${args.archetype.archetypeId} is missing primitive policy gates.`);
  }
  return true;
}
