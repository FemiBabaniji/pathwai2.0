import type { PublishedFounderPortalRuntime } from "@/lib/public-runtime/contracts/published-runtime";

export type AcceleratorResultsExportDocumentType = "founder_one_pager_pdf";

export type AcceleratorResultsExportSourceView = "results" | "directory";

export type AcceleratorResultsExportMember = {
  portalId: string;
  memberSlug: string;
  founderName: string | null;
  startupName: string;
  runtime: PublishedFounderPortalRuntime<"accelerator">;
};

export type AcceleratorResultsExportTemplatePayload = {
  generatedAt: string;
  tenantId: string;
  tenantSlug: string;
  documentType: AcceleratorResultsExportDocumentType;
  members: readonly AcceleratorResultsExportMember[];
};

export type AcceleratorResultsExportSelectionMetadata = {
  documentType: AcceleratorResultsExportDocumentType;
  sourceView: AcceleratorResultsExportSourceView;
  members: Array<{
    portalId: string;
    label: string;
  }>;
};
