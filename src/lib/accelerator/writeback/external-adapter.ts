import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type {
  AcceleratorWritebackDispatch,
  AcceleratorWritebackProposal,
} from "./contracts";

export type AcceleratorExternalWritebackAdapterResult = {
  status: "acknowledged" | "failed";
  externalAckId: string | null;
  externalVersionAfter: string | null;
  failureClass: string | null;
  receivedAt?: string | null;
};

export type AcceleratorExternalWritebackAdapter = {
  dispatchWriteback: (args: {
    proposal: AcceleratorWritebackProposal;
    dispatch: AcceleratorWritebackDispatch;
  }) => Promise<AcceleratorExternalWritebackAdapterResult> | AcceleratorExternalWritebackAdapterResult;
};

export function createPilotExternalWritebackAdapter(args: {
  targetSystemId: string;
  initialObjects?: Record<string, Record<string, unknown>>;
}) {
  const objects = new Map<string, Record<string, unknown>>();
  const versions = new Map<string, number>();
  for (const [externalObjectId, value] of Object.entries(args.initialObjects ?? {})) {
    objects.set(externalObjectId, { ...value });
    versions.set(externalObjectId, 0);
  }

  return {
    dispatchWriteback: ({ proposal, dispatch }) => {
      if (proposal.targetSystemId !== args.targetSystemId) {
        return {
          status: "failed" as const,
          externalAckId: null,
          externalVersionAfter: null,
          failureClass: "target_system_mismatch",
        };
      }
      if (dispatch.proposalId !== proposal.proposalId) {
        return {
          status: "failed" as const,
          externalAckId: null,
          externalVersionAfter: null,
          failureClass: "dispatch_proposal_mismatch",
        };
      }

      const previous = objects.get(proposal.externalObjectId) ?? {};
      const next = {
        ...previous,
        ...proposal.proposedPatch,
      };
      const versionNumber = (versions.get(proposal.externalObjectId) ?? 0) + 1;
      objects.set(proposal.externalObjectId, next);
      versions.set(proposal.externalObjectId, versionNumber);
      const externalVersionAfter = `pilot_version_${hashAcceleratorPrimitiveValue({
        targetSystemId: proposal.targetSystemId,
        externalObjectId: proposal.externalObjectId,
        versionNumber,
        value: next,
      }).slice(0, 24)}`;

      return {
        status: "acknowledged" as const,
        externalAckId: `pilot_ack_${hashAcceleratorPrimitiveValue({
          dispatchId: dispatch.dispatchId,
          externalVersionAfter,
        }).slice(0, 32)}`,
        externalVersionAfter,
        failureClass: null,
      };
    },
    readExternalObject: (externalObjectId: string) => objects.get(externalObjectId) ?? null,
  } satisfies AcceleratorExternalWritebackAdapter & {
    readExternalObject: (externalObjectId: string) => Record<string, unknown> | null;
  };
}
