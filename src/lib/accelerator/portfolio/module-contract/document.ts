import {
  resolveAcceleratorWidgetSetInput,
  type AcceleratorWidgetSet,
  type AcceleratorWidgetSetEntry,
  type AcceleratorWidgetSetKey,
} from "@/lib/accelerator/productization";
import type { PortfolioWidgetId } from "../schema";
import { DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY } from "../module-library";
import { getPortfolioWidgetSystemRegistration } from "../widget-system";
import { getAcceleratorPortfolioModuleSeed } from "./seeds";
import type {
  AcceleratorPortfolioModuleDocument,
  AcceleratorPortfolioModuleSeed,
  LegacyAcceleratorPortfolioModuleDocument,
} from "./types";
import { buildAcceleratorPortfolioModuleVisibility } from "./visibility";
import { buildAcceleratorPortfolioModuleDocument, buildAcceleratorPortfolioModuleVersioning } from "./versioning";

type PortfolioWidgetSetInput = AcceleratorWidgetSetKey | AcceleratorWidgetSet;

function resolveWidgetSet(widgetSet: PortfolioWidgetSetInput) {
  return resolveAcceleratorWidgetSetInput(widgetSet)
    ?? resolveAcceleratorWidgetSetInput(DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY);
}

function findWidgetSetEntry(widgetId: PortfolioWidgetId, widgetSet: PortfolioWidgetSetInput) {
  return resolveWidgetSet(widgetSet)?.widgets.find((widget) => widget.widgetId === widgetId) ?? null;
}

function buildDocumentDefaults(
  widgetId: PortfolioWidgetId,
  widgetSetKey: AcceleratorWidgetSetKey,
  seed: AcceleratorPortfolioModuleSeed,
  entry: AcceleratorWidgetSetEntry,
) {
  const versioning = buildAcceleratorPortfolioModuleVersioning(seed);
  const visibility = buildAcceleratorPortfolioModuleVisibility(entry, seed);

  return buildAcceleratorPortfolioModuleDocument({
    widgetId,
    widgetSetKey,
    versioning,
    visibility,
  });
}

function withLegacyOverrides(
  document: AcceleratorPortfolioModuleDocument,
  legacy: LegacyAcceleratorPortfolioModuleDocument,
) {
  return {
    ...document,
    instanceVersion: legacy.instanceVersion ?? document.instanceVersion,
    upgradeStrategy: legacy.upgradeStrategy ?? document.upgradeStrategy,
    visibility: {
      ...document.visibility,
      ...(legacy.visibility ?? {}),
      enabled: legacy.enabled ?? legacy.visibility?.enabled ?? document.visibility.enabled,
    },
  } satisfies AcceleratorPortfolioModuleDocument;
}

export function upgradeLegacyAcceleratorPortfolioModuleDocument(
  legacy: LegacyAcceleratorPortfolioModuleDocument,
  widgetSet: PortfolioWidgetSetInput = DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY,
) {
  const registration = getPortfolioWidgetSystemRegistration(legacy.widgetId);
  const seed = getAcceleratorPortfolioModuleSeed(legacy.widgetId);
  const resolvedWidgetSet = resolveWidgetSet(legacy.widgetSetKey ?? widgetSet);
  const resolvedWidgetSetKey = resolvedWidgetSet?.key ?? DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY;
  const entry = resolvedWidgetSet?.widgets.find((widget) => widget.widgetId === legacy.widgetId) ?? null;

  if (!registration || !seed || !entry) {
    throw new Error(`Cannot upgrade module contract for ${legacy.widgetId}.`);
  }

  const defaults = buildDocumentDefaults(legacy.widgetId, resolvedWidgetSetKey, seed, entry);
  return withLegacyOverrides(defaults, legacy);
}

export function normalizeAcceleratorPortfolioModuleDocument(
  widgetId: PortfolioWidgetId,
  widgetSet: PortfolioWidgetSetInput = DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY,
) {
  const seed = getAcceleratorPortfolioModuleSeed(widgetId);
  const resolvedWidgetSet = resolveWidgetSet(widgetSet);
  const resolvedWidgetSetKey = resolvedWidgetSet?.key ?? DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY;
  const entry = resolvedWidgetSet?.widgets.find((widget) => widget.widgetId === widgetId) ?? null;

  if (!seed || !entry) {
    throw new Error(`Cannot normalize module contract for ${widgetId}.`);
  }

  return buildDocumentDefaults(widgetId, resolvedWidgetSetKey, seed, entry);
}
