import { isPortalVertical, type PortalVertical } from "./types";

type ResolutionSource = "portalSnapshot" | "templateMetadata" | "tenantMetadata" | "none";

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function extractCandidateVertical(value: unknown): { value: string; path: string } | null {
  const record = asRecord(value);
  if (!record) {
    return null;
  }

  if (typeof record.portalVertical === "string") {
    return { value: record.portalVertical, path: "portalVertical" };
  }

  if (typeof record.vertical === "string") {
    return { value: record.vertical, path: "vertical" };
  }

  const metadata = asRecord(record.metadata);
  if (metadata && typeof metadata.vertical === "string") {
    return { value: metadata.vertical, path: "metadata.vertical" };
  }

  return null;
}

function resolveExplicitPortalVertical(
  value: unknown,
  source: Exclude<ResolutionSource, "none">,
): { vertical: PortalVertical; source: ResolutionSource } | null {
  const candidate = extractCandidateVertical(value);
  if (!candidate) {
    return null;
  }

  if (!isPortalVertical(candidate.value)) {
    throw new Error(`Unknown portal vertical "${candidate.value}" at ${source}.${candidate.path}`);
  }

  return {
    vertical: candidate.value,
    source,
  };
}

export function resolvePortalVertical(args: {
  portalSnapshot?: unknown;
  templateMetadata?: unknown;
  tenantMetadata?: unknown;
}): { vertical: PortalVertical | null; source: ResolutionSource } {
  const portalSnapshotMatch = resolveExplicitPortalVertical(args.portalSnapshot, "portalSnapshot");
  if (portalSnapshotMatch) {
    return portalSnapshotMatch;
  }

  const templateMetadataMatch = resolveExplicitPortalVertical(args.templateMetadata, "templateMetadata");
  if (templateMetadataMatch) {
    return templateMetadataMatch;
  }

  const tenantMetadataMatch = resolveExplicitPortalVertical(args.tenantMetadata, "tenantMetadata");
  if (tenantMetadataMatch) {
    return tenantMetadataMatch;
  }

  return {
    vertical: null,
    source: "none",
  };
}
