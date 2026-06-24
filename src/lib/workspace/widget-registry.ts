export type WorkspaceWidgetFamily =
  | "summary_header"
  | "assessment_panel"
  | "action_plan"
  | "asset_shelf"
  | "stakeholder_panel"
  | "confidence_panel"
  | "commercial_panel"
  | "timeline_panel";

export type WorkspaceWidgetPreset =
  | "consultation_summary"
  | "client_summary_header"
  | "executive_summary"
  | "recommendation_summary"
  | "delivery_summary"
  | "commercial_summary"
  | "pathway_under_review"
  | "financial_snapshot"
  | "priorities"
  | "gap_analysis"
  | "issue_map"
  | "workstream_assessment"
  | "proposed_workstreams"
  | "next_steps"
  | "mutual_action_plan"
  | "required_documents"
  | "onboarding_checklist"
  | "approval_checklist"
  | "submission_checklist"
  | "documents"
  | "matter_documents"
  | "proof_library"
  | "free_resource_shelf"
  | "resource_library"
  | "deliverables"
  | "stakeholder_map"
  | "decision_team"
  | "family_participants"
  | "project_roles"
  | "approvers"
  | "faq"
  | "objection_handler"
  | "case_examples"
  | "why_this_path"
  | "payment"
  | "retainer_start"
  | "proposal_summary"
  | "fee_summary"
  | "agreement_status"
  | "timeline"
  | "delivery_dashboard"
  | "review_cycle"
  | "milestones"
  | "implementation_sequence";

export type WorkspaceWidgetSection =
  | "overview"
  | "assessment"
  | "mutual_action_plan"
  | "assets"
  | "proof"
  | "pricing"
  | "stakeholders"
  | "timeline"
  | "contact";

export type WorkspaceLifecycleStage =
  | "intake"
  | "consultation"
  | "discovery"
  | "assessment"
  | "recommendation"
  | "proposal"
  | "decision"
  | "kickoff"
  | "delivery"
  | "review"
  | "renewal";

export type WorkspaceSourceBinding =
  | "meeting_notes"
  | "call_transcript"
  | "crm_record"
  | "form_submission"
  | "email_thread"
  | "file_upload"
  | "task_system"
  | "billing"
  | "contract"
  | "calendar"
  | "manual";

export type WorkspaceWidgetRole = "core" | "supporting" | "specialized";
export type WorkspaceWidgetPublishProfile = "mostly_auto" | "mixed_review" | "review_first";

export type WorkspaceWidgetFamilyDefinition = {
  id: WorkspaceWidgetFamily;
  label: string;
  description: string;
  roomJob: string;
  defaultSection: WorkspaceWidgetSection;
  role: WorkspaceWidgetRole;
};

export type WorkspaceWidgetPresetDefinition = {
  id: WorkspaceWidgetPreset;
  family: WorkspaceWidgetFamily;
  label: string;
  description: string;
  defaultSection: WorkspaceWidgetSection;
  role: WorkspaceWidgetRole;
  recommendedStages: WorkspaceLifecycleStage[];
  requiredFields: string[];
  optionalFields: string[];
  sourceBindings: WorkspaceSourceBinding[];
  publishProfile: WorkspaceWidgetPublishProfile;
};

export const WORKSPACE_WIDGET_FAMILY_ORDER = [
  "summary_header",
  "assessment_panel",
  "action_plan",
  "asset_shelf",
  "stakeholder_panel",
  "confidence_panel",
  "commercial_panel",
  "timeline_panel",
] as const satisfies readonly WorkspaceWidgetFamily[];

export const WORKSPACE_WIDGET_FAMILY_REGISTRY = {
  summary_header: {
    id: "summary_header",
    label: "Summary Header",
    description: "Top-of-room orientation block that explains the current situation, status, and next move.",
    roomJob: "orient the client",
    defaultSection: "overview",
    role: "core",
  },
  assessment_panel: {
    id: "assessment_panel",
    label: "Assessment Panel",
    description: "Structured diagnosis or review block that explains what is being assessed, compared, or recommended.",
    roomJob: "show what is being assessed or recommended",
    defaultSection: "assessment",
    role: "core",
  },
  action_plan: {
    id: "action_plan",
    label: "Action Plan",
    description: "Mutual action plan or checklist that keeps responsibilities and momentum visible.",
    roomJob: "clarify what is needed next",
    defaultSection: "mutual_action_plan",
    role: "core",
  },
  asset_shelf: {
    id: "asset_shelf",
    label: "Asset Shelf",
    description: "Structured shelf for documents, resources, proof, and deliverables.",
    roomJob: "expose the relevant assets",
    defaultSection: "assets",
    role: "core",
  },
  stakeholder_panel: {
    id: "stakeholder_panel",
    label: "Stakeholder Panel",
    description: "People and role block that keeps approvers, champions, and participants visible.",
    roomJob: "align stakeholders",
    defaultSection: "stakeholders",
    role: "supporting",
  },
  confidence_panel: {
    id: "confidence_panel",
    label: "Confidence Panel",
    description: "Proof, FAQ, and objection-handling block that reduces uncertainty before approval.",
    roomJob: "build confidence",
    defaultSection: "proof",
    role: "supporting",
  },
  commercial_panel: {
    id: "commercial_panel",
    label: "Commercial Panel",
    description: "Pricing, agreement, and start-readiness block for approval stages.",
    roomJob: "support decision and approval",
    defaultSection: "pricing",
    role: "core",
  },
  timeline_panel: {
    id: "timeline_panel",
    label: "Timeline Panel",
    description: "Milestone and continuity block that keeps sequence and review cadence visible.",
    roomJob: "continue into delivery and review",
    defaultSection: "timeline",
    role: "supporting",
  },
} satisfies Record<WorkspaceWidgetFamily, WorkspaceWidgetFamilyDefinition>;

function definePreset(
  definition: WorkspaceWidgetPresetDefinition,
): WorkspaceWidgetPresetDefinition {
  return definition;
}

export const WORKSPACE_WIDGET_PRESET_REGISTRY = {
  consultation_summary: definePreset({
    id: "consultation_summary",
    family: "summary_header",
    label: "Consultation Summary",
    description: "Client-safe recap generated from an intake or consultation.",
    defaultSection: "overview",
    role: "core",
    recommendedStages: ["consultation", "intake", "discovery"],
    requiredFields: ["summary", "assessment", "status"],
    optionalFields: ["identityFields", "movementFields", "nextSteps", "primaryCta"],
    sourceBindings: ["meeting_notes", "call_transcript", "form_submission", "crm_record"],
    publishProfile: "review_first",
  }),
  client_summary_header: definePreset({
    id: "client_summary_header",
    family: "summary_header",
    label: "Client Summary Header",
    description: "General top-of-room summary for advisory and delivery workspaces.",
    defaultSection: "overview",
    role: "core",
    recommendedStages: ["discovery", "assessment", "delivery", "review"],
    requiredFields: ["headline", "summary", "statusFields", "movementFields"],
    optionalFields: ["identityFields", "primaryCta"],
    sourceBindings: ["crm_record", "meeting_notes", "email_thread", "manual"],
    publishProfile: "mixed_review",
  }),
  executive_summary: definePreset({
    id: "executive_summary",
    family: "summary_header",
    label: "Executive Summary",
    description: "High-level summary for executive, finance, and advisory relationships.",
    defaultSection: "overview",
    role: "core",
    recommendedStages: ["discovery", "assessment", "recommendation", "delivery"],
    requiredFields: ["headline", "summary", "statusFields"],
    optionalFields: ["movementFields", "primaryCta"],
    sourceBindings: ["meeting_notes", "crm_record", "file_upload", "manual"],
    publishProfile: "mixed_review",
  }),
  recommendation_summary: definePreset({
    id: "recommendation_summary",
    family: "summary_header",
    label: "Recommendation Summary",
    description: "Summary block for the recommended path and the decision context around it.",
    defaultSection: "overview",
    role: "core",
    recommendedStages: ["recommendation", "proposal", "decision"],
    requiredFields: ["headline", "summary", "movementFields"],
    optionalFields: ["statusFields", "primaryCta"],
    sourceBindings: ["meeting_notes", "crm_record", "manual"],
    publishProfile: "review_first",
  }),
  delivery_summary: definePreset({
    id: "delivery_summary",
    family: "summary_header",
    label: "Delivery Summary",
    description: "Progress-oriented summary for active service delivery and review cycles.",
    defaultSection: "overview",
    role: "core",
    recommendedStages: ["kickoff", "delivery", "review", "renewal"],
    requiredFields: ["headline", "summary", "statusFields", "movementFields"],
    optionalFields: ["nextMilestone", "primaryCta"],
    sourceBindings: ["meeting_notes", "email_thread", "task_system", "crm_record"],
    publishProfile: "mostly_auto",
  }),
  commercial_summary: definePreset({
    id: "commercial_summary",
    family: "summary_header",
    label: "Commercial Summary",
    description: "Top-level summary of the commercial step, approval state, and expected next move.",
    defaultSection: "overview",
    role: "core",
    recommendedStages: ["proposal", "decision", "renewal"],
    requiredFields: ["headline", "summary", "statusFields"],
    optionalFields: ["movementFields", "primaryCta"],
    sourceBindings: ["billing", "contract", "crm_record", "manual"],
    publishProfile: "review_first",
  }),
  pathway_under_review: definePreset({
    id: "pathway_under_review",
    family: "assessment_panel",
    label: "Pathway Under Review",
    description: "Assessment block for immigration or legal pathway options.",
    defaultSection: "assessment",
    role: "specialized",
    recommendedStages: ["assessment", "recommendation"],
    requiredFields: ["focusAreas", "findings", "status"],
    optionalFields: ["openQuestions", "currentRecommendation"],
    sourceBindings: ["meeting_notes", "call_transcript", "form_submission", "file_upload"],
    publishProfile: "review_first",
  }),
  financial_snapshot: definePreset({
    id: "financial_snapshot",
    family: "assessment_panel",
    label: "Financial Snapshot",
    description: "Diagnosis block for financial condition, reporting gaps, and cash flow issues.",
    defaultSection: "assessment",
    role: "core",
    recommendedStages: ["assessment", "recommendation", "delivery"],
    requiredFields: ["focusAreas", "findings", "status"],
    optionalFields: ["openQuestions", "currentRecommendation", "metrics"],
    sourceBindings: ["file_upload", "meeting_notes", "crm_record", "manual"],
    publishProfile: "review_first",
  }),
  priorities: definePreset({
    id: "priorities",
    family: "assessment_panel",
    label: "Priorities",
    description: "Structured set of the main priorities, issues, or decisions surfaced so far.",
    defaultSection: "assessment",
    role: "core",
    recommendedStages: ["discovery", "assessment", "recommendation", "delivery"],
    requiredFields: ["focusAreas", "findings"],
    optionalFields: ["status", "currentRecommendation"],
    sourceBindings: ["meeting_notes", "email_thread", "manual"],
    publishProfile: "mixed_review",
  }),
  gap_analysis: definePreset({
    id: "gap_analysis",
    family: "assessment_panel",
    label: "Gap Analysis",
    description: "Structured comparison between current state and desired state.",
    defaultSection: "assessment",
    role: "supporting",
    recommendedStages: ["assessment", "recommendation"],
    requiredFields: ["focusAreas", "findings", "openQuestions"],
    optionalFields: ["currentRecommendation"],
    sourceBindings: ["meeting_notes", "crm_record", "manual"],
    publishProfile: "review_first",
  }),
  issue_map: definePreset({
    id: "issue_map",
    family: "assessment_panel",
    label: "Issue Map",
    description: "Issue inventory for workflows where several problem areas must be organized visibly.",
    defaultSection: "assessment",
    role: "supporting",
    recommendedStages: ["assessment", "delivery"],
    requiredFields: ["focusAreas", "findings"],
    optionalFields: ["status"],
    sourceBindings: ["meeting_notes", "task_system", "manual"],
    publishProfile: "mixed_review",
  }),
  workstream_assessment: definePreset({
    id: "workstream_assessment",
    family: "assessment_panel",
    label: "Workstream Assessment",
    description: "Assessment block for operational or consulting workstreams.",
    defaultSection: "assessment",
    role: "supporting",
    recommendedStages: ["assessment", "recommendation", "delivery"],
    requiredFields: ["focusAreas", "findings", "status"],
    optionalFields: ["openQuestions", "currentRecommendation"],
    sourceBindings: ["meeting_notes", "task_system", "file_upload", "manual"],
    publishProfile: "mixed_review",
  }),
  proposed_workstreams: definePreset({
    id: "proposed_workstreams",
    family: "assessment_panel",
    label: "Proposed Workstreams",
    description: "Structured workstream plan that turns findings into recommended areas of work.",
    defaultSection: "assessment",
    role: "supporting",
    recommendedStages: ["recommendation", "proposal", "delivery"],
    requiredFields: ["focusAreas", "currentRecommendation"],
    optionalFields: ["findings", "status"],
    sourceBindings: ["meeting_notes", "manual", "crm_record"],
    publishProfile: "review_first",
  }),
  next_steps: definePreset({
    id: "next_steps",
    family: "action_plan",
    label: "Next Steps",
    description: "Clear checklist of what the client or consultant should do next.",
    defaultSection: "mutual_action_plan",
    role: "core",
    recommendedStages: ["intake", "consultation", "discovery", "recommendation", "delivery", "review"],
    requiredFields: ["leadSentence", "items"],
    optionalFields: ["nextMilestone", "roomState"],
    sourceBindings: ["meeting_notes", "task_system", "email_thread", "manual"],
    publishProfile: "mostly_auto",
  }),
  mutual_action_plan: definePreset({
    id: "mutual_action_plan",
    family: "action_plan",
    label: "Mutual Action Plan",
    description: "Shared plan with explicit ownership across multiple stakeholders.",
    defaultSection: "mutual_action_plan",
    role: "core",
    recommendedStages: ["recommendation", "proposal", "decision", "delivery"],
    requiredFields: ["leadSentence", "items", "nextMilestone"],
    optionalFields: ["roomState"],
    sourceBindings: ["task_system", "meeting_notes", "manual"],
    publishProfile: "mixed_review",
  }),
  required_documents: definePreset({
    id: "required_documents",
    family: "action_plan",
    label: "Required Documents",
    description: "Checklist of the documents and inputs still needed from the client.",
    defaultSection: "mutual_action_plan",
    role: "core",
    recommendedStages: ["consultation", "assessment", "decision"],
    requiredFields: ["items"],
    optionalFields: ["leadSentence", "nextMilestone"],
    sourceBindings: ["meeting_notes", "form_submission", "email_thread", "manual"],
    publishProfile: "mostly_auto",
  }),
  onboarding_checklist: definePreset({
    id: "onboarding_checklist",
    family: "action_plan",
    label: "Onboarding Checklist",
    description: "Start-of-engagement checklist for kickoff, access, and setup.",
    defaultSection: "mutual_action_plan",
    role: "supporting",
    recommendedStages: ["kickoff", "delivery"],
    requiredFields: ["items"],
    optionalFields: ["leadSentence", "roomState"],
    sourceBindings: ["task_system", "crm_record", "manual"],
    publishProfile: "mostly_auto",
  }),
  approval_checklist: definePreset({
    id: "approval_checklist",
    family: "action_plan",
    label: "Approval Checklist",
    description: "Short checklist for proposal, retainer, or procurement approval.",
    defaultSection: "mutual_action_plan",
    role: "supporting",
    recommendedStages: ["proposal", "decision", "renewal"],
    requiredFields: ["items"],
    optionalFields: ["leadSentence", "nextMilestone"],
    sourceBindings: ["billing", "contract", "manual"],
    publishProfile: "mixed_review",
  }),
  submission_checklist: definePreset({
    id: "submission_checklist",
    family: "action_plan",
    label: "Submission Checklist",
    description: "Checklist for submissions, applications, and formal filings.",
    defaultSection: "mutual_action_plan",
    role: "supporting",
    recommendedStages: ["assessment", "decision", "delivery"],
    requiredFields: ["items"],
    optionalFields: ["leadSentence", "nextMilestone"],
    sourceBindings: ["task_system", "calendar", "manual"],
    publishProfile: "mostly_auto",
  }),
  documents: definePreset({
    id: "documents",
    family: "asset_shelf",
    label: "Documents",
    description: "Client-visible shelf of the key files, decks, or memos for the current stage.",
    defaultSection: "assets",
    role: "core",
    recommendedStages: ["discovery", "recommendation", "decision", "delivery", "review"],
    requiredFields: ["assets"],
    optionalFields: ["headline", "summary", "primaryCta"],
    sourceBindings: ["file_upload", "contract", "manual"],
    publishProfile: "mostly_auto",
  }),
  matter_documents: definePreset({
    id: "matter_documents",
    family: "asset_shelf",
    label: "Matter Documents",
    description: "Matter- or case-specific document shelf for active legal work.",
    defaultSection: "assets",
    role: "specialized",
    recommendedStages: ["decision", "delivery", "review"],
    requiredFields: ["assets"],
    optionalFields: ["headline", "summary"],
    sourceBindings: ["file_upload", "contract", "manual"],
    publishProfile: "mostly_auto",
  }),
  proof_library: definePreset({
    id: "proof_library",
    family: "asset_shelf",
    label: "Proof Library",
    description: "Shelf of proof assets, examples, or supporting material that build confidence.",
    defaultSection: "proof",
    role: "supporting",
    recommendedStages: ["assessment", "recommendation", "proposal", "decision"],
    requiredFields: ["assets"],
    optionalFields: ["headline", "summary", "bridgeCopy"],
    sourceBindings: ["file_upload", "manual"],
    publishProfile: "mixed_review",
  }),
  free_resource_shelf: definePreset({
    id: "free_resource_shelf",
    family: "asset_shelf",
    label: "Free Resource Shelf",
    description: "Shelf of free guides, checklists, or explainers that educate and help drive the sale.",
    defaultSection: "assets",
    role: "supporting",
    recommendedStages: ["intake", "consultation", "discovery", "assessment"],
    requiredFields: ["assets"],
    optionalFields: ["headline", "summary", "bridgeCopy", "primaryCta"],
    sourceBindings: ["manual", "crm_record"],
    publishProfile: "mostly_auto",
  }),
  resource_library: definePreset({
    id: "resource_library",
    family: "asset_shelf",
    label: "Resource Library",
    description: "General-purpose library of ongoing resources for active engagements.",
    defaultSection: "assets",
    role: "supporting",
    recommendedStages: ["delivery", "review", "renewal"],
    requiredFields: ["assets"],
    optionalFields: ["headline", "summary"],
    sourceBindings: ["manual", "file_upload"],
    publishProfile: "mostly_auto",
  }),
  deliverables: definePreset({
    id: "deliverables",
    family: "asset_shelf",
    label: "Deliverables",
    description: "Working shelf for outputs and final deliverables relevant to the engagement.",
    defaultSection: "assets",
    role: "core",
    recommendedStages: ["delivery", "review"],
    requiredFields: ["assets"],
    optionalFields: ["headline", "summary", "primaryCta"],
    sourceBindings: ["file_upload", "manual"],
    publishProfile: "mostly_auto",
  }),
  stakeholder_map: definePreset({
    id: "stakeholder_map",
    family: "stakeholder_panel",
    label: "Stakeholder Map",
    description: "Map of the main people involved in the relationship and their role in the room.",
    defaultSection: "stakeholders",
    role: "supporting",
    recommendedStages: ["discovery", "assessment", "delivery"],
    requiredFields: ["people"],
    optionalFields: ["headline", "summary"],
    sourceBindings: ["crm_record", "meeting_notes", "manual"],
    publishProfile: "mixed_review",
  }),
  decision_team: definePreset({
    id: "decision_team",
    family: "stakeholder_panel",
    label: "Decision Team",
    description: "Stakeholder block focused on the people who influence or approve the decision.",
    defaultSection: "stakeholders",
    role: "supporting",
    recommendedStages: ["recommendation", "proposal", "decision"],
    requiredFields: ["people"],
    optionalFields: ["summary"],
    sourceBindings: ["crm_record", "manual"],
    publishProfile: "mixed_review",
  }),
  family_participants: definePreset({
    id: "family_participants",
    family: "stakeholder_panel",
    label: "Family Participants",
    description: "Stakeholder block for family, dependants, or case participants in legal matters.",
    defaultSection: "stakeholders",
    role: "specialized",
    recommendedStages: ["assessment", "decision", "delivery"],
    requiredFields: ["people"],
    optionalFields: ["summary"],
    sourceBindings: ["form_submission", "meeting_notes", "manual"],
    publishProfile: "review_first",
  }),
  project_roles: definePreset({
    id: "project_roles",
    family: "stakeholder_panel",
    label: "Project Roles",
    description: "Stakeholder block focused on the delivery team and responsibilities.",
    defaultSection: "stakeholders",
    role: "supporting",
    recommendedStages: ["kickoff", "delivery", "review"],
    requiredFields: ["people"],
    optionalFields: ["headline", "summary"],
    sourceBindings: ["crm_record", "manual"],
    publishProfile: "mostly_auto",
  }),
  approvers: definePreset({
    id: "approvers",
    family: "stakeholder_panel",
    label: "Approvers",
    description: "Compact list of approvers and their current sign-off state.",
    defaultSection: "stakeholders",
    role: "supporting",
    recommendedStages: ["proposal", "decision", "renewal"],
    requiredFields: ["people"],
    optionalFields: ["summary"],
    sourceBindings: ["crm_record", "contract", "manual"],
    publishProfile: "mixed_review",
  }),
  faq: definePreset({
    id: "faq",
    family: "confidence_panel",
    label: "FAQ",
    description: "Frequently asked questions for objections, concerns, and client confidence.",
    defaultSection: "proof",
    role: "supporting",
    recommendedStages: ["consultation", "assessment", "decision", "delivery"],
    requiredFields: ["entries"],
    optionalFields: ["headline", "summary"],
    sourceBindings: ["manual", "meeting_notes"],
    publishProfile: "mixed_review",
  }),
  objection_handler: definePreset({
    id: "objection_handler",
    family: "confidence_panel",
    label: "Objection Handler",
    description: "Structured answers to decision-blocking concerns.",
    defaultSection: "proof",
    role: "supporting",
    recommendedStages: ["recommendation", "proposal", "decision"],
    requiredFields: ["entries"],
    optionalFields: ["headline", "summary"],
    sourceBindings: ["meeting_notes", "manual"],
    publishProfile: "review_first",
  }),
  case_examples: definePreset({
    id: "case_examples",
    family: "confidence_panel",
    label: "Case Examples",
    description: "Examples or comparable situations that help the client understand the path ahead.",
    defaultSection: "proof",
    role: "supporting",
    recommendedStages: ["assessment", "recommendation", "proposal"],
    requiredFields: ["entries"],
    optionalFields: ["headline", "summary"],
    sourceBindings: ["manual", "file_upload"],
    publishProfile: "mixed_review",
  }),
  why_this_path: definePreset({
    id: "why_this_path",
    family: "confidence_panel",
    label: "Why This Path",
    description: "Short explanation of why the recommended path is the right one.",
    defaultSection: "proof",
    role: "supporting",
    recommendedStages: ["assessment", "recommendation", "decision"],
    requiredFields: ["entries"],
    optionalFields: ["headline", "summary"],
    sourceBindings: ["meeting_notes", "manual"],
    publishProfile: "review_first",
  }),
  payment: definePreset({
    id: "payment",
    family: "commercial_panel",
    label: "Payment",
    description: "Commercial widget for invoice, agreement, and payment status.",
    defaultSection: "pricing",
    role: "core",
    recommendedStages: ["proposal", "decision", "renewal"],
    requiredFields: ["price", "invoiceStatus", "agreementStatus", "primaryCta"],
    optionalFields: ["commercialSummary", "secondaryCta", "whatHappensAfterApproval"],
    sourceBindings: ["billing", "contract", "crm_record"],
    publishProfile: "mixed_review",
  }),
  retainer_start: definePreset({
    id: "retainer_start",
    family: "commercial_panel",
    label: "Retainer Start",
    description: "Commercial start block for legal or advisory retainers.",
    defaultSection: "pricing",
    role: "specialized",
    recommendedStages: ["decision", "renewal"],
    requiredFields: ["price", "agreementStatus", "primaryCta"],
    optionalFields: ["commercialSummary", "invoiceStatus"],
    sourceBindings: ["billing", "contract"],
    publishProfile: "review_first",
  }),
  proposal_summary: definePreset({
    id: "proposal_summary",
    family: "commercial_panel",
    label: "Proposal Summary",
    description: "Commercial summary of what is being proposed and what approval unlocks.",
    defaultSection: "pricing",
    role: "supporting",
    recommendedStages: ["recommendation", "proposal", "decision"],
    requiredFields: ["commercialSummary"],
    optionalFields: ["price", "whatHappensAfterApproval", "primaryCta"],
    sourceBindings: ["manual", "crm_record", "meeting_notes"],
    publishProfile: "review_first",
  }),
  fee_summary: definePreset({
    id: "fee_summary",
    family: "commercial_panel",
    label: "Fee Summary",
    description: "Compact commercial widget for fees, payment cadence, and plan details.",
    defaultSection: "pricing",
    role: "supporting",
    recommendedStages: ["proposal", "decision", "renewal"],
    requiredFields: ["price"],
    optionalFields: ["planLabel", "invoiceStatus"],
    sourceBindings: ["billing", "contract"],
    publishProfile: "mixed_review",
  }),
  agreement_status: definePreset({
    id: "agreement_status",
    family: "commercial_panel",
    label: "Agreement Status",
    description: "Commercial widget focused on signature and agreement state.",
    defaultSection: "pricing",
    role: "supporting",
    recommendedStages: ["proposal", "decision"],
    requiredFields: ["agreementStatus"],
    optionalFields: ["commercialSummary", "secondaryCta"],
    sourceBindings: ["contract"],
    publishProfile: "mixed_review",
  }),
  timeline: definePreset({
    id: "timeline",
    family: "timeline_panel",
    label: "Timeline",
    description: "Milestone timeline for sequence, dates, and current checkpoint.",
    defaultSection: "timeline",
    role: "supporting",
    recommendedStages: ["recommendation", "kickoff", "delivery", "review"],
    requiredFields: ["entries"],
    optionalFields: ["headline", "summary", "currentPhase", "nextCheckpoint"],
    sourceBindings: ["calendar", "task_system", "manual"],
    publishProfile: "mostly_auto",
  }),
  delivery_dashboard: definePreset({
    id: "delivery_dashboard",
    family: "timeline_panel",
    label: "Delivery Dashboard",
    description: "Delivery-stage continuity block for current progress, checkpoints, and review cadence.",
    defaultSection: "timeline",
    role: "core",
    recommendedStages: ["kickoff", "delivery", "review", "renewal"],
    requiredFields: ["entries", "currentPhase"],
    optionalFields: ["summary", "nextCheckpoint"],
    sourceBindings: ["task_system", "meeting_notes", "calendar", "manual"],
    publishProfile: "mostly_auto",
  }),
  review_cycle: definePreset({
    id: "review_cycle",
    family: "timeline_panel",
    label: "Review Cycle",
    description: "Timeline block focused on the next review checkpoint and recurring cadence.",
    defaultSection: "timeline",
    role: "supporting",
    recommendedStages: ["delivery", "review", "renewal"],
    requiredFields: ["entries"],
    optionalFields: ["headline", "nextCheckpoint"],
    sourceBindings: ["calendar", "task_system", "manual"],
    publishProfile: "mostly_auto",
  }),
  milestones: definePreset({
    id: "milestones",
    family: "timeline_panel",
    label: "Milestones",
    description: "Milestone-focused timeline for staged work and major outputs.",
    defaultSection: "timeline",
    role: "supporting",
    recommendedStages: ["assessment", "delivery", "review"],
    requiredFields: ["entries"],
    optionalFields: ["summary", "currentPhase"],
    sourceBindings: ["task_system", "manual"],
    publishProfile: "mostly_auto",
  }),
  implementation_sequence: definePreset({
    id: "implementation_sequence",
    family: "timeline_panel",
    label: "Implementation Sequence",
    description: "Timeline widget for operational or onboarding sequence planning.",
    defaultSection: "timeline",
    role: "supporting",
    recommendedStages: ["kickoff", "delivery"],
    requiredFields: ["entries"],
    optionalFields: ["summary", "nextCheckpoint"],
    sourceBindings: ["task_system", "calendar", "manual"],
    publishProfile: "mostly_auto",
  }),
} satisfies Record<WorkspaceWidgetPreset, WorkspaceWidgetPresetDefinition>;

export function getWorkspaceWidgetFamilyDefinition(family: WorkspaceWidgetFamily) {
  return WORKSPACE_WIDGET_FAMILY_REGISTRY[family];
}

export function getWorkspaceWidgetPresetDefinition(preset: WorkspaceWidgetPreset) {
  return WORKSPACE_WIDGET_PRESET_REGISTRY[preset];
}

export function listWorkspaceWidgetPresetDefinitionsByFamily(family: WorkspaceWidgetFamily) {
  return (Object.values(WORKSPACE_WIDGET_PRESET_REGISTRY) as WorkspaceWidgetPresetDefinition[])
    .filter((definition) => definition.family === family);
}
