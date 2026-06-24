import {
  listAcceleratorPrimitiveContracts,
  resolveAcceleratorPrimitiveContractAlias,
} from "@/lib/accelerator/packet/primitive-contracts";
import type {
  AcceleratorPrimitiveActor,
  AcceleratorPrimitiveScope,
} from "./policy";

export function getAcceleratorPrimitiveContract(primitiveId: string) {
  const canonicalPrimitiveId = resolveAcceleratorPrimitiveContractId(primitiveId);
  const contract = listAcceleratorPrimitiveContracts().find((entry) => entry.primitiveId === canonicalPrimitiveId);
  if (!contract) {
    throw new Error(`Unknown accelerator primitive: ${primitiveId}`);
  }
  return contract;
}

export function resolveAcceleratorPrimitiveContractId(primitiveId: string) {
  return resolveAcceleratorPrimitiveContractAlias(primitiveId)?.canonicalPrimitiveId ?? primitiveId;
}

export function buildAcceleratorPrimitiveIdempotencyKey(args: {
  primitiveId: string;
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
  inputHash: string;
}) {
  return [
    args.primitiveId,
    args.scope.tenantId,
    args.scope.portalId ?? "global",
    args.actor.actorId ?? args.actor.actorClass,
    args.scope.sourceEventId ?? args.inputHash,
  ].join(":");
}
