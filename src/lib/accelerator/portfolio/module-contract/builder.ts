import {
  resolveAcceleratorWidgetSetInput,
  type AcceleratorWidgetSet,
  type AcceleratorWidgetSetKey,
} from "@/lib/accelerator/productization";
import { getAcceleratorPortfolioModuleBehavior } from "../module-behavior";
import { DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY } from "../module-library";
import type { PortfolioWidgetId } from "../schema";
import { getPortfolioWidgetSystemRegistration } from "../widget-system";
import { buildAcceleratorPortfolioFounderRequirements, buildAcceleratorPortfolioModuleInputs, buildAcceleratorPortfolioModuleOutputs } from "./bindings";
import { normalizeAcceleratorPortfolioModuleDocument } from "./document";
import { buildAcceleratorPortfolioModuleEditRules } from "./edit-rules";
import { buildAcceleratorPortfolioModuleProvenance } from "./provenance";
import { getAcceleratorPortfolioModuleSeed } from "./seeds";
import { buildAcceleratorPortfolioModuleStates } from "./states";
import { buildAcceleratorPortfolioModuleSurfaces } from "./surfaces";
import type { AcceleratorPortfolioModuleContract } from "./types";
import { buildAcceleratorPortfolioModuleVisibility } from "./visibility";
import { validateAcceleratorPortfolioModuleContract } from "./validation";
import { buildAcceleratorPortfolioModuleVersioning } from "./versioning";

type PortfolioWidgetSetInput = AcceleratorWidgetSetKey | AcceleratorWidgetSet;

function resolveWidgetSet(widgetSet: PortfolioWidgetSetInput) {
  return resolveAcceleratorWidgetSetInput(widgetSet)
    ?? resolveAcceleratorWidgetSetInput(DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY);
}

function buildContract(widgetId: PortfolioWidgetId, widgetSet: PortfolioWidgetSetInput) {
  const registration = getPortfolioWidgetSystemRegistration(widgetId);
  const behavior = getAcceleratorPortfolioModuleBehavior(widgetId);
  const seed = getAcceleratorPortfolioModuleSeed(widgetId);
  const resolvedWidgetSet = resolveWidgetSet(widgetSet);
  const entry = resolvedWidgetSet?.widgets.find((candidate) => candidate.widgetId === widgetId) ?? null;
  const resolvedWidgetSetKey = resolvedWidgetSet?.key ?? DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY;

  if (!seed || !entry) {
    throw new Error(`Module contract is not configured for ${widgetId}.`);
  }

  const founderRequirements = buildAcceleratorPortfolioFounderRequirements(seed);
  const contract = {
    registration,
    document: normalizeAcceleratorPortfolioModuleDocument(widgetId, resolvedWidgetSet ?? resolvedWidgetSetKey),
    identity: seed.identity,
    founderAsk: {
      requirements: founderRequirements,
    },
    io: {
      inputs: buildAcceleratorPortfolioModuleInputs(registration, seed),
      outputs: buildAcceleratorPortfolioModuleOutputs(registration),
    },
    editRules: buildAcceleratorPortfolioModuleEditRules(registration),
    states: buildAcceleratorPortfolioModuleStates(founderRequirements, seed.freshness),
    surfaces: buildAcceleratorPortfolioModuleSurfaces(registration, behavior, seed),
    visibility: buildAcceleratorPortfolioModuleVisibility(entry, seed),
    provenance: buildAcceleratorPortfolioModuleProvenance(registration, seed),
    versioning: buildAcceleratorPortfolioModuleVersioning(seed),
    validationIssues: [],
  } satisfies Omit<AcceleratorPortfolioModuleContract, "validationIssues"> & { validationIssues: string[] };

  return {
    ...contract,
    validationIssues: validateAcceleratorPortfolioModuleContract(contract),
  } satisfies AcceleratorPortfolioModuleContract;
}

export function getAcceleratorPortfolioModuleContract(
  widgetId: PortfolioWidgetId,
  widgetSet: PortfolioWidgetSetInput = DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY,
) {
  return buildContract(widgetId, widgetSet);
}

export function listAcceleratorPortfolioModuleContracts(
  widgetSet: PortfolioWidgetSetInput = DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY,
) {
  const resolvedWidgetSet = resolveWidgetSet(widgetSet);
  if (!resolvedWidgetSet) {
    return [];
  }

  return resolvedWidgetSet.widgets.map((widget) => buildContract(widget.widgetId as PortfolioWidgetId, resolvedWidgetSet));
}
