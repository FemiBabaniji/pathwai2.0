import type {
  ManagedObjectArchetype,
  ManagedObjectState,
} from "./contracts";

export function listManagedObjectProjectionsForState(args: {
  archetype: ManagedObjectArchetype;
  state: ManagedObjectState;
}) {
  return args.archetype.projections.filter((projection) => projection.emittedByStates.includes(args.state));
}

export function requireManagedObjectProjection(args: {
  archetype: ManagedObjectArchetype;
  projectionId: string;
}) {
  const projection = args.archetype.projections.find((candidate) => candidate.projectionId === args.projectionId);
  if (!projection) throw new Error(`Projection ${args.projectionId} is not defined by ${args.archetype.archetypeId}.`);
  return projection;
}
