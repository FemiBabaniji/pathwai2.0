import type { AcceleratorMipadPortalObjectTemporalInput } from "./contracts";
import type { AcceleratorSourceEventIngestionTemporalInput } from "./source-event-workflow-contracts";

export function mipadInputToSourceEventInput(
  input: AcceleratorMipadPortalObjectTemporalInput,
): AcceleratorSourceEventIngestionTemporalInput {
  return {
    tenantId: input.tenantId,
    portalId: input.portalId,
    releaseId: input.solutionReleaseId,
    blueprintId: input.solutionId,
    blueprintReleaseId: input.solutionReleaseId,
    sourceKind: "manual",
    objectClass: "honoree_member",
    externalId: input.sourceEventId || input.honoreeId,
    rawPayloadRef: null,
    normalizedPayload: {
      tenantSlug: input.tenantSlug,
      portalSlug: input.portalSlug,
      solutionId: input.solutionId,
      sourceEventId: input.sourceEventId,
      objectId: input.objectId,
      mipadHonoreeId: input.honoreeId,
    },
    businessFunctionIds: [
      "function.member.compute_readiness",
      "function.member.prepare_media_kit",
      "function.member.summarize_tasks",
      "function.member.filter_announcements",
    ],
    inputHash: input.inputHash,
    actorId: input.actorId,
  };
}

export function buildMipadPortalObjectHierarchy(input: AcceleratorMipadPortalObjectTemporalInput) {
  return {
    tenantId: input.tenantId,
    portalId: input.portalId,
    objectId: input.objectId,
    honoreeId: input.honoreeId,
    scopes: [`tenant:${input.tenantId}`, `portal:${input.portalId}`, `portal_object:${input.objectId}`],
  };
}
