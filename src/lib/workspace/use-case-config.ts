import {
  getWorkspaceWidgetPresetDefinition,
  type WorkspaceLifecycleStage,
  type WorkspaceSourceBinding,
  type WorkspaceWidgetFamily,
  type WorkspaceWidgetPreset,
  type WorkspaceWidgetSection,
} from "@/lib/workspace/widget-registry";

export type ConsultantUseCaseId =
  | "immigration_lawyer"
  | "family_estate_lawyer"
  | "fractional_cfo"
  | "management_consultant"
  | "operations_consultant"
  | "revenue_operations_consultant"
  | "marketing_consultant"
  | "hr_people_consultant"
  | "grant_proposal_consultant"
  | "executive_coach";

export type WorkspaceWidgetPlacementPriority = "core" | "supporting" | "optional";
export type WorkspaceStagePublishMode = "auto" | "reviewed" | "mixed";

export type WorkspaceWidgetPlacement = {
  preset: WorkspaceWidgetPreset;
  family: WorkspaceWidgetFamily;
  section: WorkspaceWidgetSection;
  priority: WorkspaceWidgetPlacementPriority;
  required: boolean;
  publishMode: WorkspaceStagePublishMode;
  notes?: string;
};

export type WorkspaceStageTemplateDefinition = {
  id: string;
  label: string;
  lifecycleStage: WorkspaceLifecycleStage;
  objective: string;
  publishMode: WorkspaceStagePublishMode;
  widgets: WorkspaceWidgetPlacement[];
};

export type WorkspaceLifecycleStageDefinition = {
  id: WorkspaceLifecycleStage;
  label: string;
  objective: string;
  widgets: WorkspaceWidgetPlacement[];
};

export type ConsultantUseCaseDefinition = {
  id: ConsultantUseCaseId;
  label: string;
  summary: string;
  sourceInputs: WorkspaceSourceBinding[];
  stageSequence: string[];
  stages: WorkspaceStageTemplateDefinition[];
  publishGuidance: {
    autoPublish: string[];
    reviewRequired: string[];
  };
};

function placeWidget(
  preset: WorkspaceWidgetPreset,
  options?: Partial<Omit<WorkspaceWidgetPlacement, "preset" | "family">>,
): WorkspaceWidgetPlacement {
  const definition = getWorkspaceWidgetPresetDefinition(preset);

  return {
    preset,
    family: definition.family,
    section: options?.section ?? definition.defaultSection,
    priority: options?.priority ?? "core",
    required: options?.required ?? true,
    publishMode: options?.publishMode ?? "mixed",
    notes: options?.notes,
  };
}

function cloneWidgets(widgets: WorkspaceWidgetPlacement[]) {
  return widgets.map((widget) => ({ ...widget }));
}

function defineStage(
  definition: WorkspaceLifecycleStageDefinition,
): WorkspaceLifecycleStageDefinition {
  return definition;
}

export const WORKSPACE_LIFECYCLE_STAGE_REGISTRY = {
  intake: defineStage({
    id: "intake",
    label: "Intake",
    objective: "Orient the client and explain the first requested inputs.",
    widgets: [
      placeWidget("consultation_summary", { publishMode: "reviewed" }),
      placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
      placeWidget("free_resource_shelf", { section: "assets", priority: "supporting", required: false, publishMode: "auto" }),
    ],
  }),
  consultation: defineStage({
    id: "consultation",
    label: "Consultation",
    objective: "Summarize the consultation and clarify what is needed next.",
    widgets: [
      placeWidget("consultation_summary", { publishMode: "reviewed" }),
      placeWidget("required_documents", { section: "mutual_action_plan", publishMode: "auto" }),
      placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
      placeWidget("free_resource_shelf", { section: "assets", priority: "supporting", required: false, publishMode: "auto" }),
    ],
  }),
  discovery: defineStage({
    id: "discovery",
    label: "Discovery",
    objective: "Frame the current situation and expose the most relevant resources and next steps.",
    widgets: [
      placeWidget("client_summary_header", { publishMode: "mixed" }),
      placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
      placeWidget("free_resource_shelf", { section: "assets", priority: "supporting", required: false, publishMode: "auto" }),
      placeWidget("stakeholder_map", { section: "stakeholders", priority: "optional", required: false, publishMode: "mixed" }),
    ],
  }),
  assessment: defineStage({
    id: "assessment",
    label: "Assessment",
    objective: "Explain what is being reviewed and keep the client aligned on inputs and current findings.",
    widgets: [
      placeWidget("client_summary_header", { publishMode: "mixed" }),
      placeWidget("priorities", { section: "assessment", publishMode: "reviewed" }),
      placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
      placeWidget("documents", { section: "assets", publishMode: "auto" }),
      placeWidget("proof_library", { section: "proof", priority: "supporting", required: false, publishMode: "mixed" }),
    ],
  }),
  recommendation: defineStage({
    id: "recommendation",
    label: "Recommendation",
    objective: "Present the recommended path clearly and support stakeholder review.",
    widgets: [
      placeWidget("recommendation_summary", { publishMode: "reviewed" }),
      placeWidget("priorities", { section: "assessment", publishMode: "reviewed" }),
      placeWidget("mutual_action_plan", { section: "mutual_action_plan", publishMode: "mixed" }),
      placeWidget("documents", { section: "assets", publishMode: "auto" }),
      placeWidget("proof_library", { section: "proof", priority: "supporting", required: false, publishMode: "mixed" }),
    ],
  }),
  proposal: defineStage({
    id: "proposal",
    label: "Proposal",
    objective: "Translate the recommendation into a proposal and commercial decision step.",
    widgets: [
      placeWidget("commercial_summary", { publishMode: "reviewed" }),
      placeWidget("proposal_summary", { section: "pricing", priority: "supporting", publishMode: "reviewed" }),
      placeWidget("documents", { section: "assets", publishMode: "auto" }),
      placeWidget("faq", { section: "proof", priority: "supporting", required: false, publishMode: "mixed" }),
      placeWidget("payment", { section: "pricing", publishMode: "mixed" }),
    ],
  }),
  decision: defineStage({
    id: "decision",
    label: "Decision",
    objective: "Make approval and start-readiness explicit.",
    widgets: [
      placeWidget("commercial_summary", { publishMode: "reviewed" }),
      placeWidget("approval_checklist", { section: "mutual_action_plan", priority: "supporting", publishMode: "auto" }),
      placeWidget("documents", { section: "assets", publishMode: "auto" }),
      placeWidget("faq", { section: "proof", priority: "supporting", required: false, publishMode: "mixed" }),
      placeWidget("payment", { section: "pricing", publishMode: "mixed" }),
    ],
  }),
  kickoff: defineStage({
    id: "kickoff",
    label: "Kickoff",
    objective: "Move from approval into active coordination and setup.",
    widgets: [
      placeWidget("delivery_summary", { publishMode: "mixed" }),
      placeWidget("onboarding_checklist", { section: "mutual_action_plan", publishMode: "auto" }),
      placeWidget("timeline", { section: "timeline", priority: "supporting", publishMode: "auto" }),
      placeWidget("documents", { section: "assets", publishMode: "auto" }),
    ],
  }),
  delivery: defineStage({
    id: "delivery",
    label: "Delivery",
    objective: "Keep progress, current actions, and active assets visible between touchpoints.",
    widgets: [
      placeWidget("delivery_summary", { publishMode: "mixed" }),
      placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
      placeWidget("deliverables", { section: "assets", publishMode: "auto" }),
      placeWidget("delivery_dashboard", { section: "timeline", priority: "supporting", publishMode: "auto" }),
      placeWidget("timeline", { section: "timeline", priority: "supporting", required: false, publishMode: "auto" }),
    ],
  }),
  review: defineStage({
    id: "review",
    label: "Review",
    objective: "Summarize recent movement and prepare the next review cycle.",
    widgets: [
      placeWidget("delivery_summary", { publishMode: "mixed" }),
      placeWidget("review_cycle", { section: "timeline", priority: "supporting", publishMode: "auto" }),
      placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
      placeWidget("documents", { section: "assets", publishMode: "auto" }),
      placeWidget("resource_library", { section: "assets", priority: "optional", required: false, publishMode: "auto" }),
    ],
  }),
  renewal: defineStage({
    id: "renewal",
    label: "Renewal",
    objective: "Reconnect outcomes, proof, and the next approval step for expansion or renewal.",
    widgets: [
      placeWidget("commercial_summary", { publishMode: "reviewed" }),
      placeWidget("proof_library", { section: "proof", priority: "supporting", publishMode: "mixed" }),
      placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
      placeWidget("timeline", { section: "timeline", priority: "supporting", publishMode: "auto" }),
      placeWidget("payment", { section: "pricing", publishMode: "mixed" }),
    ],
  }),
} satisfies Record<WorkspaceLifecycleStage, WorkspaceLifecycleStageDefinition>;

export function getWorkspaceLifecycleStageDefinition(stage: WorkspaceLifecycleStage) {
  return WORKSPACE_LIFECYCLE_STAGE_REGISTRY[stage];
}

export function getDefaultWidgetsForLifecycleStage(stage: WorkspaceLifecycleStage) {
  return cloneWidgets(WORKSPACE_LIFECYCLE_STAGE_REGISTRY[stage].widgets);
}

function stageTemplate(
  id: string,
  label: string,
  lifecycleStage: WorkspaceLifecycleStage,
  objective: string,
  publishMode: WorkspaceStagePublishMode,
  widgets: WorkspaceWidgetPlacement[],
): WorkspaceStageTemplateDefinition {
  return {
    id,
    label,
    lifecycleStage,
    objective,
    publishMode,
    widgets,
  };
}

export const CONSULTANT_USE_CASE_REGISTRY = {
  immigration_lawyer: {
    id: "immigration_lawyer",
    label: "Immigration Lawyer",
    summary: "Case-orientation workspace that explains the client's situation, what is under review, and what documents are needed.",
    sourceInputs: ["form_submission", "meeting_notes", "call_transcript", "email_thread", "file_upload", "billing", "contract"],
    stageSequence: ["consultation", "pathway_review", "engagement_decision", "matter_active"],
    stages: [
      stageTemplate(
        "consultation",
        "Consultation",
        "consultation",
        "Summarize the initial consultation and request the first records.",
        "reviewed",
        [
          ...getDefaultWidgetsForLifecycleStage("consultation"),
          placeWidget("faq", { section: "proof", priority: "optional", required: false, publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "pathway_review",
        "Pathway Review",
        "assessment",
        "Explain what pathway options are under review and what is still missing.",
        "reviewed",
        [
          placeWidget("consultation_summary", { section: "overview", publishMode: "reviewed" }),
          placeWidget("pathway_under_review", { section: "assessment", publishMode: "reviewed" }),
          placeWidget("required_documents", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("free_resource_shelf", { section: "assets", priority: "supporting", required: false, publishMode: "auto" }),
        ],
      ),
      stageTemplate(
        "engagement_decision",
        "Engagement Decision",
        "decision",
        "Move from pathway review into retainer, approval, and start-readiness.",
        "mixed",
        [
          placeWidget("commercial_summary", { section: "overview", publishMode: "reviewed" }),
          placeWidget("required_documents", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("matter_documents", { section: "assets", publishMode: "auto" }),
          placeWidget("faq", { section: "proof", priority: "supporting", required: false, publishMode: "mixed" }),
          placeWidget("retainer_start", { section: "pricing", publishMode: "reviewed" }),
        ],
      ),
      stageTemplate(
        "matter_active",
        "Matter Active",
        "delivery",
        "Keep the client informed on progress, milestones, and active matter materials.",
        "mixed",
        [
          placeWidget("delivery_summary", { section: "overview", publishMode: "mixed" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("matter_documents", { section: "assets", publishMode: "auto" }),
          placeWidget("timeline", { section: "timeline", priority: "supporting", publishMode: "auto" }),
          placeWidget("review_cycle", { section: "timeline", priority: "optional", required: false, publishMode: "auto" }),
        ],
      ),
    ],
    publishGuidance: {
      autoPublish: ["document status", "missing item counts", "next meeting date", "uploaded records"],
      reviewRequired: ["pathway analysis", "risk framing", "legal recommendations"],
    },
  },
  family_estate_lawyer: {
    id: "family_estate_lawyer",
    label: "Family / Estate Lawyer",
    summary: "Matter-orientation workspace for legal intake, required records, and retainer progression.",
    sourceInputs: ["form_submission", "meeting_notes", "email_thread", "file_upload", "billing", "contract"],
    stageSequence: ["intake", "matter_review", "retainer_decision", "active_matter"],
    stages: [
      stageTemplate(
        "intake",
        "Intake",
        "intake",
        "Orient the client and explain the first intake requirements.",
        "reviewed",
        [
          ...getDefaultWidgetsForLifecycleStage("intake"),
          placeWidget("family_participants", { section: "stakeholders", priority: "optional", required: false, publishMode: "reviewed" }),
        ],
      ),
      stageTemplate(
        "matter_review",
        "Matter Review",
        "assessment",
        "Clarify the matter context, participants, and the missing inputs required for legal review.",
        "reviewed",
        [
          placeWidget("client_summary_header", { section: "overview", publishMode: "reviewed" }),
          placeWidget("required_documents", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("family_participants", { section: "stakeholders", publishMode: "reviewed" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("faq", { section: "proof", priority: "supporting", required: false, publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "retainer_decision",
        "Retainer Decision",
        "decision",
        "Move the legal matter into retainer approval with the right expectations.",
        "mixed",
        [
          placeWidget("commercial_summary", { section: "overview", publishMode: "reviewed" }),
          placeWidget("approvers", { section: "stakeholders", priority: "optional", required: false, publishMode: "mixed" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("faq", { section: "proof", priority: "supporting", required: false, publishMode: "mixed" }),
          placeWidget("retainer_start", { section: "pricing", publishMode: "reviewed" }),
        ],
      ),
      stageTemplate(
        "active_matter",
        "Active Matter",
        "delivery",
        "Keep legal next steps, document state, and review cadence visible.",
        "mixed",
        [
          placeWidget("delivery_summary", { section: "overview", publishMode: "mixed" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("matter_documents", { section: "assets", publishMode: "auto" }),
          placeWidget("timeline", { section: "timeline", priority: "supporting", publishMode: "auto" }),
        ],
      ),
    ],
    publishGuidance: {
      autoPublish: ["document status", "meeting schedules", "simple next steps"],
      reviewRequired: ["legal conclusions", "family role interpretation", "risk summaries"],
    },
  },
  fractional_cfo: {
    id: "fractional_cfo",
    label: "Fractional CFO",
    summary: "Diagnosis and commercial workspace that turns discovery into financial priorities, proposal, and active delivery.",
    sourceInputs: ["meeting_notes", "call_transcript", "crm_record", "file_upload", "email_thread", "billing", "contract", "task_system"],
    stageSequence: ["discovery", "diagnosis", "proposal", "delivery"],
    stages: [
      stageTemplate(
        "discovery",
        "Discovery",
        "discovery",
        "Summarize the business context, current finance concerns, and missing inputs.",
        "mixed",
        [
          placeWidget("executive_summary", { section: "overview", publishMode: "reviewed" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("free_resource_shelf", { section: "assets", priority: "supporting", required: false, publishMode: "auto" }),
          placeWidget("stakeholder_map", { section: "stakeholders", priority: "optional", required: false, publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "diagnosis",
        "Diagnosis",
        "assessment",
        "Present the initial finance diagnosis, issues, and proposed workstreams.",
        "reviewed",
        [
          placeWidget("executive_summary", { section: "overview", publishMode: "reviewed" }),
          placeWidget("financial_snapshot", { section: "assessment", publishMode: "reviewed" }),
          placeWidget("priorities", { section: "assessment", publishMode: "reviewed" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("proof_library", { section: "proof", priority: "supporting", required: false, publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "proposal",
        "Proposal",
        "proposal",
        "Translate the diagnosis into commercial recommendation and approval context.",
        "mixed",
        [
          placeWidget("commercial_summary", { section: "overview", publishMode: "reviewed" }),
          placeWidget("proposal_summary", { section: "pricing", priority: "supporting", publishMode: "reviewed" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("proof_library", { section: "proof", priority: "supporting", required: false, publishMode: "mixed" }),
          placeWidget("payment", { section: "pricing", publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "delivery",
        "Delivery",
        "delivery",
        "Keep finance workstreams, deliverables, and checkpoints visible between meetings.",
        "mixed",
        [
          placeWidget("delivery_summary", { section: "overview", publishMode: "mixed" }),
          placeWidget("proposed_workstreams", { section: "assessment", priority: "supporting", publishMode: "reviewed" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("deliverables", { section: "assets", publishMode: "auto" }),
          placeWidget("delivery_dashboard", { section: "timeline", priority: "supporting", publishMode: "auto" }),
        ],
      ),
    ],
    publishGuidance: {
      autoPublish: ["deliverable status", "open tasks", "next meeting", "resource shelves"],
      reviewRequired: ["financial diagnosis", "strategic recommendations", "commercial framing"],
    },
  },
  management_consultant: {
    id: "management_consultant",
    label: "Management Consultant",
    summary: "General strategic workspace that orients the client, explains the recommendation, and supports approval.",
    sourceInputs: ["meeting_notes", "crm_record", "email_thread", "file_upload", "billing", "contract", "task_system"],
    stageSequence: ["intake", "assessment", "recommendation", "kickoff"],
    stages: [
      stageTemplate(
        "intake",
        "Intake",
        "intake",
        "Frame the situation and the first assessment step.",
        "reviewed",
        getDefaultWidgetsForLifecycleStage("intake"),
      ),
      stageTemplate(
        "assessment",
        "Assessment",
        "assessment",
        "Explain the current situation, findings, and the issues being prioritized.",
        "reviewed",
        [
          placeWidget("client_summary_header", { section: "overview", publishMode: "mixed" }),
          placeWidget("priorities", { section: "assessment", publishMode: "reviewed" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("proof_library", { section: "proof", priority: "supporting", required: false, publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "recommendation",
        "Recommendation",
        "recommendation",
        "Present the recommended plan and help the client socialize it internally.",
        "mixed",
        [
          placeWidget("recommendation_summary", { section: "overview", publishMode: "reviewed" }),
          placeWidget("proposed_workstreams", { section: "assessment", priority: "supporting", publishMode: "reviewed" }),
          placeWidget("mutual_action_plan", { section: "mutual_action_plan", publishMode: "mixed" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("decision_team", { section: "stakeholders", priority: "optional", required: false, publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "kickoff",
        "Kickoff",
        "kickoff",
        "Convert the recommendation into a working engagement room with immediate next actions.",
        "mixed",
        [
          placeWidget("delivery_summary", { section: "overview", publishMode: "mixed" }),
          placeWidget("onboarding_checklist", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("implementation_sequence", { section: "timeline", priority: "supporting", publishMode: "auto" }),
        ],
      ),
    ],
    publishGuidance: {
      autoPublish: ["tasks", "timelines", "document shelves", "milestone changes"],
      reviewRequired: ["strategic recommendations", "scope claims", "commercial interpretation"],
    },
  },
  operations_consultant: {
    id: "operations_consultant",
    label: "Operations Consultant",
    summary: "Process and implementation workspace for clarifying issues, inputs, and execution steps.",
    sourceInputs: ["meeting_notes", "file_upload", "task_system", "calendar", "email_thread", "crm_record"],
    stageSequence: ["discovery", "process_review", "implementation_plan", "execution"],
    stages: [
      stageTemplate(
        "discovery",
        "Discovery",
        "discovery",
        "Frame the process issues and collect the first operational inputs.",
        "mixed",
        getDefaultWidgetsForLifecycleStage("discovery"),
      ),
      stageTemplate(
        "process_review",
        "Process Review",
        "assessment",
        "Show the operational issues, missing inputs, and current focus areas.",
        "reviewed",
        [
          placeWidget("client_summary_header", { section: "overview", publishMode: "mixed" }),
          placeWidget("issue_map", { section: "assessment", publishMode: "reviewed" }),
          placeWidget("required_documents", { section: "mutual_action_plan", priority: "supporting", publishMode: "auto" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("stakeholder_map", { section: "stakeholders", priority: "optional", required: false, publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "implementation_plan",
        "Implementation Plan",
        "recommendation",
        "Translate the findings into phased workstreams and a clear execution path.",
        "mixed",
        [
          placeWidget("recommendation_summary", { section: "overview", publishMode: "reviewed" }),
          placeWidget("workstream_assessment", { section: "assessment", publishMode: "reviewed" }),
          placeWidget("mutual_action_plan", { section: "mutual_action_plan", publishMode: "mixed" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("implementation_sequence", { section: "timeline", priority: "supporting", publishMode: "auto" }),
        ],
      ),
      stageTemplate(
        "execution",
        "Execution",
        "delivery",
        "Keep execution steps, deliverables, and review cadence visible.",
        "mixed",
        [
          placeWidget("delivery_summary", { section: "overview", publishMode: "mixed" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("deliverables", { section: "assets", publishMode: "auto" }),
          placeWidget("delivery_dashboard", { section: "timeline", priority: "supporting", publishMode: "auto" }),
        ],
      ),
    ],
    publishGuidance: {
      autoPublish: ["task movement", "milestones", "shared documents", "delivery updates"],
      reviewRequired: ["operational diagnosis", "root-cause conclusions", "implementation recommendations"],
    },
  },
  revenue_operations_consultant: {
    id: "revenue_operations_consultant",
    label: "Revenue Operations Consultant",
    summary: "Shared workspace for pipeline, tooling, stakeholder alignment, and rollout coordination.",
    sourceInputs: ["crm_record", "meeting_notes", "email_thread", "task_system", "file_upload", "calendar"],
    stageSequence: ["audit", "gap_analysis", "plan", "rollout"],
    stages: [
      stageTemplate(
        "audit",
        "Audit",
        "discovery",
        "Orient the client around the revenue systems review and current gaps.",
        "mixed",
        [
          placeWidget("executive_summary", { section: "overview", publishMode: "mixed" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("stakeholder_map", { section: "stakeholders", priority: "supporting", required: false, publishMode: "mixed" }),
          placeWidget("documents", { section: "assets", priority: "supporting", required: false, publishMode: "auto" }),
        ],
      ),
      stageTemplate(
        "gap_analysis",
        "Gap Analysis",
        "assessment",
        "Present tooling, process, and pipeline gaps in one structured room.",
        "reviewed",
        [
          placeWidget("executive_summary", { section: "overview", publishMode: "reviewed" }),
          placeWidget("gap_analysis", { section: "assessment", publishMode: "reviewed" }),
          placeWidget("priorities", { section: "assessment", publishMode: "reviewed" }),
          placeWidget("mutual_action_plan", { section: "mutual_action_plan", publishMode: "mixed" }),
          placeWidget("proof_library", { section: "proof", priority: "optional", required: false, publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "plan",
        "Plan",
        "recommendation",
        "Show the rollout plan, stakeholders, and expected implementation sequence.",
        "mixed",
        [
          placeWidget("recommendation_summary", { section: "overview", publishMode: "reviewed" }),
          placeWidget("workstream_assessment", { section: "assessment", priority: "supporting", publishMode: "reviewed" }),
          placeWidget("decision_team", { section: "stakeholders", priority: "optional", required: false, publishMode: "mixed" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("implementation_sequence", { section: "timeline", priority: "supporting", publishMode: "auto" }),
        ],
      ),
      stageTemplate(
        "rollout",
        "Rollout",
        "delivery",
        "Keep go-live work, owners, and current milestones visible.",
        "mixed",
        [
          placeWidget("delivery_summary", { section: "overview", publishMode: "mixed" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("deliverables", { section: "assets", publishMode: "auto" }),
          placeWidget("delivery_dashboard", { section: "timeline", priority: "supporting", publishMode: "auto" }),
          placeWidget("project_roles", { section: "stakeholders", priority: "optional", required: false, publishMode: "auto" }),
        ],
      ),
    ],
    publishGuidance: {
      autoPublish: ["task state", "timelines", "shared files", "routine progress changes"],
      reviewRequired: ["system diagnosis", "KPI framing", "change recommendations"],
    },
  },
  marketing_consultant: {
    id: "marketing_consultant",
    label: "Marketing Consultant / Agency Strategist",
    summary: "Campaign-oriented workspace for briefing, audit, proposal, and active campaign coordination.",
    sourceInputs: ["meeting_notes", "file_upload", "email_thread", "crm_record", "billing", "contract", "calendar"],
    stageSequence: ["briefing", "audit", "proposal", "campaign_active"],
    stages: [
      stageTemplate(
        "briefing",
        "Briefing",
        "discovery",
        "Capture the goals, current context, and requested assets.",
        "mixed",
        [
          placeWidget("client_summary_header", { section: "overview", publishMode: "mixed" }),
          placeWidget("required_documents", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("free_resource_shelf", { section: "assets", priority: "supporting", required: false, publishMode: "auto" }),
          placeWidget("stakeholder_map", { section: "stakeholders", priority: "optional", required: false, publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "audit",
        "Audit",
        "assessment",
        "Explain the current marketing picture, key issues, and missing assets.",
        "reviewed",
        [
          placeWidget("client_summary_header", { section: "overview", publishMode: "reviewed" }),
          placeWidget("priorities", { section: "assessment", publishMode: "reviewed" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("proof_library", { section: "proof", priority: "optional", required: false, publishMode: "mixed" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
        ],
      ),
      stageTemplate(
        "proposal",
        "Proposal",
        "proposal",
        "Move from audit into recommended campaign plan and approval.",
        "mixed",
        [
          placeWidget("recommendation_summary", { section: "overview", publishMode: "reviewed" }),
          placeWidget("proposal_summary", { section: "pricing", priority: "supporting", publishMode: "reviewed" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("proof_library", { section: "proof", priority: "supporting", required: false, publishMode: "mixed" }),
          placeWidget("payment", { section: "pricing", publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "campaign_active",
        "Campaign Active",
        "delivery",
        "Keep campaign work, current asks, and deliverables visible.",
        "mixed",
        [
          placeWidget("delivery_summary", { section: "overview", publishMode: "mixed" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("deliverables", { section: "assets", publishMode: "auto" }),
          placeWidget("timeline", { section: "timeline", priority: "supporting", publishMode: "auto" }),
        ],
      ),
    ],
    publishGuidance: {
      autoPublish: ["asset shelves", "meeting dates", "routine next steps", "delivery status"],
      reviewRequired: ["strategic recommendations", "performance interpretation", "proposal language"],
    },
  },
  hr_people_consultant: {
    id: "hr_people_consultant",
    label: "HR / People Consultant",
    summary: "People and program workspace for policy inputs, leadership alignment, and implementation steps.",
    sourceInputs: ["meeting_notes", "form_submission", "file_upload", "email_thread", "task_system", "calendar"],
    stageSequence: ["intake", "assessment", "program_recommendation", "implementation"],
    stages: [
      stageTemplate(
        "intake",
        "Intake",
        "intake",
        "Clarify the people challenge and the first requested materials.",
        "reviewed",
        getDefaultWidgetsForLifecycleStage("intake"),
      ),
      stageTemplate(
        "assessment",
        "Assessment",
        "assessment",
        "Summarize the current people situation, policy inputs, and open concerns.",
        "reviewed",
        [
          placeWidget("client_summary_header", { section: "overview", publishMode: "reviewed" }),
          placeWidget("priorities", { section: "assessment", publishMode: "reviewed" }),
          placeWidget("required_documents", { section: "mutual_action_plan", priority: "supporting", publishMode: "auto" }),
          placeWidget("stakeholder_map", { section: "stakeholders", priority: "optional", required: false, publishMode: "mixed" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
        ],
      ),
      stageTemplate(
        "program_recommendation",
        "Program Recommendation",
        "recommendation",
        "Present the recommended people program or change plan with the right stakeholder context.",
        "mixed",
        [
          placeWidget("recommendation_summary", { section: "overview", publishMode: "reviewed" }),
          placeWidget("workstream_assessment", { section: "assessment", priority: "supporting", publishMode: "reviewed" }),
          placeWidget("decision_team", { section: "stakeholders", priority: "optional", required: false, publishMode: "mixed" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("faq", { section: "proof", priority: "supporting", required: false, publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "implementation",
        "Implementation",
        "delivery",
        "Carry the room into rollout, coordination, and review checkpoints.",
        "mixed",
        [
          placeWidget("delivery_summary", { section: "overview", publishMode: "mixed" }),
          placeWidget("onboarding_checklist", { section: "mutual_action_plan", priority: "supporting", publishMode: "auto" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("delivery_dashboard", { section: "timeline", priority: "supporting", publishMode: "auto" }),
        ],
      ),
    ],
    publishGuidance: {
      autoPublish: ["task movement", "document status", "review schedules"],
      reviewRequired: ["people-risk interpretation", "program recommendations", "sensitive summaries"],
    },
  },
  grant_proposal_consultant: {
    id: "grant_proposal_consultant",
    label: "Grant / Proposal Consultant",
    summary: "Submission-oriented workspace for eligibility, missing materials, and submission readiness.",
    sourceInputs: ["form_submission", "meeting_notes", "email_thread", "file_upload", "calendar", "task_system", "billing"],
    stageSequence: ["eligibility_review", "application_plan", "submission_prep", "active_submission"],
    stages: [
      stageTemplate(
        "eligibility_review",
        "Eligibility Review",
        "consultation",
        "Summarize the opportunity fit and the first requested materials.",
        "reviewed",
        [
          ...getDefaultWidgetsForLifecycleStage("consultation"),
          placeWidget("faq", { section: "proof", priority: "optional", required: false, publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "application_plan",
        "Application Plan",
        "assessment",
        "Explain the current submission path, missing items, and next milestone.",
        "reviewed",
        [
          placeWidget("consultation_summary", { section: "overview", publishMode: "reviewed" }),
          placeWidget("workstream_assessment", { section: "assessment", priority: "supporting", publishMode: "reviewed" }),
          placeWidget("submission_checklist", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("free_resource_shelf", { section: "assets", priority: "optional", required: false, publishMode: "auto" }),
        ],
      ),
      stageTemplate(
        "submission_prep",
        "Submission Prep",
        "decision",
        "Get the application or proposal into final readiness for submission.",
        "mixed",
        [
          placeWidget("commercial_summary", { section: "overview", priority: "supporting", required: false, publishMode: "reviewed" }),
          placeWidget("submission_checklist", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("timeline", { section: "timeline", priority: "supporting", publishMode: "auto" }),
          placeWidget("payment", { section: "pricing", priority: "optional", required: false, publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "active_submission",
        "Active Submission",
        "delivery",
        "Keep deadlines, updates, and required follow-up visible after submission.",
        "mixed",
        [
          placeWidget("delivery_summary", { section: "overview", publishMode: "mixed" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("timeline", { section: "timeline", priority: "supporting", publishMode: "auto" }),
        ],
      ),
    ],
    publishGuidance: {
      autoPublish: ["deadline changes", "missing item status", "document shelves", "follow-up tasks"],
      reviewRequired: ["eligibility conclusions", "submission strategy", "proposal interpretation"],
    },
  },
  executive_coach: {
    id: "executive_coach",
    label: "Executive Coach / Leadership Advisor",
    summary: "Private, client-safe room for goals, reflections, and next actions across coaching cycles.",
    sourceInputs: ["form_submission", "meeting_notes", "email_thread", "calendar", "file_upload", "manual"],
    stageSequence: ["intake", "goal_setting", "engagement_active", "review_cycle"],
    stages: [
      stageTemplate(
        "intake",
        "Intake",
        "intake",
        "Orient the client around the coaching relationship and first goals.",
        "reviewed",
        getDefaultWidgetsForLifecycleStage("intake"),
      ),
      stageTemplate(
        "goal_setting",
        "Goal Setting",
        "assessment",
        "Summarize current goals, context, and the first coaching focus areas.",
        "reviewed",
        [
          placeWidget("client_summary_header", { section: "overview", publishMode: "reviewed" }),
          placeWidget("priorities", { section: "assessment", publishMode: "reviewed" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("free_resource_shelf", { section: "assets", priority: "optional", required: false, publishMode: "auto" }),
          placeWidget("stakeholder_map", { section: "stakeholders", priority: "optional", required: false, publishMode: "mixed" }),
        ],
      ),
      stageTemplate(
        "engagement_active",
        "Engagement Active",
        "delivery",
        "Keep current coaching actions, reflection materials, and milestones visible.",
        "mixed",
        [
          placeWidget("delivery_summary", { section: "overview", publishMode: "mixed" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("documents", { section: "assets", publishMode: "auto" }),
          placeWidget("delivery_dashboard", { section: "timeline", priority: "supporting", publishMode: "auto" }),
        ],
      ),
      stageTemplate(
        "review_cycle",
        "Review Cycle",
        "review",
        "Summarize progress since the last cycle and prepare the next review.",
        "mixed",
        [
          placeWidget("delivery_summary", { section: "overview", publishMode: "mixed" }),
          placeWidget("review_cycle", { section: "timeline", priority: "supporting", publishMode: "auto" }),
          placeWidget("next_steps", { section: "mutual_action_plan", publishMode: "auto" }),
          placeWidget("resource_library", { section: "assets", priority: "optional", required: false, publishMode: "auto" }),
          placeWidget("faq", { section: "proof", priority: "optional", required: false, publishMode: "mixed" }),
        ],
      ),
    ],
    publishGuidance: {
      autoPublish: ["meeting dates", "worksheets", "next-step checklists"],
      reviewRequired: ["sensitive reflections", "coach interpretations", "high-trust summaries"],
    },
  },
} satisfies Record<ConsultantUseCaseId, ConsultantUseCaseDefinition>;

export function getConsultantUseCaseDefinition(useCaseId: ConsultantUseCaseId) {
  return CONSULTANT_USE_CASE_REGISTRY[useCaseId];
}

export function listWidgetsForConsultantStage(useCaseId: ConsultantUseCaseId, stageId: string) {
  const useCase = getConsultantUseCaseDefinition(useCaseId);
  const stage = useCase.stages.find((candidate) => candidate.id === stageId);
  return stage ? cloneWidgets(stage.widgets) : [];
}
