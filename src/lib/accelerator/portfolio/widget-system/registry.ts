import type {
  AcceleratorWidgetSet,
  AcceleratorWidgetSetKey,
} from "@/lib/accelerator/productization";
import {
  getPortfolioWidgetModuleDefinition,
  listPortfolioWidgetModuleDefinitions,
  type PortfolioWidgetModuleDefinition,
} from "../module-registry";
import type {
  PortfolioControllerStatus,
  PortfolioWidgetDefinition,
  PortfolioWidgetId,
} from "../schema";
import { getPortfolioWidgetDefinition } from "../widget-definitions";
import {
  getPortfolioWidgetSystemWiring,
  type PortfolioWidgetSystemWiring,
} from "./wiring";

export type PortfolioWidgetSystemRegistration = {
  id: PortfolioWidgetId;
  name: string;
  category: PortfolioWidgetModuleDefinition["category"];
  definition: PortfolioWidgetDefinition;
  module: PortfolioWidgetModuleDefinition;
  shell: PortfolioWidgetModuleDefinition["shell"];
  wiring: PortfolioWidgetSystemWiring;
  dataBindings: {
    intakeFields: readonly string[];
    tenantRecordPaths: readonly string[];
    portalDataPackPaths: readonly string[];
    portalPublishedPaths: readonly string[];
    canonicalPaths: readonly string[];
    acceleratorPaths: readonly string[];
    publishedPaths: readonly string[];
    draftKeys: readonly string[];
    controllerEditablePaths: readonly string[];
  };
  backend: {
    controllerStatus: PortfolioControllerStatus;
    supportsEditing: boolean;
    supportsAiEnrichment: boolean;
    emittedEvents: readonly string[];
  };
};

type PortfolioWidgetSetInput = AcceleratorWidgetSetKey | AcceleratorWidgetSet;

function buildPortfolioWidgetSystemRegistration(
  widgetId: PortfolioWidgetId,
): PortfolioWidgetSystemRegistration {
  const definition = getPortfolioWidgetDefinition(widgetId);
  const module = getPortfolioWidgetModuleDefinition(widgetId);
  const wiring = getPortfolioWidgetSystemWiring(widgetId);

  return {
    id: widgetId,
    name: module.name,
    category: module.category,
    definition,
    module,
    shell: module.shell,
    wiring,
    dataBindings: {
      intakeFields: definition.intakeFields,
      tenantRecordPaths: definition.tenantRecordPaths,
      portalDataPackPaths: definition.portalDataPackPaths,
      portalPublishedPaths: definition.portalPublishedPaths,
      canonicalPaths: definition.canonicalPaths,
      acceleratorPaths: definition.acceleratorPaths,
      publishedPaths: definition.publishedPaths,
      draftKeys: definition.draftKeys,
      controllerEditablePaths: definition.controllerEditablePaths,
    },
    backend: {
      controllerStatus: definition.controllerStatus,
      supportsEditing: definition.supportsEditing,
      supportsAiEnrichment: definition.supportsAiEnrichment,
      emittedEvents: definition.emittedEvents,
    },
  };
}

export function getPortfolioWidgetSystemRegistration(widgetId: PortfolioWidgetId) {
  return buildPortfolioWidgetSystemRegistration(widgetId);
}

export function listPortfolioWidgetSystemRegistrations(
  widgetSet?: PortfolioWidgetSetInput,
) {
  return listPortfolioWidgetModuleDefinitions(widgetSet).map((module) => (
    buildPortfolioWidgetSystemRegistration(module.id)
  ));
}
