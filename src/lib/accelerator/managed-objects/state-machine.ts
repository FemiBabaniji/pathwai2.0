import type {
  ManagedObjectArchetype,
  ManagedObjectFieldBag,
  ManagedObjectState,
  ManagedObjectStateEvaluation,
} from "./contracts";
import {
  deriveManagedObjectMissingFieldsByState,
  deriveMissingManagedObjectRequirements,
  requireManagedObjectStateDefinition,
} from "./field-requirements";

export function evaluateManagedObjectState(args: {
  archetype: ManagedObjectArchetype;
  fields: ManagedObjectFieldBag;
  state: ManagedObjectState;
}): ManagedObjectStateEvaluation {
  const stateDefinition = requireManagedObjectStateDefinition(args.archetype, args.state);
  const missing = deriveMissingManagedObjectRequirements(args);
  return {
    archetypeId: args.archetype.archetypeId,
    state: args.state,
    missingRequiredFields: missing.missingFields,
    missingAnyOfRequirements: missing.missingAnyOfRequirements,
    missingFieldsByNextState: deriveManagedObjectMissingFieldsByState({
      archetype: args.archetype,
      fields: args.fields,
    }),
    allowedActions: stateDefinition.allowedActions,
    emittedProjections: stateDefinition.emittedProjections,
    policyGates: stateDefinition.policyGates,
    readyForCurrentState: missing.missingFields.length === 0 && missing.missingAnyOfRequirements.length === 0,
  };
}

export function assertManagedObjectTransitionAllowed(args: {
  archetype: ManagedObjectArchetype;
  from: ManagedObjectState;
  to: ManagedObjectState;
}) {
  const states = args.archetype.lifecycle.map((state) => state.state);
  const fromIndex = states.indexOf(args.from);
  const toIndex = states.indexOf(args.to);
  if (fromIndex < 0 || toIndex < 0) {
    throw new Error(`Unknown managed object transition ${args.from} -> ${args.to}.`);
  }
  if (toIndex !== fromIndex + 1 && !(args.from === "archived" && args.to === "active_cycle")) {
    throw new Error(`Managed object transition ${args.from} -> ${args.to} is not allowed by archetype ${args.archetype.archetypeId}.`);
  }
  return true;
}
