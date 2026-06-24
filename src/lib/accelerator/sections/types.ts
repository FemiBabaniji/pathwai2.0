import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import type {
  AcceleratorDocumentAccessPolicy,
  AcceleratorDocumentContentOrigin,
  AcceleratorDocumentPortalGroup,
  AcceleratorDocumentRetentionPolicy,
  AcceleratorDocumentScanStatus,
  AcceleratorDocumentSensitivity,
} from "@/lib/accelerator/document-metadata";
import type { AcceleratorPortalBlockStreamPacket } from "@/lib/accelerator/portal-block-stream";

export type AcceleratorSectionKind =
  | "hero"
  | "content_band"
  | "metrics_grid"
  | "insight_stack"
  | "tag_groups"
  | "team_grid"
  | "resource_shelf";

export type AcceleratorSectionLayout = "feature" | "stack" | "two-column" | "grid";

export type AcceleratorTemplateSection = {
  id: string;
  kind: AcceleratorSectionKind;
  title?: string;
  eyebrow?: string;
  layout?: AcceleratorSectionLayout;
  fieldKeys: string[];
};

export type AcceleratorMetricCard = {
  label: string;
  value: string;
  context?: string | null;
};

export type AcceleratorTeamCard = {
  name: string;
  role: string;
  bio?: string | null;
  location?: string | null;
  link?: string | null;
};

export type AcceleratorResourceCard = {
  label: string;
  description?: string | null;
  href?: string | null;
  thumbnailUrl?: string | null;
  storagePath?: string | null;
  thumbnailStoragePath?: string | null;
  kind: "deck" | "document" | "resource" | "link";
  documentClassification?: FounderDocumentClassification | null;
  portalGroup?: AcceleratorDocumentPortalGroup | null;
  contentOrigin?: AcceleratorDocumentContentOrigin | null;
  uploadedAt?: string | null;
  actorType?: string | null;
  contentType?: string | null;
  sensitivity?: AcceleratorDocumentSensitivity | null;
  scanStatus?: AcceleratorDocumentScanStatus | null;
  retentionPolicy?: AcceleratorDocumentRetentionPolicy | null;
  retentionExpiresAt?: string | null;
  quarantinedAt?: string | null;
  accessPolicy?: AcceleratorDocumentAccessPolicy | null;
  portalBlockStreamVersion?: number | null;
  portalBlockStream?: AcceleratorPortalBlockStreamPacket | null;
};

export type AcceleratorInsightCard = {
  title: string;
  body: string;
};

export type AcceleratorTagGroup = {
  title: string;
  description?: string | null;
  tags: string[];
};

export type AcceleratorRenderableSection =
  | {
      id: string;
      kind: "hero";
      eyebrow?: string;
      title: string;
      subtitle?: string | null;
      summary?: string | null;
      badges?: string[];
      callouts?: Array<{ label: string; value: string }>;
    }
  | {
      id: string;
      kind: "content_band";
      title: string;
      eyebrow?: string;
      paragraphs: string[];
      highlights?: string[];
    }
  | {
      id: string;
      kind: "metrics_grid";
      title: string;
      eyebrow?: string;
      metrics: AcceleratorMetricCard[];
    }
  | {
      id: string;
      kind: "insight_stack";
      title: string;
      eyebrow?: string;
      insights: AcceleratorInsightCard[];
    }
  | {
      id: string;
      kind: "tag_groups";
      title: string;
      eyebrow?: string;
      groups: AcceleratorTagGroup[];
    }
  | {
      id: string;
      kind: "team_grid";
      title: string;
      eyebrow?: string;
      members: AcceleratorTeamCard[];
    }
  | {
      id: string;
      kind: "resource_shelf";
      title: string;
      eyebrow?: string;
      resources: AcceleratorResourceCard[];
    };

