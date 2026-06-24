import { z } from "zod";

const NullableString = z.string().min(1).nullable().optional();
const MetadataSchema = z.record(z.string(), z.unknown());
const PlatformScopeSchema = z.object({
  tenantId: z.string().min(1),
  portalId: NullableString,
  releaseId: NullableString,
});
const ManagedObjectScopeSchema = PlatformScopeSchema.extend({
  managedObjectId: z.string().min(1),
});
const EvidenceRefSchema = z.object({
  refKind: z.string().min(1),
  refId: z.string().min(1),
  hash: NullableString,
});
const FieldAuthorityRuleInputSchema = z.object({
  fieldPath: z.string().min(1),
  authority: z.enum(["external_system", "coarray_derived_cache", "operator_review"]),
  writebackAllowed: z.boolean(),
});
const AutomationActionSchema = z.object({
  actionType: z.string().min(1),
  primitiveId: NullableString,
  connectorId: NullableString,
  payload: MetadataSchema.default({}),
});

export const AcceleratorPlatformOperationPrimitiveSchemas = {
  "accelerator.questionnaire.dispatch.profile_refresh.input": ManagedObjectScopeSchema.extend({
    questionnaireId: z.string().min(1),
    recipient: z.string().min(1),
    requestedBy: z.string().min(1),
    policyGates: z.array(z.string()).default([]),
  }),
  "accelerator.questionnaire.dispatch.profile_refresh.output": PlatformScopeSchema.extend({
    requestId: z.string().min(1),
    dispatchId: z.string().min(1),
    status: z.enum(["queued", "sent"]),
    queuedAt: z.string().min(1),
  }),
  "accelerator.questionnaire.dispatch.stale_refresh.input": ManagedObjectScopeSchema.extend({
    questionnaireId: z.string().min(1),
    recipient: z.string().min(1),
    staleReason: z.string().min(1),
    requestedBy: z.string().min(1),
    policyGates: z.array(z.string()).default([]),
  }),
  "accelerator.questionnaire.dispatch.stale_refresh.output": PlatformScopeSchema.extend({
    requestId: z.string().min(1),
    dispatchId: z.string().min(1),
    status: z.enum(["queued", "sent"]),
    queuedAt: z.string().min(1),
  }),
  "accelerator.tool.output.attach.input": ManagedObjectScopeSchema.extend({
    primitiveRunId: z.string().min(1),
    outputReceiptId: NullableString,
    reviewReason: z.string().min(1),
    policyGates: z.array(z.string()).default([]),
  }),
  "accelerator.tool.output.attach.output": PlatformScopeSchema.extend({
    reviewItemId: z.string().min(1),
    objectEventId: z.string().min(1),
    status: z.literal("attached_for_review"),
    attachedAt: z.string().min(1),
  }),
  "accelerator.external.bind_object.input": PlatformScopeSchema.extend({
    dataPlaneId: z.string().min(1),
    runtimeScopeId: z.string().min(1),
    sourceEventId: z.string().min(1),
    objectId: z.string().min(1),
    objectClass: z.string().min(1),
    externalSystemId: z.string().min(1),
    externalObjectId: z.string().min(1),
    authorityRuleSetId: z.string().min(1),
  }),
  "accelerator.external.bind_object.output": PlatformScopeSchema.extend({
    bindingId: z.string().min(1),
    payloadRefId: NullableString,
    status: z.literal("bound"),
    boundAt: z.string().min(1),
  }),
  "accelerator.external.define_field_authority.input": PlatformScopeSchema.extend({
    dataPlaneId: z.string().min(1),
    runtimeScopeId: z.string().min(1),
    externalSystemId: z.string().min(1),
    objectClass: z.string().min(1),
    rules: z.array(FieldAuthorityRuleInputSchema).min(1),
  }),
  "accelerator.external.define_field_authority.output": PlatformScopeSchema.extend({
    ruleSetId: z.string().min(1),
    ruleIds: z.array(z.string().min(1)).min(1),
    definedAt: z.string().min(1),
  }),
  "accelerator.external.detect_conflict.input": PlatformScopeSchema.extend({
    objectId: z.string().min(1),
    sourceEventId: z.string().min(1),
    candidatePatch: MetadataSchema,
    ruleSetId: z.string().min(1),
  }),
  "accelerator.external.detect_conflict.output": PlatformScopeSchema.extend({
    conflictId: NullableString,
    status: z.enum(["no_conflict", "review_required", "conflict_detected"]),
    conflictingFields: z.array(z.string()),
  }),
  "accelerator.external.resolve_conflict.input": PlatformScopeSchema.extend({
    conflictId: z.string().min(1),
    resolution: z.enum(["external_wins", "coarray_wins", "manual_patch", "quarantine"]),
    reviewerId: z.string().min(1),
    approvedPatch: MetadataSchema.default({}),
  }),
  "accelerator.external.resolve_conflict.output": PlatformScopeSchema.extend({
    receiptId: z.string().min(1),
    objectEventId: NullableString,
    reviewItemId: NullableString,
    resolvedAt: z.string().min(1),
  }),
  "accelerator.review.open.input": ManagedObjectScopeSchema.extend({
    evidenceRefs: z.array(EvidenceRefSchema).min(1),
    reason: z.string().min(1),
    requestedBy: z.string().min(1),
  }),
  "accelerator.review.open.output": PlatformScopeSchema.extend({
    reviewItemId: z.string().min(1),
    status: z.literal("open"),
    openedAt: z.string().min(1),
  }),
  "accelerator.review.decide.input": PlatformScopeSchema.extend({
    reviewItemId: z.string().min(1),
    decision: z.enum(["approve", "reject", "request_changes"]),
    reviewerId: z.string().min(1),
    notes: NullableString,
    approvedOutputRef: NullableString,
  }),
  "accelerator.review.decide.output": PlatformScopeSchema.extend({
    decisionId: z.string().min(1),
    status: z.enum(["approved", "rejected", "changes_requested"]),
    decidedAt: z.string().min(1),
  }),
  "accelerator.truth.promote.input": ManagedObjectScopeSchema.extend({
    reviewDecisionId: z.string().min(1),
    promotedFields: MetadataSchema,
    sourceRefs: z.array(EvidenceRefSchema).min(1),
  }),
  "accelerator.truth.promote.output": PlatformScopeSchema.extend({
    promotionReceiptId: z.string().min(1),
    objectEventId: z.string().min(1),
    promotedAt: z.string().min(1),
  }),
  "accelerator.output.supersede.input": PlatformScopeSchema.extend({
    outputReceiptId: z.string().min(1),
    replacementOutputReceiptId: z.string().min(1),
    reason: z.string().min(1),
    supersededBy: z.string().min(1),
  }),
  "accelerator.output.supersede.output": PlatformScopeSchema.extend({
    supersessionReceiptId: z.string().min(1),
    status: z.literal("superseded"),
    supersededAt: z.string().min(1),
  }),
  "accelerator.automation.rule_bind.input": PlatformScopeSchema.extend({
    ruleId: NullableString,
    trigger: z.string().min(1),
    action: AutomationActionSchema,
    policyGates: z.array(z.string()).default([]),
  }),
  "accelerator.automation.rule_bind.output": PlatformScopeSchema.extend({
    ruleId: z.string().min(1),
    status: z.literal("bound"),
    boundAt: z.string().min(1),
  }),
  "accelerator.automation.evaluate_trigger.input": PlatformScopeSchema.extend({
    ruleId: z.string().min(1),
    eventId: z.string().min(1),
    eventPayload: MetadataSchema.default({}),
  }),
  "accelerator.automation.evaluate_trigger.output": PlatformScopeSchema.extend({
    evaluationId: z.string().min(1),
    matched: z.boolean(),
    reasons: z.array(z.string()),
  }),
  "accelerator.automation.dispatch_action.input": PlatformScopeSchema.extend({
    ruleId: z.string().min(1),
    evaluationId: z.string().min(1),
    action: AutomationActionSchema,
    idempotencyKey: z.string().min(1),
  }),
  "accelerator.automation.dispatch_action.output": PlatformScopeSchema.extend({
    dispatchId: z.string().min(1),
    status: z.enum(["queued", "dispatched"]),
    queuedAt: z.string().min(1),
  }),
  "accelerator.automation.record_execution.input": PlatformScopeSchema.extend({
    dispatchId: z.string().min(1),
    primitiveRunId: NullableString,
    status: z.enum(["succeeded", "failed", "skipped"]),
    error: NullableString,
  }),
  "accelerator.automation.record_execution.output": PlatformScopeSchema.extend({
    executionId: z.string().min(1),
    status: z.enum(["recorded", "failed"]),
    recordedAt: z.string().min(1),
  }),
} as const;
