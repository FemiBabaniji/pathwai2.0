export {
  buildLoadedAcceleratorTemplateFromPublishedSnapshot,
  isAcceleratorPublishedSnapshot as isPortalContractSnapshot,
  parseAcceleratorPublishedSnapshot as parsePortalContractSnapshot,
  type AcceleratorPublishedSnapshot,
  type AcceleratorPublishedTemplateSnapshot,
} from "@/lib/accelerator/published-snapshot";

export type {
  AcceleratorPublishedSnapshot as PortalContractSnapshot,
  AcceleratorPublishedTemplateSnapshot as PortalPublishedTemplateSnapshot,
} from "@/lib/accelerator/published-snapshot";
