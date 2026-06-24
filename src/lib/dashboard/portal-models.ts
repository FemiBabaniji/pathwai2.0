export type {
  ClientPortalWidget,
  ClientPortalWidgetPayload,
  ClientPortalWidgetType,
  PortalDocumentKind,
  PortalDocumentRender,
  PortalStage,
  WidgetMode,
  WidgetPlacement,
} from "@/components/portal/widgets/types";

export type EngagementStatus = "Live" | "Review needed" | "Draft" | "Published" | "Stale";
export type ServiceType = "Client Delivery" | "Fundraising" | "Advisory" | "Reporting";
export type EvidenceState = "new" | "reviewed" | "linked";
export type WorkspaceSectionType =
  | "overview"
  | "mutual_action_plan"
  | "recommended_plan"
  | "proof"
  | "pricing"
  | "stakeholders"
  | "resources"
  | "contact";

export type EvidenceItem = {
  id: string;
  sourceType: "email" | "meeting" | "slack" | "discord" | "document";
  label: string;
  excerpt: string;
  state: EvidenceState;
  linkedTo: string;
  createdAt: string;
};

export type Engagement = {
  id: string;
  title: string;
  client: string;
  clientLogoUrl?: string;
  service: ServiceType;
  advisor: string;
  intakeSummary: string;
  narrative: string;
  status: EngagementStatus;
  updated: string;
  portalStage: import("@/components/portal/widgets/types").PortalStage;
  paymentState: "not_requested" | "pending" | "paid";
  renderPills: string[];
  latestChanges: string[];
  reviewState: string;
  publishState: string;
  evidenceItems: EvidenceItem[];
};

export type PreviewRoom = {
  key: string;
  label: string;
  visibility?: string;
  blocks: Array<{
    id: string;
    title?: string;
    previewText?: string;
    content?: string;
    featured?: boolean;
  }>;
};

export type StageDefinition = {
  stage: import("@/components/portal/widgets/types").PortalStage;
  label: string;
  defaultWidgets: import("@/components/portal/widgets/types").ClientPortalWidgetType[];
  requiredWidgets: import("@/components/portal/widgets/types").ClientPortalWidgetType[];
  optionalWidgets: import("@/components/portal/widgets/types").ClientPortalWidgetType[];
  nextStage: import("@/components/portal/widgets/types").PortalStage | null;
};

export type WorkspaceSectionDefinition = {
  type: WorkspaceSectionType;
  label: string;
  allowedWidgets: import("@/components/portal/widgets/types").ClientPortalWidgetType[];
  required?: boolean;
  hiddenByDefault?: boolean;
};

export type StageWorkspaceDefinition = {
  stage: import("@/components/portal/widgets/types").PortalStage;
  sections: WorkspaceSectionDefinition[];
};

export type SectionAIGenerationDefinition = {
  label: string;
  objective: string;
  outputs: string[];
};
