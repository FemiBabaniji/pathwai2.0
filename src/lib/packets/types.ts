export type PacketViewerRole =
  | "client"
  | "founder"
  | "mentor"
  | "investor"
  | "operator"
  | "admin";

export type DataPacketStatus = "draft" | "review" | "published";
export type DataPacketVisibility = "internal" | "client_visible";
export type WidgetVisibility = "internal" | "client_visible" | "operator_only";
export type WidgetBindingMode = "direct" | "derived" | "manual" | "hybrid";

export type PacketViewer = {
  role: PacketViewerRole;
  permissions?: string[];
};

export type DataPacket = {
  id: string;
  engagementId: string;
  packetType: "founder_portfolio" | "property_owner" | "client_room";
  schemaVersion: string;
  version: number;
  status: DataPacketStatus;
  visibility: DataPacketVisibility;
  data: {
    visible: Record<string, unknown>;
    internal: Record<string, unknown>;
    system: Record<string, unknown>;
  };
  meta: {
    createdAt: string;
    updatedAt: string;
    sourceSummary: string[];
    completeness: {
      score: number;
      label: string;
      missingFields: string[];
    };
  };
};

export type WidgetBinding = {
  mode: WidgetBindingMode;
  paths: string[];
  resolver?: string;
};

export type WidgetContract = {
  type: string;
  requiredFields: string[];
  optionalFields: string[];
  emits: string[];
  editableFields: string[];
};

export type WidgetInstance = {
  id: string;
  packetId: string;
  widgetType: string;
  shellRegion: string;
  orderIndex: number;
  binding: WidgetBinding;
  visibility: WidgetVisibility;
  editable: boolean;
  settings?: Record<string, unknown>;
};
