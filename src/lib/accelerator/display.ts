import { readMeaningfulString } from "@/lib/accelerator/intake/quality";

const GENERIC_STARTUP_LABELS = new Set([
  "company",
  "founder portfolio",
  "portfolio",
  "startup",
  "venture",
  "venture profile",
]);

function normalizeLabel(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function readFounderDisplayString(value: unknown) {
  return readMeaningfulString(value);
}

export function isGenericStartupDisplayLabel(value: unknown) {
  const label = readFounderDisplayString(value);
  if (!label) return false;
  return GENERIC_STARTUP_LABELS.has(normalizeLabel(label));
}

export function pickStartupDisplayName(value: unknown) {
  const label = readFounderDisplayString(value);
  if (!label || isGenericStartupDisplayLabel(label)) {
    return null;
  }
  return label;
}

export function pickPortalBannerName(args: {
  founderName?: unknown;
  portalName?: unknown;
  startupName?: unknown;
}) {
  return pickStartupDisplayName(args.startupName)
    ?? readFounderDisplayString(args.founderName)
    ?? readFounderDisplayString(args.portalName)
    ?? "Founder portal";
}
