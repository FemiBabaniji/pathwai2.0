import { defaultFounderOpenToDescription } from "@/lib/accelerator/open-to";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";

export type OpenToCardFallbackRow = {
  label: string;
  sourceLabel?: string | null;
  value: string;
};

export type OpenToCardPrimitiveData = {
  description: string;
  id: string;
  label: string;
  sourceLabel: string | null;
};

function normalizeLabel(value: string) {
  return value.trim().toLowerCase();
}

export function parseOpenToCardLabels(value: string) {
  return value
    .split(/\n+/g)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function serializeOpenToCardLabels(values: readonly string[]) {
  return values
    .map((entry) => entry.trim())
    .filter(Boolean)
    .join("\n");
}

export function buildOpenToCardDescription(
  label: string,
  fallbackRow?: OpenToCardFallbackRow,
) {
  const trimmedLabel = label.trim();
  if (!trimmedLabel) {
    return "Open to aligned introductions and collaborative conversations.";
  }

  if (fallbackRow && normalizeLabel(fallbackRow.label) === normalizeLabel(trimmedLabel)) {
    return fallbackRow.value;
  }

  return defaultFounderOpenToDescription(trimmedLabel);
}

export function buildOpenToCardPrimitivesFromRows(rows: readonly OpenToCardFallbackRow[]) {
  return rows.map((row, index) => ({
    description: row.value,
    id: `open-to-${index}`,
    label: row.label,
    sourceLabel: row.sourceLabel ?? null,
  })) satisfies OpenToCardPrimitiveData[];
}

export function buildOpenToCardPrimitivesFromLabels(args: {
  fallbackRows?: readonly OpenToCardFallbackRow[];
  labels: readonly string[];
}) {
  return args.labels.map((label, index) => {
    const fallbackRow = args.fallbackRows?.[index];
    const labelMatchesFallback = fallbackRow
      ? normalizeLabel(fallbackRow.label) === normalizeLabel(label)
      : false;

    return {
      description: buildOpenToCardDescription(label, fallbackRow),
      id: `open-to-${index}`,
      label,
      sourceLabel: labelMatchesFallback ? (fallbackRow?.sourceLabel ?? null) : "Founder edit",
    };
  }) satisfies OpenToCardPrimitiveData[];
}

export function buildOpenToCardPrimitivesFromValue(args: {
  fallbackRows?: readonly OpenToCardFallbackRow[];
  value: string | null;
}) {
  if (args.value == null) {
    return buildOpenToCardPrimitivesFromRows(args.fallbackRows ?? []);
  }

  const labels = parseOpenToCardLabels(args.value);
  if (labels.length === 0) {
    return [];
  }

  return buildOpenToCardPrimitivesFromLabels({
    fallbackRows: args.fallbackRows,
    labels,
  });
}

export function buildOpenToCardPrimitivesFromDataPack(
  dataPack: Pick<AcceleratorDataPack, "networking">,
) {
  return buildOpenToCardPrimitivesFromLabels({
    labels: dataPack.networking.openTo,
  });
}
