import type { DocumentTemplate } from "../types";
import { buildAcceleratorFounderOnePagerBundle } from "@/lib/accelerator/results-export/bundle";
import type { AcceleratorResultsExportTemplatePayload } from "@/lib/accelerator/results-export/types";

export const acceleratorFounderOnePagerTemplate: DocumentTemplate<AcceleratorResultsExportTemplatePayload> = {
  id: "accelerator-founder-one-pager",
  version: "v1",
  defaultProvider: "claude",
  bundle(payload) {
    return buildAcceleratorFounderOnePagerBundle(payload);
  },
};
