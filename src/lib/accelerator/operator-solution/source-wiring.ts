import {
  buildPortalSourceMapping,
  instantiateMappedPortalObject,
  type MappedPortalObjectResult,
  type PortalSourceMapping,
} from "@/lib/accelerator/portal-builder";
import type { AcceleratorSourceEventStore, AcceleratorSourceKind } from "@/lib/accelerator/object-system";
import type { OperatorSolutionDesignSession } from "./scaffold";

export const ACCELERATOR_OPERATOR_SOURCE_WIRING_SCHEMA = "accelerator.operator_solution.source_wiring";
export const ACCELERATOR_OPERATOR_SOURCE_WIRING_VERSION = 1;

export type OperatorSourceWiring = {
  schema: typeof ACCELERATOR_OPERATOR_SOURCE_WIRING_SCHEMA;
  version: typeof ACCELERATOR_OPERATOR_SOURCE_WIRING_VERSION;
  wiringId: string;
  solutionDesignSessionId: string;
  sourceKind: AcceleratorSourceKind;
  mapping: PortalSourceMapping;
  primitiveRoute: "accelerator.source.capture";
  requiresSourceEventBeforeObjectWrite: true;
};

export function buildOperatorSourceWiring(args: {
  session: OperatorSolutionDesignSession;
  sourceKind: Extract<AcceleratorSourceKind, "airtable" | "portal_form" | "portal_upload" | "manual">;
}) {
  const mapping = buildPortalSourceMapping({
    tenantId: args.session.tenantId,
    portalId: args.session.clientPortalDesignSession.portalId,
    sourceKind: args.sourceKind,
    objectClass: args.session.objectClass,
  });

  return {
    schema: ACCELERATOR_OPERATOR_SOURCE_WIRING_SCHEMA,
    version: ACCELERATOR_OPERATOR_SOURCE_WIRING_VERSION,
    wiringId: `operator_source_wiring_${args.session.solutionDesignSessionId}_${args.sourceKind}`,
    solutionDesignSessionId: args.session.solutionDesignSessionId,
    sourceKind: args.sourceKind,
    mapping,
    primitiveRoute: "accelerator.source.capture",
    requiresSourceEventBeforeObjectWrite: true,
  } satisfies OperatorSourceWiring;
}

export async function runOperatorSourceWiring(args: {
  wiring: OperatorSourceWiring;
  payload: Record<string, unknown>;
  sourceEventStore: AcceleratorSourceEventStore;
  externalId?: string | null;
}) : Promise<MappedPortalObjectResult> {
  return instantiateMappedPortalObject({
    mapping: args.wiring.mapping,
    payload: args.payload,
    externalId: args.externalId ?? null,
    sourceEventStore: args.sourceEventStore,
  });
}

export function assertOperatorSourceWiringRequiresSourceEvents(wirings: readonly OperatorSourceWiring[]) {
  const offenders = wirings.filter((wiring) => !wiring.requiresSourceEventBeforeObjectWrite);
  if (offenders.length > 0) {
    throw new Error(`Operator source wirings bypass source events: ${offenders.map((wiring) => wiring.wiringId).join(", ")}`);
  }
  return wirings;
}
