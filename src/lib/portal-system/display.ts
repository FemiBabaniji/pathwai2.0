function readMeaningfulString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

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

export function readPortalDisplayString(value: unknown) {
  return readMeaningfulString(value);
}

export function isGenericWorkspaceDisplayLabel(value: unknown) {
  const label = readPortalDisplayString(value);
  if (!label) return false;
  return GENERIC_STARTUP_LABELS.has(normalizeLabel(label));
}

export function pickWorkspaceSubjectDisplayName(value: unknown) {
  const label = readPortalDisplayString(value);
  if (!label || isGenericWorkspaceDisplayLabel(label)) {
    return null;
  }
  return label;
}

export function pickPortalBannerName(args: {
  founderName?: unknown;
  portalName?: unknown;
  startupName?: unknown;
}) {
  return pickWorkspaceSubjectDisplayName(args.startupName)
    ?? readPortalDisplayString(args.founderName)
    ?? readPortalDisplayString(args.portalName)
    ?? "Founder portal";
}
