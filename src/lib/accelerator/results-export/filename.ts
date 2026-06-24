import type { AcceleratorResultsExportDocumentType } from "./types";

export function buildAcceleratorResultsExportFilename(args: {
  generatedAt: string;
  tenantSlug: string;
  documentType: AcceleratorResultsExportDocumentType;
}) {
  const date = new Date(args.generatedAt);
  const dateLabel = Number.isNaN(date.getTime())
    ? "export"
    : date.toISOString().slice(0, 10);
  const documentLabel = args.documentType === "founder_one_pager_pdf"
    ? "bfn-founder-flyer"
    : "results-export";

  return `${args.tenantSlug}-${documentLabel}-${dateLabel}.pdf`;
}
