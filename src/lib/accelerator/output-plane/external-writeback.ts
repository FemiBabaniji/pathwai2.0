import type { AcceleratorObjectProjectionRecord, AcceleratorSourceEvent } from "@/lib/accelerator/object-system";
import {
  type AcceleratorExternalFieldAuthorityRule,
  type AcceleratorExternalObjectBinding,
} from "@/lib/accelerator/external-authority";
import {
  proposeExternalWriteback,
  type AcceleratorWritebackProposal,
} from "@/lib/accelerator/writeback";
import type {
  AcceleratorOutputMaterializationPayloadDescriptor,
  AcceleratorOutputMaterializationReceipt,
  AcceleratorOutputRoute,
} from "./contracts";

export function buildExternalWritebackOutputPayload(args: {
  route: AcceleratorOutputRoute;
  sourceEvent: AcceleratorSourceEvent;
  projection: AcceleratorObjectProjectionRecord;
  outputRef: string;
}): AcceleratorOutputMaterializationPayloadDescriptor {
  if (args.route.targetKind !== "external_writeback") {
    throw new Error(`External writeback materializer cannot handle ${args.route.targetKind}.`);
  }
  const authorityRef = args.sourceEvent.externalAuthorityRef;
  if (!authorityRef) {
    throw new Error("External writeback materialization requires an external authority ref.");
  }
  if (args.route.targetSystemId !== authorityRef.externalSystemId) {
    throw new Error("External writeback materialization route must target the authoritative external system.");
  }
  return {
    schema: "accelerator.output_materialization_payload",
    version: 1,
    targetKind: "external_writeback",
    outputRef: args.outputRef,
    mediaType: "application/vnd.coarray.external-writeback-proposal+json",
    payload: {
      schema: "accelerator.output.external_writeback",
      version: 1,
      tenantId: args.projection.tenantId,
      dataPlaneId: args.projection.dataPlaneId ?? args.sourceEvent.dataPlaneId ?? null,
      runtimeScopeId: args.projection.runtimeScopeId ?? args.sourceEvent.runtimeScopeId ?? null,
      projectionTargetId: args.route.projectionTargetId ?? args.projection.projectionTargetId ?? null,
      projectionId: args.projection.projectionId,
      projectionChannel: args.projection.channel,
      objectId: args.projection.objectId,
      sourceEventId: args.projection.sourceEventId,
      primitiveRunId: args.projection.primitiveRunId,
      releaseId: args.projection.releaseId,
      targetSystemId: authorityRef.externalSystemId,
      externalObjectId: authorityRef.externalObjectId,
      proposalRef: args.outputRef,
      proposalStatus: "proposal_required",
      citationRequired: true,
    },
  };
}

export function proposeExternalWritebackFromOutputReceipt(args: {
  outputReceipt: AcceleratorOutputMaterializationReceipt;
  externalObjectBinding: AcceleratorExternalObjectBinding;
  fieldAuthorityRules: readonly AcceleratorExternalFieldAuthorityRule[];
  proposedPatch: Record<string, unknown>;
  proposedAt?: string | null;
}): AcceleratorWritebackProposal {
  return proposeExternalWriteback({
    outputReceipt: args.outputReceipt,
    externalObjectBinding: args.externalObjectBinding,
    fieldAuthorityRules: args.fieldAuthorityRules,
    targetSystemId: args.outputReceipt.citationPacket.externalSystemId,
    externalObjectId: args.outputReceipt.citationPacket.externalObjectId,
    proposedPatch: args.proposedPatch,
    proposedAt: args.proposedAt,
  });
}
