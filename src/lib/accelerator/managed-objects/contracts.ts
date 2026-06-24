import type { AcceleratorOutputTargetKind } from "@/lib/accelerator/output-plane";

export const ACCELERATOR_MANAGED_OBJECT_ARCHETYPE_SCHEMA = "accelerator.managed_object_archetype";
export const ACCELERATOR_MANAGED_OBJECT_ARCHETYPE_VERSION = 1;

export type ManagedObjectState =
  | "created"
  | "intake_partial"
  | "intake_complete"
  | "ready_for_enrichment"
  | "enrichment_running"
  | "awaiting_review"
  | "ready_to_emit"
  | "portal_live"
  | "active_cycle"
  | "stale_or_revision_requested"
  | "archived";

export type ManagedObjectFieldValue = string | number | boolean | readonly unknown[] | Record<string, unknown> | null | undefined;
export type ManagedObjectFieldBag = Record<string, ManagedObjectFieldValue>;

export type ManagedObjectFieldDefinition = {
  field: string;
  label: string;
  category: "identity" | "venture" | "needs" | "evidence" | "quality" | "runtime" | "virtual";
  valueKind: "string" | "number" | "boolean" | "string_array" | "record" | "ref" | "ref_array" | "unknown";
  requiredForStates: readonly ManagedObjectState[];
  sourcePolicy: "questionnaire" | "external_source" | "operator" | "derived" | "runtime";
  virtual?: boolean;
};

export type ManagedObjectStateRequiredAnyOf = {
  requirementId: string;
  fields: readonly string[];
};

export type ManagedObjectStateDefinition = {
  state: ManagedObjectState;
  meaning: string;
  requiredFields: readonly string[];
  requiredAnyOf?: readonly ManagedObjectStateRequiredAnyOf[];
  allowedActions: readonly string[];
  emittedProjections: readonly string[];
  timeoutPolicy?: string | null;
  policyGates: readonly string[];
};

export type ManagedObjectQuestionnaireFieldBinding = {
  questionnaireFieldId: string;
  objectField: string;
  requiredForStates: readonly ManagedObjectState[];
  answerValueKind?: ManagedObjectFieldDefinition["valueKind"];
};

export type ManagedObjectQuestionnaireIntakeBinding = {
  questionnaireId: string;
  sourceMappingId: string;
  createsObjectWhenNoBindingExists: boolean;
  fieldBindings: readonly ManagedObjectQuestionnaireFieldBinding[];
};

export type ManagedObjectPrimitiveBinding = {
  primitiveId: string;
  action: string;
  allowedStates: readonly ManagedObjectState[];
  requiredPolicyGates: readonly string[];
};

export type ManagedObjectProjectionBinding = {
  projectionId: string;
  targetKind: AcceleratorOutputTargetKind | "deliverable" | "operator_console" | "tenant_operations" | "mcp_resource";
  emittedByStates: readonly ManagedObjectState[];
  requiresReview: boolean;
};

export type ManagedObjectReviewPolicy = {
  policyId: string;
  operatorReviewRequiredForStates: readonly ManagedObjectState[];
  operatorReviewRequiredForActions: readonly string[];
};

export type ManagedObjectArchetype = {
  schema: typeof ACCELERATOR_MANAGED_OBJECT_ARCHETYPE_SCHEMA;
  version: typeof ACCELERATOR_MANAGED_OBJECT_ARCHETYPE_VERSION;
  archetypeId: string;
  objectClass: string;
  displayName: string;
  lifecycle: readonly ManagedObjectStateDefinition[];
  fields: readonly ManagedObjectFieldDefinition[];
  questionnaireIntake: readonly ManagedObjectQuestionnaireIntakeBinding[];
  primitives: readonly ManagedObjectPrimitiveBinding[];
  projections: readonly ManagedObjectProjectionBinding[];
  reviewPolicy: ManagedObjectReviewPolicy;
};

export type ManagedObjectStateEvaluation = {
  archetypeId: string;
  state: ManagedObjectState;
  missingRequiredFields: readonly string[];
  missingAnyOfRequirements: readonly ManagedObjectStateRequiredAnyOf[];
  missingFieldsByNextState: Readonly<Record<string, readonly string[]>>;
  allowedActions: readonly string[];
  emittedProjections: readonly string[];
  policyGates: readonly string[];
  readyForCurrentState: boolean;
};

export type ManagedObjectActionDecision = {
  archetypeId: string;
  action: string;
  state: ManagedObjectState;
  allowed: boolean;
  reason:
    | null
    | "unknown_state"
    | "action_not_declared_for_state"
    | "state_missing_requirements"
    | "primitive_policy_gate_missing";
  missingRequiredFields: readonly string[];
  missingAnyOfRequirements: readonly ManagedObjectStateRequiredAnyOf[];
  policyGates: readonly string[];
  primitiveBinding: ManagedObjectPrimitiveBinding | null;
  reviewRequired: boolean;
};

export type ManagedObjectQuestionnairePatchResult = {
  archetypeId: string;
  questionnaireId: string;
  sourceMappingId: string;
  createsObjectWhenNoBindingExists: boolean;
  patch: Record<string, unknown>;
  mappedQuestionnaireFieldIds: readonly string[];
  sourceRef: string | null;
};
