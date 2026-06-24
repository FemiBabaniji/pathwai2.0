import {
  isPortfolioFieldCurrentlyGated,
  type PortfolioStoredState,
} from "@/lib/accelerator/portfolio/provenance";
import {
  buildGatedRowFromProvenance,
  buildLatestGatedValueIndex,
  sortByNewestTimestamp,
  type AcceleratorFounderGatedFieldRow,
  type AcceleratorGatedFieldRow,
} from "./gated-fields-shared";

export {
  buildAcceleratorGatedFieldProvenanceId,
  parseAcceleratorGatedFieldProvenanceId,
  resolveStoredStateFromRow,
} from "./gated-fields-shared";

export function listActiveAcceleratorGatedFields(args: {
  portalId: string;
  portalName?: string | null;
  portalSlug?: string | null;
  storedState?: PortfolioStoredState | null;
}) {
  const storedState = args.storedState ?? null;
  if (!storedState) {
    return [] as AcceleratorGatedFieldRow[];
  }

  const latestValueIndex = buildLatestGatedValueIndex(storedState);
  const rows = Object.entries(storedState.provenance)
    .filter(([, provenance]) => isPortfolioFieldCurrentlyGated({ provenance }))
    .map(([canonicalPath, provenance]) => buildGatedRowFromProvenance({
      portalId: args.portalId,
      portalName: args.portalName ?? null,
      portalSlug: args.portalSlug ?? null,
      canonicalPath,
      provenance,
      valueSnapshot: latestValueIndex.get(canonicalPath) ?? null,
    }));

  return sortByNewestTimestamp(rows).sort((left, right) => (
    Date.parse(right.gatedAt ?? "") - Date.parse(left.gatedAt ?? "")
    || left.canonicalPath.localeCompare(right.canonicalPath)
  ));
}

export function listFounderVisibleAcceleratorGatedFields(args: {
  portalId: string;
  portalName?: string | null;
  portalSlug?: string | null;
  storedState?: PortfolioStoredState | null;
}) {
  const storedState = args.storedState ?? null;
  if (!storedState) {
    return [] as AcceleratorFounderGatedFieldRow[];
  }

  const latestValueIndex = buildLatestGatedValueIndex(storedState);
  const rows = Object.entries(storedState.provenance)
    .filter(([, provenance]) => isPortfolioFieldCurrentlyGated({ provenance }))
    .map(([canonicalPath, provenance]) => {
      const base = buildGatedRowFromProvenance({
        portalId: args.portalId,
        portalName: args.portalName ?? null,
        portalSlug: args.portalSlug ?? null,
        canonicalPath,
        provenance,
        valueSnapshot: latestValueIndex.get(canonicalPath) ?? null,
      });

      return {
        ...base,
        value: latestValueIndex.get(canonicalPath)?.value ?? null,
      } satisfies AcceleratorFounderGatedFieldRow;
    });

  return sortByNewestTimestamp(rows).sort((left, right) => (
    Date.parse(right.gatedAt ?? "") - Date.parse(left.gatedAt ?? "")
    || left.canonicalPath.localeCompare(right.canonicalPath)
  ));
}

export function sortTenantAcceleratorGatedFields(
  rows: readonly AcceleratorGatedFieldRow[],
) {
  return [...rows].sort((left, right) => (
    Date.parse(right.gatedAt ?? "") - Date.parse(left.gatedAt ?? "")
    || left.portalId.localeCompare(right.portalId)
    || left.canonicalPath.localeCompare(right.canonicalPath)
  ));
}
