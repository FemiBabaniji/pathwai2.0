import type {
  ClientPortalWidgetType,
  PortalStage,
} from "@/components/portal/widgets/types";
import type {
  StageDefinition,
  StageWorkspaceDefinition,
  WorkspaceSectionDefinition,
  WorkspaceSectionType,
} from "@/lib/dashboard/portal-models";

export const portalStages: Array<{ key: PortalStage; label: string }> = [
  { key: "intake", label: "Intake" },
  { key: "discovery", label: "Discovery" },
  { key: "proposal", label: "Proposal" },
  { key: "payment_pending", label: "Payment Pending" },
  { key: "active_plan", label: "Active Plan" },
  { key: "ongoing_review", label: "Ongoing Review" },
];

export const stageTransitionConfig: Record<
  PortalStage,
  {
    label: string;
    nextStage: PortalStage | null;
    blockers: string[];
    summary: string;
  }
> = {
  intake: {
    label: "Intake",
    nextStage: "discovery",
    blockers: ["Intake snapshot should be reviewed", "Discovery booking CTA should be ready"],
    summary: "Lead is in intake and the portal should acknowledge inquiry details and the next booking step.",
  },
  discovery: {
    label: "Discovery",
    nextStage: "proposal",
    blockers: ["Discovery summary should be published", "Priorities and next-step checklist should be confirmed"],
    summary: "The portal should reflect the first meeting with a reviewed summary, priorities, and requested follow-ups.",
  },
  proposal: {
    label: "Proposal",
    nextStage: "payment_pending",
    blockers: ["Recommendation and scope summary should be visible", "Fee / proposal framing should be confirmed"],
    summary: "The portal becomes commercially active and explains the proposed engagement path.",
  },
  payment_pending: {
    label: "Payment Pending",
    nextStage: "active_plan",
    blockers: ["Payment needs to be confirmed", "Onboarding expectations should be ready to reveal"],
    summary: "The client has been invited to pay and the portal should focus on payment and start readiness.",
  },
  active_plan: {
    label: "Active Plan",
    nextStage: "ongoing_review",
    blockers: ["Progress and recommendations should be live", "At least one milestone update should be published"],
    summary: "The portal becomes the working client-facing planning surface with progress, recommendations, and updates.",
  },
  ongoing_review: {
    label: "Ongoing Review",
    nextStage: null,
    blockers: ["No additional stage transition required"],
    summary: "The portal becomes the continuity surface for periodic reviews and archived summaries.",
  },
};

export const stageWidgetPresets: Record<PortalStage, ClientPortalWidgetType[]> = {
  intake: ["welcome", "intake_snapshot", "next_steps", "contact"],
  discovery: ["welcome", "next_steps", "discovery_summary", "priorities", "documents", "communication_summary", "contact"],
  proposal: ["welcome", "next_steps", "proposal_summary", "priorities", "documents", "contact"],
  payment_pending: ["welcome", "next_steps", "proposal_summary", "payment_status", "agreement_signature", "contact"],
  active_plan: ["welcome", "next_steps", "progress_status", "priorities", "communication_summary", "documents", "resource_library", "contact"],
  ongoing_review: ["welcome", "next_steps", "progress_status", "priorities", "communication_summary", "documents", "resource_library", "contact"],
};

export const STAGE_DEFINITIONS: Record<PortalStage, StageDefinition> = {
  intake: {
    stage: "intake",
    label: "Intake",
    defaultWidgets: ["welcome", "intake_snapshot", "next_steps", "contact"],
    requiredWidgets: ["welcome", "next_steps", "contact"],
    optionalWidgets: ["intake_snapshot"],
    nextStage: "discovery",
  },
  discovery: {
    stage: "discovery",
    label: "Discovery",
    defaultWidgets: ["welcome", "discovery_summary", "priorities", "next_steps", "documents", "communication_summary", "contact"],
    requiredWidgets: ["welcome", "discovery_summary", "next_steps", "contact"],
    optionalWidgets: ["priorities", "documents", "document_gallery", "communication_summary", "site_preview"],
    nextStage: "proposal",
  },
  proposal: {
    stage: "proposal",
    label: "Proposal",
    defaultWidgets: ["welcome", "proposal_summary", "priorities", "next_steps", "documents", "contact"],
    requiredWidgets: ["welcome", "proposal_summary", "next_steps", "contact"],
    optionalWidgets: ["priorities", "documents", "document_gallery", "site_preview"],
    nextStage: "payment_pending",
  },
  payment_pending: {
    stage: "payment_pending",
    label: "Payment Pending",
    defaultWidgets: ["welcome", "proposal_summary", "payment_status", "agreement_signature", "next_steps", "contact"],
    requiredWidgets: ["welcome", "payment_status", "agreement_signature", "next_steps", "contact"],
    optionalWidgets: ["proposal_summary"],
    nextStage: "active_plan",
  },
  active_plan: {
    stage: "active_plan",
    label: "Active Plan",
    defaultWidgets: ["welcome", "progress_status", "priorities", "next_steps", "communication_summary", "documents", "resource_library", "contact"],
    requiredWidgets: ["welcome", "progress_status", "next_steps", "contact"],
    optionalWidgets: ["priorities", "communication_summary", "documents", "document_gallery", "resource_library", "site_preview"],
    nextStage: "ongoing_review",
  },
  ongoing_review: {
    stage: "ongoing_review",
    label: "Ongoing Review",
    defaultWidgets: ["welcome", "progress_status", "priorities", "next_steps", "communication_summary", "documents", "resource_library", "contact"],
    requiredWidgets: ["welcome", "progress_status", "next_steps", "contact"],
    optionalWidgets: ["priorities", "communication_summary", "documents", "document_gallery", "resource_library", "site_preview"],
    nextStage: null,
  },
};

export function getStageDefinition(stage: PortalStage): StageDefinition {
  return STAGE_DEFINITIONS[stage];
}

export function isWidgetAllowedInStage(stage: PortalStage, widgetType: ClientPortalWidgetType) {
  const definition = STAGE_DEFINITIONS[stage];
  return definition.defaultWidgets.includes(widgetType)
    || definition.requiredWidgets.includes(widgetType)
    || definition.optionalWidgets.includes(widgetType);
}

export const WIDGET_SECTION_MAP: Record<ClientPortalWidgetType, WorkspaceSectionType> = {
  welcome: "overview",
  intake_snapshot: "overview",
  discovery_summary: "overview",
  priorities: "recommended_plan",
  proposal_summary: "recommended_plan",
  payment_status: "pricing",
  agreement_signature: "pricing",
  progress_status: "overview",
  next_steps: "mutual_action_plan",
  communication_summary: "stakeholders",
  documents: "proof",
  document_gallery: "proof",
  resource_library: "resources",
  contact: "contact",
  site_preview: "resources",
};

const SECTION_LIBRARY: Record<WorkspaceSectionType, Omit<WorkspaceSectionDefinition, "allowedWidgets">> = {
  overview: { type: "overview", label: "Overview", required: true },
  mutual_action_plan: { type: "mutual_action_plan", label: "Mutual action plan", required: true },
  recommended_plan: { type: "recommended_plan", label: "Recommended plan" },
  proof: { type: "proof", label: "Proof and references", hiddenByDefault: true },
  pricing: { type: "pricing", label: "Pricing and approval" },
  stakeholders: { type: "stakeholders", label: "Stakeholders and updates" },
  resources: { type: "resources", label: "Resources", hiddenByDefault: true },
  contact: { type: "contact", label: "Contact", required: true, hiddenByDefault: true },
};

function createSectionDefinition(type: WorkspaceSectionType): WorkspaceSectionDefinition {
  return {
    ...SECTION_LIBRARY[type],
    allowedWidgets: (Object.entries(WIDGET_SECTION_MAP) as Array<[ClientPortalWidgetType, WorkspaceSectionType]>)
      .filter(([, sectionType]) => sectionType === type)
      .map(([widgetType]) => widgetType),
  };
}

export const STAGE_WORKSPACE_DEFINITIONS: Record<PortalStage, StageWorkspaceDefinition> = {
  intake: {
    stage: "intake",
    sections: [
      createSectionDefinition("overview"),
      createSectionDefinition("mutual_action_plan"),
      createSectionDefinition("contact"),
    ],
  },
  discovery: {
    stage: "discovery",
    sections: [
      createSectionDefinition("overview"),
      createSectionDefinition("mutual_action_plan"),
      createSectionDefinition("recommended_plan"),
      createSectionDefinition("proof"),
      createSectionDefinition("stakeholders"),
      createSectionDefinition("contact"),
    ],
  },
  proposal: {
    stage: "proposal",
    sections: [
      createSectionDefinition("overview"),
      createSectionDefinition("mutual_action_plan"),
      createSectionDefinition("recommended_plan"),
      createSectionDefinition("proof"),
      createSectionDefinition("contact"),
    ],
  },
  payment_pending: {
    stage: "payment_pending",
    sections: [
      createSectionDefinition("overview"),
      createSectionDefinition("mutual_action_plan"),
      createSectionDefinition("recommended_plan"),
      createSectionDefinition("pricing"),
      createSectionDefinition("contact"),
    ],
  },
  active_plan: {
    stage: "active_plan",
    sections: [
      createSectionDefinition("overview"),
      createSectionDefinition("mutual_action_plan"),
      createSectionDefinition("recommended_plan"),
      createSectionDefinition("stakeholders"),
      createSectionDefinition("proof"),
      createSectionDefinition("resources"),
      createSectionDefinition("contact"),
    ],
  },
  ongoing_review: {
    stage: "ongoing_review",
    sections: [
      createSectionDefinition("overview"),
      createSectionDefinition("mutual_action_plan"),
      createSectionDefinition("recommended_plan"),
      createSectionDefinition("stakeholders"),
      createSectionDefinition("proof"),
      createSectionDefinition("resources"),
      createSectionDefinition("contact"),
    ],
  },
};

export function getStageWorkspaceDefinition(stage: PortalStage): StageWorkspaceDefinition {
  return STAGE_WORKSPACE_DEFINITIONS[stage];
}
