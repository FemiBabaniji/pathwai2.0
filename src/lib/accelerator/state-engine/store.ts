import type {
  AcceleratorObjectProjectionRecord,
  AcceleratorPortalObject,
  AcceleratorPortalObjectEvent,
  AcceleratorSourceEvent,
} from "@/lib/accelerator/object-system";
import type {
  AcceleratorExternalFieldAuthorityRule,
  AcceleratorExternalObjectBinding,
  AcceleratorSourcePayloadRef,
} from "@/lib/accelerator/external-authority";
import type { AcceleratorOutputMaterializationReceipt } from "@/lib/accelerator/output-plane";
import type { AcceleratorOutputRoute } from "@/lib/accelerator/output-plane";
import type {
  AcceleratorWritebackApprovalPolicy,
  AcceleratorWritebackCompensation,
  AcceleratorWritebackDispatch,
  AcceleratorWritebackProposal,
  AcceleratorWritebackReceipt,
  AcceleratorWritebackValidation,
} from "@/lib/accelerator/writeback";
import type {
  AcceleratorPortalAppArtifactRecord,
  AcceleratorCustomerDataPlane,
  AcceleratorExternalSystem,
  AcceleratorPortalInstance,
  AcceleratorPortalMemberAccessJobRecord,
  AcceleratorProjectionOutboxItem,
  AcceleratorReleaseGraph,
  AcceleratorRuntimeStateTransition,
  AcceleratorRuntimeScope,
  AcceleratorRuntimeScopeProjectionTarget,
  AcceleratorSharedWidgetSyncJobRecord,
} from "./contracts";
import type {
  AcceleratorPortalMemberIntakeRequestRecord,
  AcceleratorPortalMemberIntakeSubmissionRecord,
  AcceleratorPortalMemberSetupSessionRecord,
} from "./member-intake-records";

export type AcceleratorStateEngineStore = {
  recordCustomerDataPlane: (dataPlane: AcceleratorCustomerDataPlane) => Promise<void> | void;
  readCustomerDataPlane: (dataPlaneId: string, tenantId: string) => Promise<AcceleratorCustomerDataPlane | null> | AcceleratorCustomerDataPlane | null;
  recordExternalSystem: (system: AcceleratorExternalSystem) => Promise<void> | void;
  readExternalSystem: (externalSystemId: string, scope: Scope) => Promise<AcceleratorExternalSystem | null> | AcceleratorExternalSystem | null;
  recordRuntimeScope: (runtimeScope: AcceleratorRuntimeScope) => Promise<void> | void;
  readRuntimeScope: (runtimeScopeId: string, scope: Scope) => Promise<AcceleratorRuntimeScope | null> | AcceleratorRuntimeScope | null;
  recordRuntimeScopeProjectionTarget: (target: AcceleratorRuntimeScopeProjectionTarget) => Promise<void> | void;
  readRuntimeScopeProjectionTarget: (projectionTargetId: string, scope: Scope) => Promise<AcceleratorRuntimeScopeProjectionTarget | null> | AcceleratorRuntimeScopeProjectionTarget | null;
  listRuntimeScopeProjectionTargets: (scope: Scope) => Promise<readonly AcceleratorRuntimeScopeProjectionTarget[]> | readonly AcceleratorRuntimeScopeProjectionTarget[];
  recordPortalInstance: (instance: AcceleratorPortalInstance) => Promise<void> | void;
  readPortalInstance: (portalId: string) => Promise<AcceleratorPortalInstance | null> | AcceleratorPortalInstance | null;
  recordReleaseGraph: (graph: AcceleratorReleaseGraph) => Promise<void> | void;
  readReleaseGraph: (releaseId: string, scope?: Scope | null) => Promise<AcceleratorReleaseGraph | null> | AcceleratorReleaseGraph | null;
  recordRuntimeTransition: (transition: AcceleratorRuntimeStateTransition) => Promise<void> | void;
  listRuntimeTransitions: (scope: Scope) => Promise<readonly AcceleratorRuntimeStateTransition[]> | readonly AcceleratorRuntimeStateTransition[];
  recordSourceEvent: (event: AcceleratorSourceEvent) => Promise<void> | void;
  readSourceEvent: (sourceEventId: string, scope?: Scope | null) => Promise<AcceleratorSourceEvent | null> | AcceleratorSourceEvent | null;
  listSourceEvents: (scope: Scope) => Promise<readonly AcceleratorSourceEvent[]> | readonly AcceleratorSourceEvent[];
  recordPortalObject: (object: AcceleratorPortalObject) => Promise<void> | void;
  readPortalObject: (objectId: string, scope?: Scope | null) => Promise<AcceleratorPortalObject | null> | AcceleratorPortalObject | null;
  listPortalObjects: (scope: Scope & { objectClass?: string | null }) => Promise<readonly AcceleratorPortalObject[]> | readonly AcceleratorPortalObject[];
  recordPortalObjectEvent: (event: AcceleratorPortalObjectEvent) => Promise<void> | void;
  listPortalObjectEvents: (scope: Scope) => Promise<readonly AcceleratorPortalObjectEvent[]> | readonly AcceleratorPortalObjectEvent[];
  recordProjectionOutboxItem: (item: AcceleratorProjectionOutboxItem) => Promise<void> | void;
  claimProjectionOutboxItems: (claim: ProjectionOutboxClaim) => Promise<readonly AcceleratorProjectionOutboxItem[]> | readonly AcceleratorProjectionOutboxItem[];
  listProjectionOutboxItems: (scope: Scope) => Promise<readonly AcceleratorProjectionOutboxItem[]> | readonly AcceleratorProjectionOutboxItem[];
  recordObjectProjection: (projection: AcceleratorObjectProjectionRecord) => Promise<void> | void;
  listObjectProjections: (scope: Scope) => Promise<readonly AcceleratorObjectProjectionRecord[]> | readonly AcceleratorObjectProjectionRecord[];
  deleteObjectProjections: (scope: Scope & {
    projectionTargetId?: string | null;
    projectionTargetKind?: string | null;
  }) => Promise<number> | number;
  recordExternalObjectBinding: (binding: AcceleratorExternalObjectBinding) => Promise<void> | void;
  listExternalObjectBindings: (scope: Scope) => Promise<readonly AcceleratorExternalObjectBinding[]> | readonly AcceleratorExternalObjectBinding[];
  recordFieldAuthorityRule: (rule: AcceleratorExternalFieldAuthorityRule) => Promise<void> | void;
  listFieldAuthorityRules: (scope: Scope) => Promise<readonly AcceleratorExternalFieldAuthorityRule[]> | readonly AcceleratorExternalFieldAuthorityRule[];
  recordSourcePayloadRef: (ref: AcceleratorSourcePayloadRef) => Promise<void> | void;
  listSourcePayloadRefs: (scope: Scope) => Promise<readonly AcceleratorSourcePayloadRef[]> | readonly AcceleratorSourcePayloadRef[];
  recordOutputMaterializationReceipt: (receipt: AcceleratorOutputMaterializationReceipt) => Promise<void> | void;
  listOutputMaterializationReceipts: (scope: Scope) => Promise<readonly AcceleratorOutputMaterializationReceipt[]> | readonly AcceleratorOutputMaterializationReceipt[];
  deleteOutputMaterializationReceipts: (scope: Scope & {
    projectionTargetId?: string | null;
    targetKind?: string | null;
  }) => Promise<number> | number;
  recordOutputRoute: (route: AcceleratorOutputRoute) => Promise<void> | void;
  readOutputRoute: (outputRouteId: string, scope: Scope) => Promise<AcceleratorOutputRoute | null> | AcceleratorOutputRoute | null;
  listOutputRoutes: (scope: Scope) => Promise<readonly AcceleratorOutputRoute[]> | readonly AcceleratorOutputRoute[];
  recordWritebackProposal: (proposal: AcceleratorWritebackProposal) => Promise<void> | void;
  recordWritebackApprovalPolicy: (policy: AcceleratorWritebackApprovalPolicy) => Promise<void> | void;
  readWritebackApprovalPolicy: (policyId: string, scope: Scope) => Promise<AcceleratorWritebackApprovalPolicy | null> | AcceleratorWritebackApprovalPolicy | null;
  recordWritebackValidation: (validation: AcceleratorWritebackValidation) => Promise<void> | void;
  readWritebackValidation: (validationId: string, scope: Scope) => Promise<AcceleratorWritebackValidation | null> | AcceleratorWritebackValidation | null;
  recordWritebackDispatch: (dispatch: AcceleratorWritebackDispatch) => Promise<void> | void;
  readWritebackDispatch: (dispatchId: string, scope: Scope) => Promise<AcceleratorWritebackDispatch | null> | AcceleratorWritebackDispatch | null;
  recordWritebackReceipt: (receipt: AcceleratorWritebackReceipt) => Promise<void> | void;
  deleteWritebackReceipts: (scope: Scope & {
    proposalId?: string | null;
    receiptId?: string | null;
    dispatchId?: string | null;
  }) => Promise<number> | number;
  recordWritebackCompensation: (compensation: AcceleratorWritebackCompensation) => Promise<void> | void;
  listWritebackProposals: (scope: Scope) => Promise<readonly AcceleratorWritebackProposal[]> | readonly AcceleratorWritebackProposal[];
  listWritebackReceipts: (scope: Scope) => Promise<readonly AcceleratorWritebackReceipt[]> | readonly AcceleratorWritebackReceipt[];
  recordPortalAppArtifact: (artifact: AcceleratorPortalAppArtifactRecord) => Promise<void> | void;
  readPortalAppArtifact: (artifactId: string) => Promise<AcceleratorPortalAppArtifactRecord | null> | AcceleratorPortalAppArtifactRecord | null;
  listPortalAppArtifacts: (scope: Scope) => Promise<readonly AcceleratorPortalAppArtifactRecord[]> | readonly AcceleratorPortalAppArtifactRecord[];
  recordPortalMemberAccessJob: (job: AcceleratorPortalMemberAccessJobRecord) => Promise<void> | void;
  listPortalMemberAccessJobs: (scope: Scope) => Promise<readonly AcceleratorPortalMemberAccessJobRecord[]> | readonly AcceleratorPortalMemberAccessJobRecord[];
  recordPortalMemberSetupSession: (session: AcceleratorPortalMemberSetupSessionRecord) => Promise<void> | void;
  listPortalMemberSetupSessions: (scope: Scope) => Promise<readonly AcceleratorPortalMemberSetupSessionRecord[]> | readonly AcceleratorPortalMemberSetupSessionRecord[];
  recordPortalMemberIntakeRequest: (request: AcceleratorPortalMemberIntakeRequestRecord) => Promise<void> | void;
  claimPortalMemberIntakeRequest: (intakeRequestId: string, activeSubmissionId: string) => Promise<AcceleratorPortalMemberIntakeRequestRecord | null> | AcceleratorPortalMemberIntakeRequestRecord | null;
  listPortalMemberIntakeRequests: (scope: Scope) => Promise<readonly AcceleratorPortalMemberIntakeRequestRecord[]> | readonly AcceleratorPortalMemberIntakeRequestRecord[];
  recordPortalMemberIntakeSubmission: (submission: AcceleratorPortalMemberIntakeSubmissionRecord) => Promise<void> | void;
  listPortalMemberIntakeSubmissions: (scope: Scope) => Promise<readonly AcceleratorPortalMemberIntakeSubmissionRecord[]> | readonly AcceleratorPortalMemberIntakeSubmissionRecord[];
  recordSharedWidgetSyncJob: (job: AcceleratorSharedWidgetSyncJobRecord) => Promise<void> | void;
  listSharedWidgetSyncJobs: (scope: Scope) => Promise<readonly AcceleratorSharedWidgetSyncJobRecord[]> | readonly AcceleratorSharedWidgetSyncJobRecord[];
};

export type Scope = {
  tenantId: string;
  portalId: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  releaseId?: string | null;
};

export type ProjectionOutboxClaim = {
  scope: Scope;
  claimOwnerId: string;
  claimedAt: string;
  objectId?: string | null;
  outboxItemIds?: readonly string[] | null;
  sourceEventId?: string | null;
};

export function createInMemoryAcceleratorStateEngineStore(): AcceleratorStateEngineStore {
  const customerDataPlanes = new Map<string, AcceleratorCustomerDataPlane>();
  const externalSystems = new Map<string, AcceleratorExternalSystem>();
  const runtimeScopes = new Map<string, AcceleratorRuntimeScope>();
  const runtimeScopeProjectionTargets = new Map<string, AcceleratorRuntimeScopeProjectionTarget>();
  const portalInstances = new Map<string, AcceleratorPortalInstance>();
  const releaseGraphs = new Map<string, AcceleratorReleaseGraph>();
  const sourceEvents = new Map<string, AcceleratorSourceEvent>();
  const portalObjects = new Map<string, AcceleratorPortalObject>();
  const transitions: AcceleratorRuntimeStateTransition[] = [];
  const objectEvents: AcceleratorPortalObjectEvent[] = [];
  const outboxItems = new Map<string, AcceleratorProjectionOutboxItem>();
  const outboxClaimOwners = new Map<string, string>();
  const projections = new Map<string, AcceleratorObjectProjectionRecord>();
  const externalObjectBindings = new Map<string, AcceleratorExternalObjectBinding>();
  const fieldAuthorityRules = new Map<string, AcceleratorExternalFieldAuthorityRule>();
  const sourcePayloadRefs = new Map<string, AcceleratorSourcePayloadRef>();
  const outputRoutes = new Map<string, AcceleratorOutputRoute>();
  const outputReceipts = new Map<string, AcceleratorOutputMaterializationReceipt>();
  const writebackProposals = new Map<string, AcceleratorWritebackProposal>();
  const writebackApprovalPolicies = new Map<string, AcceleratorWritebackApprovalPolicy>();
  const writebackValidations = new Map<string, AcceleratorWritebackValidation>();
  const writebackDispatches = new Map<string, AcceleratorWritebackDispatch>();
  const writebackReceipts = new Map<string, AcceleratorWritebackReceipt>();
  const writebackCompensations = new Map<string, AcceleratorWritebackCompensation>();
  const appArtifacts = new Map<string, AcceleratorPortalAppArtifactRecord>();
  const memberAccessJobs = new Map<string, AcceleratorPortalMemberAccessJobRecord>();
  const setupSessions = new Map<string, AcceleratorPortalMemberSetupSessionRecord>();
  const intakeRequests = new Map<string, AcceleratorPortalMemberIntakeRequestRecord>();
  const intakeSubmissions = new Map<string, AcceleratorPortalMemberIntakeSubmissionRecord>();
  const sharedWidgetSyncJobs = new Map<string, AcceleratorSharedWidgetSyncJobRecord>();

  return {
    recordCustomerDataPlane: (dataPlane) => {
      customerDataPlanes.set(dataPlane.dataPlaneId, dataPlane);
    },
    readCustomerDataPlane: (dataPlaneId, tenantId) => {
      const dataPlane = customerDataPlanes.get(dataPlaneId) ?? null;
      return dataPlane?.tenantId === tenantId ? dataPlane : null;
    },
    recordExternalSystem: (system) => {
      externalSystems.set(system.externalSystemId, system);
    },
    readExternalSystem: (externalSystemId, scope) => filterOneByScope(externalSystems.get(externalSystemId) ?? null, scope),
    recordRuntimeScope: (runtimeScope) => {
      runtimeScopes.set(runtimeScope.runtimeScopeId, runtimeScope);
    },
    readRuntimeScope: (runtimeScopeId, scope) => filterOneByScope(runtimeScopes.get(runtimeScopeId) ?? null, scope),
    recordRuntimeScopeProjectionTarget: (target) => {
      runtimeScopeProjectionTargets.set(target.projectionTargetId, target);
    },
    readRuntimeScopeProjectionTarget: (projectionTargetId, scope) => {
      const target = runtimeScopeProjectionTargets.get(projectionTargetId) ?? null;
      if (!target) return null;
      return target.tenantId === scope.tenantId
        && (scope.runtimeScopeId === undefined || target.runtimeScopeId === scope.runtimeScopeId)
        ? target
        : null;
    },
    listRuntimeScopeProjectionTargets: (scope) => [...runtimeScopeProjectionTargets.values()].filter((target) => (
      target.tenantId === scope.tenantId
      && matchesOptionalPortalScopeValue(target.portalId, scope.portalId)
      && (scope.runtimeScopeId === undefined || target.runtimeScopeId === scope.runtimeScopeId)
    )),
    recordPortalInstance: (instance) => {
      const previous = portalInstances.get(instance.portalId);
      if (
        previous?.runtimeState === "published"
        && instance.runtimeState !== "published"
        && previous.blueprintReleaseId === instance.blueprintReleaseId
      ) {
        return;
      }
      portalInstances.set(instance.portalId, instance);
    },
    readPortalInstance: (portalId) => portalInstances.get(portalId) ?? null,
    recordReleaseGraph: (graph) => {
      releaseGraphs.set(graph.releaseId, graph);
    },
    readReleaseGraph: (releaseId, scope) => filterOneByScope(releaseGraphs.get(releaseId) ?? null, scope),
    recordRuntimeTransition: (transition) => {
      transitions.push(transition);
    },
    listRuntimeTransitions: (scope) => transitions.filter((transition) => matchesScope(transition, scope)),
    recordSourceEvent: (event) => {
      sourceEvents.set(event.sourceEventId, event);
    },
    readSourceEvent: (sourceEventId, scope) => filterOneByScope(sourceEvents.get(sourceEventId) ?? null, scope),
    listSourceEvents: (scope) => [...sourceEvents.values()].filter((event) => matchesScope(event, scope)),
    recordPortalObject: (object) => {
      portalObjects.set(object.objectId, object);
    },
    readPortalObject: (objectId, scope) => filterOneByScope(portalObjects.get(objectId) ?? null, scope),
    listPortalObjects: (scope) => [...portalObjects.values()].filter((object) => (
      matchesScope(object, scope) && (!scope.objectClass || object.objectClass === scope.objectClass)
    )),
    recordPortalObjectEvent: (event) => {
      objectEvents.push(event);
    },
    listPortalObjectEvents: (scope) => objectEvents.filter((event) => matchesScope(event, scope)),
    recordProjectionOutboxItem: (item) => {
      outboxItems.set(item.outboxItemId, item);
      if (item.status !== "pending") outboxClaimOwners.delete(item.outboxItemId);
    },
    claimProjectionOutboxItems: (claim) => {
      const outboxItemIds = claim.outboxItemIds?.length ? new Set(claim.outboxItemIds) : null;
      return [...outboxItems.values()].filter((item) => {
        const owner = outboxClaimOwners.get(item.outboxItemId);
        const matches = item.status === "pending"
          && matchesScope(item, claim.scope)
          && (!outboxItemIds || outboxItemIds.has(item.outboxItemId))
          && (!claim.sourceEventId || item.sourceEventId === claim.sourceEventId)
          && (!claim.objectId || item.objectId === claim.objectId)
          && (!owner || owner === claim.claimOwnerId);
        if (matches) outboxClaimOwners.set(item.outboxItemId, claim.claimOwnerId);
        return matches;
      });
    },
    listProjectionOutboxItems: (scope) => [...outboxItems.values()].filter((item) => matchesScope(item, scope)),
    recordObjectProjection: (projection) => {
      projections.set(projection.projectionId, projection);
    },
    listObjectProjections: (scope) => [...projections.values()].filter((projection) => matchesScope(projection, scope)),
    deleteObjectProjections: (scope) => deleteMatching(projections, (projection) => (
      matchesScope(projection, scope)
      && (scope.projectionTargetId === undefined || projection.projectionTargetId === scope.projectionTargetId)
      && (scope.projectionTargetKind === undefined || projection.projectionTargetKind === scope.projectionTargetKind)
    )),
    recordExternalObjectBinding: (binding) => {
      externalObjectBindings.set(binding.bindingId, binding);
    },
    listExternalObjectBindings: (scope) => [...externalObjectBindings.values()].filter((binding) => matchesScope(binding, scope)),
    recordFieldAuthorityRule: (rule) => {
      fieldAuthorityRules.set(rule.ruleId, rule);
    },
    listFieldAuthorityRules: (scope) => [...fieldAuthorityRules.values()].filter((rule) => matchesScope(rule, scope)),
    recordSourcePayloadRef: (ref) => {
      sourcePayloadRefs.set(ref.payloadRefId, ref);
    },
    listSourcePayloadRefs: (scope) => [...sourcePayloadRefs.values()].filter((ref) => matchesScope(ref, scope)),
    recordOutputMaterializationReceipt: (receipt) => {
      outputReceipts.set(receipt.receiptId, receipt);
    },
    listOutputMaterializationReceipts: (scope) => [...outputReceipts.values()].filter((receipt) => matchesScope(receipt, scope)),
    deleteOutputMaterializationReceipts: (scope) => deleteMatching(outputReceipts, (receipt) => (
      matchesScope(receipt, scope)
      && (scope.projectionTargetId === undefined || receipt.projectionTargetId === scope.projectionTargetId)
      && (scope.targetKind === undefined || receipt.targetKind === scope.targetKind)
    )),
    recordOutputRoute: (route) => {
      outputRoutes.set(route.outputRouteId, route);
    },
    readOutputRoute: (outputRouteId, scope) => filterOneByScope(outputRoutes.get(outputRouteId) ?? null, scope),
    listOutputRoutes: (scope) => [...outputRoutes.values()].filter((route) => matchesScope(route, scope)),
    recordWritebackProposal: (proposal) => {
      writebackProposals.set(proposal.proposalId, proposal);
    },
    recordWritebackApprovalPolicy: (policy) => {
      writebackApprovalPolicies.set(policy.policyId, policy);
    },
    readWritebackApprovalPolicy: (policyId, scope) => filterOneByScope(writebackApprovalPolicies.get(policyId) ?? null, scope),
    recordWritebackValidation: (validation) => {
      writebackValidations.set(validation.validationId, validation);
    },
    readWritebackValidation: (validationId, scope) => {
      const validation = writebackValidations.get(validationId) ?? null;
      if (!validation) return null;
      const proposal = writebackProposals.get(validation.proposalId) ?? null;
      return proposal && matchesScope(proposal, scope) ? validation : null;
    },
    recordWritebackDispatch: (dispatch) => {
      const duplicate = [...writebackDispatches.values()].find((existing) => (
        existing.idempotencyKey === dispatch.idempotencyKey && existing.dispatchId !== dispatch.dispatchId
      ));
      if (duplicate) throw new Error(`Duplicate external writeback dispatch idempotency key ${dispatch.idempotencyKey}.`);
      writebackDispatches.set(dispatch.dispatchId, dispatch);
    },
    readWritebackDispatch: (dispatchId, scope) => {
      const dispatch = writebackDispatches.get(dispatchId) ?? null;
      if (!dispatch) return null;
      const proposal = writebackProposals.get(dispatch.proposalId) ?? null;
      return proposal && matchesScope(proposal, scope) ? dispatch : null;
    },
    recordWritebackReceipt: (receipt) => {
      if (receipt.externalAckId) {
        const duplicate = [...writebackReceipts.values()].find((existing) => (
          existing.externalAckId === receipt.externalAckId
        ));
        if (duplicate) throw new Error(`Duplicate external writeback ACK ${receipt.externalAckId}.`);
      }
      writebackReceipts.set(receipt.receiptId, receipt);
    },
    deleteWritebackReceipts: (scope) => deleteMatching(writebackReceipts, (receipt) => (
      matchesScope(receipt, scope)
      && (scope.proposalId === undefined || receipt.proposalId === scope.proposalId)
      && (scope.receiptId === undefined || receipt.receiptId === scope.receiptId)
      && (scope.dispatchId === undefined || receipt.dispatchId === scope.dispatchId)
    )),
    recordWritebackCompensation: (compensation) => {
      writebackCompensations.set(compensation.compensationId, compensation);
    },
    listWritebackProposals: (scope) => [...writebackProposals.values()].filter((proposal) => matchesScope(proposal, scope)),
    listWritebackReceipts: (scope) => [...writebackReceipts.values()].filter((receipt) => {
      const proposal = writebackProposals.get(receipt.proposalId);
      return proposal ? matchesScope(proposal, scope) : false;
    }),
    recordPortalAppArtifact: (artifact) => {
      appArtifacts.set(artifact.artifactId, artifact);
    },
    readPortalAppArtifact: (artifactId) => appArtifacts.get(artifactId) ?? null,
    listPortalAppArtifacts: (scope) => [...appArtifacts.values()].filter((artifact) => matchesScope(artifact, scope)),
    recordPortalMemberAccessJob: (job) => {
      memberAccessJobs.set(job.accessJobId, job);
    },
    listPortalMemberAccessJobs: (scope) => [...memberAccessJobs.values()].filter((job) => matchesScope(job, scope)),
    recordPortalMemberSetupSession: (session) => {
      setupSessions.set(session.setupSessionId, session);
    },
    listPortalMemberSetupSessions: (scope) => [...setupSessions.values()].filter((session) => matchesScope(session, scope)),
    recordPortalMemberIntakeRequest: (request) => {
      intakeRequests.set(request.intakeRequestId, request);
    },
    claimPortalMemberIntakeRequest: (intakeRequestId, activeSubmissionId) => {
      const request = intakeRequests.get(intakeRequestId);
      if (!request || request.status !== "open") return null;
      const claimed = { ...request, activeSubmissionId, status: "submitting" as const };
      intakeRequests.set(intakeRequestId, claimed);
      return claimed;
    },
    listPortalMemberIntakeRequests: (scope) => [...intakeRequests.values()].filter((request) => matchesScope(request, scope)),
    recordPortalMemberIntakeSubmission: (submission) => {
      intakeSubmissions.set(submission.intakeSubmissionId, submission);
    },
    listPortalMemberIntakeSubmissions: (scope) => [...intakeSubmissions.values()].filter((submission) => matchesScope(submission, scope)),
    recordSharedWidgetSyncJob: (job) => {
      sharedWidgetSyncJobs.set(job.syncJobId, job);
    },
    listSharedWidgetSyncJobs: (scope) => [...sharedWidgetSyncJobs.values()].filter((job) => matchesScope(job, scope)),
  };
}

function deleteMatching<T>(items: Map<string, T>, predicate: (value: T) => boolean) {
  let count = 0;
  for (const [key, value] of items.entries()) {
    if (!predicate(value)) continue;
    items.delete(key);
    count += 1;
  }
  return count;
}

function matchesScope(
  value: {
    tenantId: string;
    portalId?: string | null;
    dataPlaneId?: string | null;
    runtimeScopeId?: string | null;
    releaseId?: string | null;
  },
  scope: Scope,
) {
  return value.tenantId === scope.tenantId
    && matchesOptionalPortalScopeValue(value.portalId, scope.portalId)
    && matchesOptionalScopeValue(value.dataPlaneId ?? null, scope.dataPlaneId)
    && matchesOptionalScopeValue(value.runtimeScopeId ?? null, scope.runtimeScopeId)
    && (!scope.releaseId || !("releaseId" in value) || value.releaseId === scope.releaseId);
}

function matchesOptionalPortalScopeValue(value: string | null | undefined, scopeValue: string | null) {
  return value === undefined || value === scopeValue;
}

function matchesOptionalScopeValue(value: string | null, scopeValue: string | null | undefined) {
  return scopeValue === undefined || value === scopeValue;
}

function filterOneByScope<T extends {
  tenantId: string;
  portalId?: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  releaseId?: string | null;
}>(
  value: T | null,
  scope?: Scope | null,
) {
  if (!value) return null;
  if (!scope) return value;
  return matchesScope(value, scope) ? value : null;
}
