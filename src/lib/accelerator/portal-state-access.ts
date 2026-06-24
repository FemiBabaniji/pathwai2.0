import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import {
  buildLoadedAcceleratorTemplateFromPublishedSnapshot,
  parseAcceleratorPublishedSnapshot,
} from "@/lib/accelerator/published-snapshot";
import { buildAcceleratorPresentation } from "@/lib/accelerator/projection/build-presentation";
import { buildPortfolioConflictMarkers } from "@/lib/accelerator/portfolio/conflicts";
import {
  type PortfolioStoredState,
} from "@/lib/accelerator/portfolio/provenance";
import {
  projectAcceleratorDataPackForViewer,
  projectPortfolioStoredStateForViewer,
  resolveAcceleratorPortfolioViewer,
} from "@/lib/accelerator/portfolio/viewer-state";
import {
  asRecord,
  buildViewerForStoredState,
  extractGatedCanonicalValuesFromDataPack,
  hasOwnEntries,
  readPortalStateGatedMap,
  type AcceleratorPortalStateViewer,
  redactGatedValuesFromDataPack,
} from "./portal-state-access-helpers";

export type { AcceleratorPortalStateViewer } from "./portal-state-access-helpers";
export { readPortalStateGatedMap } from "./portal-state-access-helpers";

function withConflictMarkers(args: {
  dataPack: AcceleratorDataPack;
  portfolioState?: PortfolioStoredState | null;
}) {
  const conflictMarkers = args.portfolioState
    ? buildPortfolioConflictMarkers({ storedState: args.portfolioState })
    : args.dataPack.conflictMarkers ?? [];

  if (conflictMarkers.length === 0) {
    const rest = { ...args.dataPack } as Partial<AcceleratorDataPack>;
    delete rest.conflictMarkers;
    return rest as AcceleratorDataPack;
  }

  return {
    ...args.dataPack,
    conflictMarkers,
  } satisfies AcceleratorDataPack;
}

function rebuildAcceleratorSnapshot(args: {
  rawState: Record<string, unknown>;
  dataPack: AcceleratorDataPack;
  portfolioState?: PortfolioStoredState | null;
}) {
  const parsed = parseAcceleratorPublishedSnapshot(args.rawState);
  if (!parsed || parsed.runtimeFamily !== "accelerator") {
    return args.rawState;
  }

  const template = buildLoadedAcceleratorTemplateFromPublishedSnapshot(parsed);
  const nextPortfolioState = args.portfolioState ?? parsed.portalLedger ?? parsed.portfolioState ?? null;
  const nextDataPack = withConflictMarkers({
    dataPack: args.dataPack,
    portfolioState: nextPortfolioState,
  });

  return {
    ...args.rawState,
    acceleratorDataPack: nextDataPack,
    portalDataPack: nextDataPack,
    acceleratorPresentation: buildAcceleratorPresentation({
      template,
      dataPack: nextDataPack,
    }),
    portfolioState: nextPortfolioState,
    portalLedger: nextPortfolioState,
  } satisfies Record<string, unknown>;
}

export function splitAcceleratorPortalStateForStorage(portalState: unknown) {
  const rawState = asRecord(portalState);
  if (!rawState) {
    return {
      portalState,
      portalStateGated: {},
    };
  }

  const parsed = parseAcceleratorPublishedSnapshot(rawState);
  if (!parsed || parsed.runtimeFamily !== "accelerator") {
    return {
      portalState: rawState,
      portalStateGated: {},
    };
  }

  return {
    portalState: rebuildAcceleratorSnapshot({
      rawState,
      dataPack: redactGatedValuesFromDataPack(parsed.acceleratorDataPack),
      portfolioState: parsed.portalLedger ?? parsed.portfolioState ?? null,
    }),
    portalStateGated: extractGatedCanonicalValuesFromDataPack(parsed.acceleratorDataPack),
  };
}

export function loadPortalStateForViewer(args: {
  portalState?: unknown;
  portalStateGated?: unknown;
  viewer?: AcceleratorPortalStateViewer | null;
}) {
  const rawState = asRecord(args.portalState);
  if (!rawState) {
    return args.portalState ?? null;
  }

  const parsed = parseAcceleratorPublishedSnapshot(rawState);
  if (!parsed || parsed.runtimeFamily !== "accelerator") {
    return rawState;
  }

  const legacyGatedValues = extractGatedCanonicalValuesFromDataPack(parsed.acceleratorDataPack);
  const storedGatedValues = readPortalStateGatedMap(args.portalStateGated);
  const effectiveGatedValues = hasOwnEntries(storedGatedValues)
    ? storedGatedValues
    : legacyGatedValues;
  const viewer = resolveAcceleratorPortfolioViewer({
    viewer: buildViewerForStoredState(args.viewer),
    actorClass: args.viewer?.actorClass ?? null,
  });
  const filteredPortfolioState = projectPortfolioStoredStateForViewer({
    storedState: parsed.portalLedger ?? parsed.portfolioState ?? null,
    viewer,
  });
  const { dataPack } = projectAcceleratorDataPackForViewer({
    dataPack: parsed.acceleratorDataPack,
    gatedCanonicalValues: effectiveGatedValues,
    viewer,
  });

  return rebuildAcceleratorSnapshot({
    rawState,
    dataPack,
    portfolioState: filteredPortfolioState,
  });
}
