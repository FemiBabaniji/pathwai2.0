import {
  listPortfolioWidgetSystemRegistrations,
  type PortfolioWidgetSystemRegistration,
} from "@/lib/accelerator/portfolio/widget-system";
import { PACK_CACHE_TAGS } from "./cache-tags";
import { baseScopedSecurity, lifecycle, policyBinding, resourceBinding } from "./lifecycle";
import type { AcceleratorPrimitiveContract, WidgetSetInput } from "./types";

function widgetPrimitiveContract(registration: PortfolioWidgetSystemRegistration): AcceleratorPrimitiveContract {
  return {
    primitiveId: `accelerator.query.widget.${registration.id}`,
    description: `Project ${registration.name} from pack/module contracts without owning canonical data.`,
    kind: "query",
    reads: [
      ...registration.dataBindings.portalDataPackPaths,
      ...registration.dataBindings.tenantRecordPaths,
      ...registration.wiring.ledger.reads.map((store) => `ledger.${store}`),
    ],
    writes: [
      ...registration.dataBindings.publishedPaths,
      ...registration.dataBindings.controllerEditablePaths,
      ...registration.wiring.ledger.writes.map((store) => `ledger.${store}`),
    ],
    emits: registration.backend.emittedEvents,
    cacheTags: [PACK_CACHE_TAGS.widgetProjection, PACK_CACHE_TAGS.blockPocketIndex],
    surfaces: registration.backend.supportsAiEnrichment
      ? ["portal", "operator", "ai", "mcp"]
      : ["portal", "operator"],
    security: baseScopedSecurity(),
    lifecycle: lifecycle({
      inputSchema: `accelerator.query.widget.${registration.id}.input`,
      outputSchema: `accelerator.query.widget.${registration.id}.output`,
      eventPrefix: `widget.${registration.id}`,
      consistency: "derived_read",
      compensationPolicy: "none",
      maxAttempts: 1,
      retryableErrorClasses: [],
    }),
    resourceBindings: [
      resourceBinding("resource.pack_store", ["read"]),
      resourceBinding("resource.block_stream_store", ["read"], false),
      resourceBinding("resource.next_data_cache", ["read"], false),
    ],
    policyBinding: policyBinding({
      permissionClass: `accelerator.widget.${registration.id}.read`,
      mutationPolicy: "none",
    }),
  };
}

export function listAcceleratorWidgetPrimitiveContracts(widgetSet?: WidgetSetInput) {
  return listPortfolioWidgetSystemRegistrations(widgetSet).map(widgetPrimitiveContract);
}
