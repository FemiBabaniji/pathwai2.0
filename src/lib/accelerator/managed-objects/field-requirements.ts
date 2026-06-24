import type {
  ManagedObjectArchetype,
  ManagedObjectFieldBag,
  ManagedObjectState,
  ManagedObjectStateDefinition,
  ManagedObjectStateRequiredAnyOf,
} from "./contracts";

export function deriveMissingManagedObjectFields(args: {
  archetype: ManagedObjectArchetype;
  fields: ManagedObjectFieldBag;
  state: ManagedObjectState;
}) {
  const state = requireManagedObjectStateDefinition(args.archetype, args.state);
  return deriveMissingFieldsForState({
    archetype: args.archetype,
    fields: args.fields,
    state,
  }).missingFields;
}

export function deriveMissingManagedObjectRequirements(args: {
  archetype: ManagedObjectArchetype;
  fields: ManagedObjectFieldBag;
  state: ManagedObjectState;
}) {
  const state = requireManagedObjectStateDefinition(args.archetype, args.state);
  return deriveMissingFieldsForState({
    archetype: args.archetype,
    fields: args.fields,
    state,
  });
}

export function deriveManagedObjectMissingFieldsByState(args: {
  archetype: ManagedObjectArchetype;
  fields: ManagedObjectFieldBag;
}) {
  return Object.fromEntries(args.archetype.lifecycle.map((state) => [
    state.state,
    deriveMissingFieldsForState({
      archetype: args.archetype,
      fields: args.fields,
      state,
    }).missingFields,
  ]));
}

export function isManagedObjectFieldPresent(value: unknown) {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "boolean") return true;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value).length > 0;
  return false;
}

export function requireManagedObjectStateDefinition(
  archetype: ManagedObjectArchetype,
  state: ManagedObjectState,
) {
  const definition = archetype.lifecycle.find((candidate) => candidate.state === state);
  if (!definition) throw new Error(`Archetype ${archetype.archetypeId} does not define state ${state}.`);
  return definition;
}

function deriveMissingFieldsForState(args: {
  archetype: ManagedObjectArchetype;
  fields: ManagedObjectFieldBag;
  state: ManagedObjectStateDefinition;
}) {
  const fieldDefinitionsByName = new Map(args.archetype.fields.map((field) => [field.field, field]));
  const requiredFields = args.state.requiredFields.filter((fieldName) => {
    const definition = fieldDefinitionsByName.get(fieldName);
    if (definition?.virtual && fieldName === "missing_fields") {
      return !hasMissingContextForProgress(args.archetype, args.fields, args.state.state);
    }
    return !isManagedObjectFieldPresent(args.fields[fieldName]);
  });
  const missingAnyOfRequirements = (args.state.requiredAnyOf ?? []).filter((requirement) => (
    !requirement.fields.some((fieldName) => isManagedObjectFieldPresent(args.fields[fieldName]))
  ));
  return {
    missingFields: [...requiredFields],
    missingAnyOfRequirements: [...missingAnyOfRequirements] as readonly ManagedObjectStateRequiredAnyOf[],
  };
}

function hasMissingContextForProgress(
  archetype: ManagedObjectArchetype,
  fields: ManagedObjectFieldBag,
  state: ManagedObjectState,
) {
  if (isManagedObjectFieldPresent(fields.missing_fields)) return true;
  const nextState = nextLifecycleState(archetype, state);
  if (!nextState) return false;
  const missingNextFields = nextState.requiredFields.filter((fieldName) => (
    fieldName !== "missing_fields" && !isManagedObjectFieldPresent(fields[fieldName])
  ));
  return missingNextFields.length > 0;
}

function nextLifecycleState(archetype: ManagedObjectArchetype, state: ManagedObjectState) {
  const index = archetype.lifecycle.findIndex((definition) => definition.state === state);
  return index >= 0 ? archetype.lifecycle[index + 1] ?? null : null;
}
