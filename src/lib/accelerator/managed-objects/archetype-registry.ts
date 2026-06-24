import {
  ACCELERATOR_MANAGED_OBJECT_ARCHETYPE_SCHEMA,
  ACCELERATOR_MANAGED_OBJECT_ARCHETYPE_VERSION,
  type ManagedObjectArchetype,
  type ManagedObjectFieldDefinition,
  type ManagedObjectProjectionBinding,
  type ManagedObjectStateDefinition,
} from "./contracts";

const BFN_STATES = [{
  state: "created",
  meaning: "An intake, import, or operator action created a candidate founder/member object.",
  requiredFields: ["tenant_id", "source_ref", "created_at"],
  requiredAnyOf: [{ requirementId: "candidate_identity", fields: ["founder_name", "email", "external_member_id"] }],
  allowedActions: ["attach_questionnaire_response", "attach_airtable_row", "classify_member", "open_operator_review"],
  emittedProjections: ["superadmin_queue_item"],
  policyGates: ["operator_visibility", "operator_review_or_source_signature"],
}, {
  state: "intake_partial",
  meaning: "The object has enough identity to exist, but required BFN profile fields are missing.",
  requiredFields: ["founder_name", "email", "questionnaire_refs", "missing_fields"],
  allowedActions: ["attach_questionnaire_response", "send_profile_refresh_questionnaire", "launch_member_portal", "attach_document_request", "extract_from_existing_deck", "attach_operator_note"],
  emittedProjections: ["operator_blocked_item", "member_questionnaire_portal", "missing_context_request"],
  policyGates: ["missing_context_allowed", "questionnaire_contract_required"],
}, {
  state: "intake_complete",
  meaning: "Required identity, venture, and member-need fields are present.",
  requiredFields: ["founder_name", "email", "company_name", "sector", "stage", "one_line_description", "current_goals", "open_to", "consent_status"],
  allowedActions: ["run_profile_enrichment", "compute_profile_completeness", "prepare_member_summary", "prepare_matching_context"],
  emittedProjections: ["operator_ready_item", "profile_completeness_summary"],
  policyGates: ["consent_verified"],
}, {
  state: "ready_for_enrichment",
  meaning: "The object can call AI/tool primitives safely.",
  requiredFields: ["source_refs", "questionnaire_response_refs", "visibility_policy"],
  allowedActions: ["run_ai_profile_summary", "run_sector_classification", "run_intro_recommendation", "run_investor_readiness_summary"],
  emittedProjections: ["primitive_run_plan", "vector_context"],
  policyGates: ["ai_redaction_policy", "citation_required"],
}, {
  state: "enrichment_running",
  meaning: "Temporal is running AI/tool primitives and collecting outputs.",
  requiredFields: ["active_temporal_workflow_id", "primitive_runs"],
  allowedActions: ["monitor_run", "retry_failed_primitive", "cancel_run", "attach_tool_output_for_review"],
  emittedProjections: ["run_status"],
  timeoutPolicy: "operator_attention_after_30_minutes",
  policyGates: ["temporal_run_claimed"],
}, {
  state: "awaiting_review",
  meaning: "AI/tool outputs exist, but a CoArray operator must approve before BFN-facing or member-facing emission.",
  requiredFields: ["ai_summary_draft", "match_candidates", "claim_confidence", "source_refs"],
  allowedActions: ["approve_profile_projection", "edit_summary", "reject_claim", "request_more_context", "defer"],
  emittedProjections: ["superadmin_review_panel"],
  policyGates: ["operator_review_required"],
}, {
  state: "ready_to_emit",
  meaning: "Operator-approved outputs are ready for portal, deliverable, or writeback emission.",
  requiredFields: ["approved_summary", "approved_visibility_policy", "delivery_targets"],
  allowedActions: ["publish_member_portal", "emit_sponsor_profile", "emit_intro_packet", "writeback_to_airtable_or_crm", "notify_operator"],
  emittedProjections: ["member_portal_projection", "sponsor_profile_deliverable", "intro_packet", "writeback_proposal"],
  policyGates: ["operator_approved_output", "writeback_policy"],
}, {
  state: "portal_live",
  meaning: "The member-facing or BFN-facing portal is live and can collect updates.",
  requiredFields: ["portal_id", "portal_release_id", "portal_visibility_policy"],
  allowedActions: ["send_profile_refresh_questionnaire", "collect_document_upload", "record_portal_activity", "mark_profile_stale"],
  emittedProjections: ["live_member_portal", "questionnaire_tasks", "freshness_warning", "mcp_resource"],
  policyGates: ["portal_release_published", "questionnaire_contract_required"],
}, {
  state: "active_cycle",
  meaning: "The object is live and periodically refreshed through questionnaires, portal updates, operator notes, and external source changes.",
  requiredFields: [],
  allowedActions: ["run_quarterly_pulse", "refresh_recommendations", "update_open_to_signals", "emit_updated_profile"],
  emittedProjections: ["freshness_queue", "updated_member_profile", "operator_attention_item", "community_snapshot", "mcp_resource", "vector_context"],
  policyGates: ["freshness_policy_active"],
}, {
  state: "stale_or_revision_requested",
  meaning: "Profile data, member goals, or emitted deliverables are stale or disputed.",
  requiredFields: [],
  allowedActions: ["send_refresh_questionnaire", "request_operator_review", "recompute_outputs", "supersede_deliverable"],
  emittedProjections: ["stale_profile_notice", "operator_rework_item"],
  policyGates: ["revision_reason_recorded", "questionnaire_contract_required"],
}, {
  state: "archived",
  meaning: "The member is no longer active or the object is intentionally retired.",
  requiredFields: [],
  allowedActions: ["restore", "export_audit"],
  emittedProjections: ["archive_receipt"],
  policyGates: ["archive_receipt_required"],
}] as const satisfies readonly ManagedObjectStateDefinition[];

const BFN_FIELDS = [
  field("tenant_id", "Tenant id", "runtime", "string", [], "runtime"),
  field("source_ref", "Source ref", "evidence", "ref", ["created"], "external_source"),
  field("source_refs", "Source refs", "evidence", "ref_array", ["ready_for_enrichment", "awaiting_review"], "external_source"),
  field("created_at", "Created at", "runtime", "string", ["created"], "runtime"),
  field("external_member_id", "External member id", "identity", "string", [], "external_source"),
  field("founder_name", "Founder name", "identity", "string", ["intake_partial", "intake_complete"], "questionnaire"),
  field("email", "Email", "identity", "string", ["intake_partial", "intake_complete"], "questionnaire"),
  field("company_name", "Company name", "identity", "string", ["intake_complete"], "questionnaire"),
  field("company_url", "Company URL", "identity", "string", [], "questionnaire"),
  field("linkedin_url", "LinkedIn URL", "identity", "string", [], "questionnaire"),
  field("cohort_id", "Cohort id", "identity", "string", [], "questionnaire"),
  field("program_status", "Program status", "identity", "string", [], "operator"),
  field("location", "Location", "identity", "string", [], "questionnaire"),
  field("sector", "Sector", "venture", "string", ["intake_complete"], "questionnaire"),
  field("stage", "Stage", "venture", "string", ["intake_complete"], "questionnaire"),
  field("one_line_description", "One-line description", "venture", "string", ["intake_complete"], "questionnaire"),
  field("customer_segment", "Customer segment", "venture", "string", [], "questionnaire"),
  field("problem_statement", "Problem statement", "venture", "string", [], "questionnaire"),
  field("solution_summary", "Solution summary", "venture", "string", [], "questionnaire"),
  field("traction_summary", "Traction summary", "venture", "string", [], "questionnaire"),
  field("revenue_status", "Revenue status", "venture", "string", [], "questionnaire"),
  field("fundraising_status", "Fundraising status", "venture", "string", [], "questionnaire"),
  field("team_summary", "Team summary", "venture", "string", [], "questionnaire"),
  field("current_goals", "Current goals", "needs", "string_array", ["intake_complete"], "questionnaire"),
  field("open_to", "Open to", "needs", "string_array", ["intake_complete"], "questionnaire"),
  field("asks", "Asks", "needs", "string_array", [], "questionnaire"),
  field("offers", "Offers", "needs", "string_array", [], "questionnaire"),
  field("mentor_needs", "Mentor needs", "needs", "string", [], "questionnaire"),
  field("investor_needs", "Investor needs", "needs", "string", [], "questionnaire"),
  field("partner_needs", "Partner needs", "needs", "string", [], "questionnaire"),
  field("intro_preferences", "Intro preferences", "needs", "string", [], "questionnaire"),
  field("availability_status", "Availability status", "needs", "string", [], "questionnaire"),
  field("pitch_deck_ref", "Pitch deck ref", "evidence", "ref", [], "external_source"),
  field("logo_ref", "Logo ref", "evidence", "ref", [], "external_source"),
  field("headshot_ref", "Headshot ref", "evidence", "ref", [], "external_source"),
  field("product_screenshots_ref", "Product screenshots ref", "evidence", "ref", [], "external_source"),
  field("website_evidence_ref", "Website evidence ref", "evidence", "ref", [], "external_source"),
  field("traction_evidence_refs", "Traction evidence refs", "evidence", "ref_array", [], "external_source"),
  field("questionnaire_refs", "Questionnaire refs", "evidence", "ref_array", ["intake_partial"], "questionnaire"),
  field("questionnaire_response_refs", "Questionnaire response refs", "evidence", "ref_array", ["ready_for_enrichment"], "questionnaire"),
  field("operator_notes", "Operator notes", "evidence", "string_array", [], "operator"),
  field("profile_completeness", "Profile completeness", "quality", "number", [], "derived"),
  field("claim_confidence", "Claim confidence", "quality", "number", ["awaiting_review"], "derived"),
  field("missing_context_summary", "Missing context summary", "quality", "string", [], "derived"),
  field("visibility_policy", "Visibility policy", "quality", "record", ["ready_for_enrichment"], "operator"),
  field("consent_status", "Consent status", "quality", "string", ["intake_complete"], "questionnaire"),
  field("review_status", "Review status", "quality", "string", [], "operator"),
  field("freshness_state", "Freshness state", "quality", "string", [], "derived"),
  field("last_verified_at", "Last verified at", "quality", "string", [], "operator"),
  field("active_temporal_workflow_id", "Active Temporal workflow id", "runtime", "string", ["enrichment_running"], "runtime"),
  field("primitive_runs", "Primitive runs", "runtime", "ref_array", ["enrichment_running"], "runtime"),
  field("ai_summary_draft", "AI summary draft", "runtime", "record", ["awaiting_review"], "derived"),
  field("match_candidates", "Match candidates", "runtime", "ref_array", ["awaiting_review"], "derived"),
  field("approved_summary", "Approved summary", "runtime", "record", ["ready_to_emit"], "operator"),
  field("approved_visibility_policy", "Approved visibility policy", "quality", "record", ["ready_to_emit"], "operator"),
  field("delivery_targets", "Delivery targets", "runtime", "ref_array", ["ready_to_emit"], "operator"),
  field("portal_id", "Portal id", "runtime", "string", ["portal_live"], "runtime"),
  field("portal_release_id", "Portal release id", "runtime", "string", ["portal_live"], "runtime"),
  field("portal_visibility_policy", "Portal visibility policy", "quality", "record", ["portal_live"], "operator"),
  field("missing_fields", "Missing fields", "virtual", "string_array", ["intake_partial"], "derived", true),
] as const satisfies readonly ManagedObjectFieldDefinition[];

const BFN_QUESTIONNAIRE_INTAKE = [{
  questionnaireId: "bfn_cohort_intake_questionnaire",
  sourceMappingId: "bfn_cohort_intake_to_founder_member.v1",
  createsObjectWhenNoBindingExists: true,
  fieldBindings: [
    bind("founder_name", "founder_name", ["created", "intake_partial", "intake_complete"], "string"),
    bind("founder_email", "email", ["created", "intake_partial", "intake_complete"], "string"),
    bind("venture_name", "company_name", ["intake_complete"], "string"),
    bind("venture_stage", "stage", ["intake_complete"], "string"),
    bind("venture_summary", "one_line_description", ["intake_complete"], "string"),
    bind("cohort_goals", "current_goals", ["intake_complete"], "string_array"),
    bind("support_areas", "asks", [], "string_array"),
    bind("current_hurdle", "missing_context_summary", [], "string"),
    bind("mentor_expertise", "mentor_needs", [], "string"),
    bind("open_to", "open_to", ["intake_complete"], "string_array"),
    bind("qualities_sought", "intro_preferences", [], "string"),
    bind("hours_per_week", "availability_status", [], "string"),
    bind("program_expectations", "offers", [], "string_array"),
    bind("program_expectations_detail", "operator_notes", [], "string_array"),
    bind("consent_status", "consent_status", ["intake_complete"], "string"),
    bind("sector", "sector", ["intake_complete"], "string"),
  ],
}] as const satisfies ManagedObjectArchetype["questionnaireIntake"];

const BFN_PRIMITIVES = [
  primitive("accelerator.source.capture", "attach_questionnaire_response", ["created", "intake_partial"], []),
  primitive("accelerator.object.apply_patch", "attach_airtable_row", ["created"], ["operator_review_or_source_signature"]),
  primitive("accelerator.questionnaire.dispatch.profile_refresh", "send_profile_refresh_questionnaire", ["intake_partial", "portal_live"], ["questionnaire_contract_required"]),
  primitive("accelerator.questionnaire.dispatch.stale_refresh", "send_refresh_questionnaire", ["stale_or_revision_requested"], ["questionnaire_contract_required"]),
  primitive("accelerator.function.execute", "run_ai_profile_summary", ["ready_for_enrichment"], ["ai_redaction_policy", "citation_required"]),
  primitive("accelerator.tool.output.attach", "attach_tool_output_for_review", ["enrichment_running"], ["temporal_run_claimed"]),
  primitive("function.bfn.compute_profile_completeness", "compute_profile_completeness", ["intake_complete"], ["consent_verified"]),
  primitive("function.bfn.summarize_founder_profile", "prepare_member_summary", ["intake_complete"], ["consent_verified"]),
  primitive("function.bfn.prepare_sponsor_profile", "emit_sponsor_profile", ["ready_to_emit"], ["operator_approved_output"]),
  primitive("accelerator.writeback.propose", "writeback_to_airtable_or_crm", ["ready_to_emit"], ["operator_approved_output", "writeback_policy"]),
] as const satisfies ManagedObjectArchetype["primitives"];

const BFN_PROJECTIONS = [
  projection("superadmin_queue_item", "operator_console", ["created"], false),
  projection("operator_blocked_item", "operator_console", ["intake_partial"], false),
  projection("member_questionnaire_portal", "portal_projection", ["intake_partial"], false),
  projection("missing_context_request", "notification", ["intake_partial"], false),
  projection("profile_completeness_summary", "report_artifact", ["intake_complete"], false),
  projection("primitive_run_plan", "workflow_task", ["ready_for_enrichment"], true),
  projection("superadmin_review_panel", "operator_console", ["awaiting_review"], true),
  projection("member_portal_projection", "portal_projection", ["ready_to_emit"], true),
  projection("sponsor_profile_deliverable", "deliverable", ["ready_to_emit"], true),
  projection("intro_packet", "deliverable", ["ready_to_emit"], true),
  projection("writeback_proposal", "external_writeback", ["ready_to_emit"], true),
  projection("live_member_portal", "app_runtime", ["portal_live"], true),
  projection("community_snapshot", "tenant_operations", ["active_cycle"], false),
  projection("mcp_resource", "mcp_resource", ["active_cycle", "portal_live"], false),
  projection("vector_context", "vector_index", ["ready_for_enrichment", "active_cycle"], false),
] as const satisfies readonly ManagedObjectProjectionBinding[];

export const BFN_FOUNDER_MEMBER_ARCHETYPE = {
  schema: ACCELERATOR_MANAGED_OBJECT_ARCHETYPE_SCHEMA,
  version: ACCELERATOR_MANAGED_OBJECT_ARCHETYPE_VERSION,
  archetypeId: "bfn_founder_member_object",
  objectClass: "member_profile",
  displayName: "BFN founder/member object",
  lifecycle: BFN_STATES,
  fields: BFN_FIELDS,
  questionnaireIntake: BFN_QUESTIONNAIRE_INTAKE,
  primitives: BFN_PRIMITIVES,
  projections: BFN_PROJECTIONS,
  reviewPolicy: {
    policyId: "bfn_founder_member_review_policy.v1",
    operatorReviewRequiredForStates: ["awaiting_review", "ready_to_emit"],
    operatorReviewRequiredForActions: ["approve_profile_projection", "emit_sponsor_profile", "emit_intro_packet", "writeback_to_airtable_or_crm"],
  },
} as const satisfies ManagedObjectArchetype;

const ARCHETYPES = [BFN_FOUNDER_MEMBER_ARCHETYPE] as const satisfies readonly ManagedObjectArchetype[];

export function listManagedObjectArchetypes() {
  return ARCHETYPES;
}

export function getManagedObjectArchetype(archetypeId: string) {
  return ARCHETYPES.find((archetype) => archetype.archetypeId === archetypeId) ?? null;
}

export function requireManagedObjectArchetype(archetypeId: string) {
  const archetype = getManagedObjectArchetype(archetypeId);
  if (!archetype) throw new Error(`Unknown managed object archetype ${archetypeId}.`);
  return archetype;
}

export function validateManagedObjectArchetype(archetype: ManagedObjectArchetype) {
  if (archetype.schema !== ACCELERATOR_MANAGED_OBJECT_ARCHETYPE_SCHEMA) {
    throw new Error(`Managed object archetype ${archetype.archetypeId} has unsupported schema ${archetype.schema}.`);
  }
  if (archetype.version !== ACCELERATOR_MANAGED_OBJECT_ARCHETYPE_VERSION) {
    throw new Error(`Managed object archetype ${archetype.archetypeId} has unsupported version ${archetype.version}.`);
  }
  assertUnique(archetype.lifecycle.map((state) => state.state), "lifecycle state");
  assertUnique(archetype.fields.map((fieldDef) => fieldDef.field), "object field");
  assertUnique(archetype.projections.map((projectionDef) => projectionDef.projectionId), "projection");
  if (archetype.lifecycle.length === 0) throw new Error(`Managed object archetype ${archetype.archetypeId} has no lifecycle.`);
  if (archetype.fields.length === 0) throw new Error(`Managed object archetype ${archetype.archetypeId} has no fields.`);

  const lifecycleStates = new Set(archetype.lifecycle.map((state) => state.state));
  const fieldNames = new Set(archetype.fields.map((fieldDef) => fieldDef.field));
  const declaredActions = new Set(archetype.lifecycle.flatMap((state) => state.allowedActions));
  const declaredPolicyGates = new Set(archetype.lifecycle.flatMap((state) => state.policyGates));

  for (const fieldDef of archetype.fields) {
    for (const state of fieldDef.requiredForStates) {
      if (!lifecycleStates.has(state)) {
        throw new Error(`Field ${fieldDef.field} is required for unknown state ${state}.`);
      }
    }
  }

  for (const state of archetype.lifecycle) {
    assertUnique(state.allowedActions, `${state.state} allowed action`);
    assertUnique(state.emittedProjections, `${state.state} emitted projection`);
    assertUnique(state.policyGates, `${state.state} policy gate`);
    for (const fieldName of state.requiredFields) {
      if (!fieldNames.has(fieldName)) throw new Error(`State ${state.state} requires unknown field ${fieldName}.`);
    }
    for (const requirement of state.requiredAnyOf ?? []) {
      for (const fieldName of requirement.fields) {
        if (!fieldNames.has(fieldName)) throw new Error(`State ${state.state} has unknown any-of field ${fieldName}.`);
      }
    }
  }

  for (const intake of archetype.questionnaireIntake) {
    assertUnique(intake.fieldBindings.map((binding) => binding.questionnaireFieldId), `${intake.questionnaireId} questionnaire field`);
    for (const binding of intake.fieldBindings) {
      const fieldDefinition = archetype.fields.find((fieldDef) => fieldDef.field === binding.objectField);
      if (!fieldDefinition) {
        throw new Error(`Questionnaire field ${binding.questionnaireFieldId} maps to unknown object field ${binding.objectField}.`);
      }
      for (const state of binding.requiredForStates) {
        if (!lifecycleStates.has(state)) {
          throw new Error(`Questionnaire field ${binding.questionnaireFieldId} is required for unknown state ${state}.`);
        }
      }
      if (binding.answerValueKind && binding.answerValueKind !== fieldDefinition.valueKind) {
        throw new Error(`Questionnaire field ${binding.questionnaireFieldId} maps ${binding.answerValueKind} into ${fieldDefinition.valueKind} field ${binding.objectField}.`);
      }
    }
  }

  for (const primitiveDef of archetype.primitives) {
    if (!declaredActions.has(primitiveDef.action)) {
      throw new Error(`Primitive ${primitiveDef.primitiveId} binds unknown action ${primitiveDef.action}.`);
    }
    for (const state of primitiveDef.allowedStates) {
      const stateDefinition = archetype.lifecycle.find((candidate) => candidate.state === state);
      if (!stateDefinition) throw new Error(`Primitive ${primitiveDef.primitiveId} is allowed in unknown state ${state}.`);
      if (!stateDefinition.allowedActions.includes(primitiveDef.action)) {
        throw new Error(`Primitive ${primitiveDef.primitiveId} action ${primitiveDef.action} is not declared for state ${state}.`);
      }
      const missingGates = primitiveDef.requiredPolicyGates.filter((gate) => !stateDefinition.policyGates.includes(gate));
      if (missingGates.length > 0) {
        throw new Error(`Primitive ${primitiveDef.primitiveId} requires policy gates not declared on state ${state}: ${missingGates.join(", ")}.`);
      }
    }
    for (const gate of primitiveDef.requiredPolicyGates) {
      if (!declaredPolicyGates.has(gate)) throw new Error(`Primitive ${primitiveDef.primitiveId} requires unknown policy gate ${gate}.`);
    }
  }

  for (const projectionDef of archetype.projections) {
    for (const state of projectionDef.emittedByStates) {
      const stateDefinition = archetype.lifecycle.find((candidate) => candidate.state === state);
      if (!stateDefinition) throw new Error(`Projection ${projectionDef.projectionId} is emitted by unknown state ${state}.`);
      if (!stateDefinition.emittedProjections.includes(projectionDef.projectionId)) {
        throw new Error(`Projection ${projectionDef.projectionId} is not declared in emittedProjections for state ${state}.`);
      }
    }
  }

  for (const state of archetype.reviewPolicy.operatorReviewRequiredForStates) {
    if (!lifecycleStates.has(state)) throw new Error(`Review policy requires unknown state ${state}.`);
  }
  for (const action of archetype.reviewPolicy.operatorReviewRequiredForActions) {
    if (!declaredActions.has(action)) throw new Error(`Review policy requires unknown action ${action}.`);
  }

  for (const action of declaredActions) {
    const primitiveOrReview = archetype.primitives.some((primitiveDef) => primitiveDef.action === action)
      || archetype.reviewPolicy.operatorReviewRequiredForActions.includes(action)
      || action.startsWith("open_operator_")
      || action.startsWith("attach_operator_")
      || action.startsWith("attach_document_")
      || action.startsWith("monitor_")
      || action.startsWith("retry_")
      || action.startsWith("cancel_")
      || action.startsWith("edit_")
      || action.startsWith("reject_")
      || action.startsWith("request_")
      || action.startsWith("defer")
      || action.startsWith("archive")
      || action.startsWith("restore")
      || action.startsWith("export_")
      || action.startsWith("notify_")
      || action.startsWith("record_")
      || action.startsWith("mark_")
      || action.startsWith("recompute_")
      || action.startsWith("refresh_")
      || action.startsWith("update_")
      || action.startsWith("supersede_")
      || action.startsWith("publish_")
      || action.startsWith("launch_")
      || action.startsWith("collect_")
      || action.startsWith("extract_")
      || action.startsWith("prepare_")
      || action.startsWith("classify_")
      || action.startsWith("approve_")
      || action.startsWith("run_")
      || action.startsWith("send_")
      || action.startsWith("emit_")
      || action.startsWith("compute_");
    if (!primitiveOrReview) {
      throw new Error(`Action ${action} has no primitive, review policy, or known operator/runtime prefix.`);
    }
  }
  return archetype;
}

function field(
  fieldName: string,
  label: string,
  category: ManagedObjectFieldDefinition["category"],
  valueKind: ManagedObjectFieldDefinition["valueKind"],
  requiredForStates: ManagedObjectFieldDefinition["requiredForStates"],
  sourcePolicy: ManagedObjectFieldDefinition["sourcePolicy"],
  virtual = false,
): ManagedObjectFieldDefinition {
  return { field: fieldName, label, category, valueKind, requiredForStates, sourcePolicy, virtual };
}

function bind(
  questionnaireFieldId: string,
  objectField: string,
  requiredForStates: ManagedObjectFieldDefinition["requiredForStates"],
  answerValueKind: ManagedObjectFieldDefinition["valueKind"],
) {
  return { questionnaireFieldId, objectField, requiredForStates, answerValueKind };
}

function primitive(
  primitiveId: string,
  action: string,
  allowedStates: ManagedObjectStateDefinition["allowedActions"] extends readonly string[] ? readonly ManagedObjectStateDefinition["state"][] : never,
  requiredPolicyGates: readonly string[],
) {
  return { primitiveId, action, allowedStates, requiredPolicyGates };
}

function projection(
  projectionId: string,
  targetKind: ManagedObjectProjectionBinding["targetKind"],
  emittedByStates: readonly ManagedObjectStateDefinition["state"][],
  requiresReview: boolean,
) {
  return { projectionId, targetKind, emittedByStates, requiresReview };
}

function assertUnique(values: readonly string[], label: string) {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) throw new Error(`Duplicate ${label} ${value}.`);
    seen.add(value);
  }
}
