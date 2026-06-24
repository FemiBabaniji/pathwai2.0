import type { PortfolioWidgetSystemRegistration } from "../widget-system";
import type { AcceleratorPortfolioModuleProvenance, AcceleratorPortfolioModuleSeed } from "./types";

function mergeLedgerStores(registration: PortfolioWidgetSystemRegistration) {
  return Array.from(new Set([
    ...registration.wiring.ledger.reads,
    ...registration.wiring.ledger.writes,
  ]));
}

export function buildAcceleratorPortfolioModuleProvenance(
  registration: PortfolioWidgetSystemRegistration,
  seed: AcceleratorPortfolioModuleSeed,
) {
  return {
    note: seed.provenance.note,
    trackedSources: seed.provenance.trackedSources,
    ledgerStores: mergeLedgerStores(registration),
    tracksFreshness: seed.freshness.staleAfterDays !== null,
  } satisfies AcceleratorPortfolioModuleProvenance;
}
