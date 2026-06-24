import type { ResultsExportProvider, ResultsExportRuntimeConfig } from "@/lib/documents/provider-runtime-types";
import type {
  AcceleratorResultsExportDocumentType,
  AcceleratorResultsExportSourceView,
} from "@/lib/accelerator/results-export/types";

export type ResultsExportCandidate = {
  id: string;
  label: string;
  meta: string;
  orderKey: string;
};

export const RESULTS_EXPORT_DOCUMENT_LABEL = "BFN one-page flyer PDF";
export const RESULTS_EXPORT_DOCUMENT_TYPE: AcceleratorResultsExportDocumentType = "founder_one_pager_pdf";

export function readResultsExportProviderLabel(provider: ResultsExportProvider) {
  return provider === "claude" ? "Claude" : "Manus";
}

export function readResultsExportDefaultProvider(config: ResultsExportRuntimeConfig) {
  return config.defaultProvider;
}

export function buildResultsExportPayload(args: {
  portalIds: readonly string[];
  provider: ResultsExportProvider;
  sourceView: AcceleratorResultsExportSourceView;
  tenantSlug: string;
}) {
  return {
    tenantSlug: args.tenantSlug,
    provider: args.provider,
    documentType: RESULTS_EXPORT_DOCUMENT_TYPE,
    portalIds: args.portalIds,
    sourceView: args.sourceView,
  };
}
