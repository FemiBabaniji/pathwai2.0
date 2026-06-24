import type { AcceleratorWidgetSetKey } from "@/lib/accelerator/productization";
import type {
  AcceleratorPortfolioModuleDocument,
  AcceleratorPortfolioModuleSeed,
  AcceleratorPortfolioModuleVersioning,
  AcceleratorPortfolioModuleVisibility,
} from "./types";
import {
  ACCELERATOR_PORTFOLIO_MODULE_CONTRACT_SCHEMA_VERSION,
  ACCELERATOR_PORTFOLIO_MODULE_INPUT_SCHEMA_VERSION,
  ACCELERATOR_PORTFOLIO_MODULE_OUTPUT_SCHEMA_VERSION,
} from "./types";
import type { PortfolioWidgetId } from "../schema";

export function buildAcceleratorPortfolioModuleVersioning(seed: AcceleratorPortfolioModuleSeed) {
  return {
    templateVersion: seed.versioning.templateVersion,
    instanceVersion: seed.versioning.templateVersion,
    upgradeStrategy: seed.versioning.upgradeStrategy,
    breakingChangeStrategy: seed.versioning.breakingChangeStrategy,
    legacyCompatibilityKey: "legacy_widget_wiring_v1",
    contractSchemaVersion: ACCELERATOR_PORTFOLIO_MODULE_CONTRACT_SCHEMA_VERSION,
    inputSchemaVersion: ACCELERATOR_PORTFOLIO_MODULE_INPUT_SCHEMA_VERSION,
    outputSchemaVersion: ACCELERATOR_PORTFOLIO_MODULE_OUTPUT_SCHEMA_VERSION,
  } satisfies AcceleratorPortfolioModuleVersioning;
}

export function buildAcceleratorPortfolioModuleDocument(args: {
  versioning: AcceleratorPortfolioModuleVersioning;
  visibility: AcceleratorPortfolioModuleVisibility;
  widgetId: PortfolioWidgetId;
  widgetSetKey: AcceleratorWidgetSetKey;
}) {
  return {
    schemaVersion: ACCELERATOR_PORTFOLIO_MODULE_CONTRACT_SCHEMA_VERSION,
    widgetId: args.widgetId,
    widgetSetKey: args.widgetSetKey,
    instanceVersion: args.versioning.instanceVersion,
    upgradeStrategy: args.versioning.upgradeStrategy,
    visibility: {
      enabled: args.visibility.enabledByDefault,
      defaultVisibility: args.visibility.defaultVisibility,
      placementTargets: args.visibility.placementTargets,
    },
  } satisfies AcceleratorPortfolioModuleDocument;
}
