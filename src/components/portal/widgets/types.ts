export type PortalStage =
  | "intake"
  | "discovery"
  | "proposal"
  | "payment_pending"
  | "active_plan"
  | "ongoing_review";

export type ClientPortalWidgetType =
  | "welcome"
  | "intake_snapshot"
  | "discovery_summary"
  | "priorities"
  | "proposal_summary"
  | "payment_status"
  | "agreement_signature"
  | "progress_status"
  | "next_steps"
  | "communication_summary"
  | "documents"
  | "document_gallery"
  | "resource_library"
  | "contact"
  | "site_preview";

export type WidgetMode = "bound" | "hybrid" | "manual";
export type WidgetPlacement = "full" | "half";
export type PortalDocumentKind = "contract" | "google_doc" | "ppt";

export type PortalDocumentRender = {
  id: string;
  kind: PortalDocumentKind;
  title: string;
  template: string;
  status: string;
  summary: string;
  actionLabel: string;
};

export type ClientPortalWidgetPayload = Record<string, unknown>;

export type ClientPortalWidget = {
  id: string;
  type: ClientPortalWidgetType;
  title: string;
  mode: WidgetMode;
  width: WidgetPlacement;
  visibleInStages: readonly PortalStage[];
  draftPayload: ClientPortalWidgetPayload;
  hasPendingAIUpdate?: boolean;
  publishedPayload: ClientPortalWidgetPayload;
};
