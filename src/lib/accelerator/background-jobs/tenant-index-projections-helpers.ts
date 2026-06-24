import type {
  TenantPortfolioIndexFieldKey,
  TenantPortfolioIndexFieldSource,
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";

export type TenantIndexProjectionRow = {
  tenant_id: string;
  tenant_slug: string;
  tenant_name: string;
  tenant_hostname?: string | null;
  source?: TenantPortfolioIndex["source"] | null;
  record_count?: number | null;
  projection_json?: unknown;
  projection_json_light?: unknown;
  generated_at?: string | null;
  refreshed_at?: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function readRawDataPack(value: unknown): TenantPortfolioIndexRecord["rawDataPack"] {
  if (value === null) return null;
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  return value as TenantPortfolioIndexRecord["rawDataPack"];
}

function normalizeFieldSource(value: unknown): TenantPortfolioIndexFieldSource | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const path = readString(record.path);
  const source = readString(record.source);
  if (!path || !source) {
    return null;
  }

  return {
    path,
    source: source as TenantPortfolioIndexFieldSource["source"],
    updatedAt: readString(record.updatedAt),
    confidence: typeof record.confidence === "number" ? record.confidence : null,
  };
}

function normalizeFieldSources(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  const fieldSources: Partial<Record<TenantPortfolioIndexFieldKey, TenantPortfolioIndexFieldSource>> = {};

  for (const [fieldKey, fieldValue] of Object.entries(record)) {
    const normalized = normalizeFieldSource(fieldValue);
    if (!normalized) continue;
    fieldSources[fieldKey as TenantPortfolioIndexFieldKey] = normalized;
  }

  return Object.keys(fieldSources).length > 0 ? fieldSources : undefined;
}

function normalizeTenantPortfolioIndexRecord(value: unknown): TenantPortfolioIndexRecord | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const tenantId = readString(record.tenantId);
  const portalId = readString(record.portalId);
  const portalSlug = readString(record.portalSlug);
  const startupName = readString(record.startupName);

  if (!tenantId || !portalId || !portalSlug || !startupName) {
    return null;
  }

  return {
    tenantId,
    portalId,
    portalSlug,
    packetId: readString(record.packetId),
    ...("portalSource" in record
      ? {
          portalSource: readString(record.portalSource),
        }
      : {}),
    founderName: readString(record.founderName),
    founderEmail: readString(record.founderEmail),
    founderRole: readString(record.founderRole),
    founderLocation: readString(record.founderLocation),
    founderBio: readString(record.founderBio),
    startupName,
    headline: readString(record.headline),
    stage: readString(record.stage),
    revenueStatus: readString(record.revenueStatus),
    industries: readStringArray(record.industries),
    cohort: readString(record.cohort),
    openTo: readStringArray(record.openTo),
    supportAreas: readStringArray(record.supportAreas),
    supportQuestions: readStringArray(record.supportQuestions),
    mentorExpertise: readStringArray(record.mentorExpertise),
    expertiseOffered: readStringArray(record.expertiseOffered),
    peerTopics: readStringArray(record.peerTopics),
    strengths: readStringArray(record.strengths),
    growthAreas: readStringArray(record.growthAreas),
    goals: readStringArray(record.goals),
    qualitiesSought: readStringArray(record.qualitiesSought),
    currentTools: readStringArray(record.currentTools),
    links: Array.isArray(record.links)
      ? record.links
          .map((entry) => {
            if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
            const link = entry as Record<string, unknown>;
            const label = readString(link.label);
            const href = readString(link.href);
            const kind = readString(link.kind);
            if (!label || !href) return null;
            if (kind !== "founder" && kind !== "website" && kind !== "demo" && kind !== "schedule" && kind !== "link") {
              return null;
            }

            return {
              label,
              href,
              kind,
            };
          })
          .filter((entry): entry is TenantPortfolioIndexRecord["links"][number] => Boolean(entry))
      : [],
    readinessScore: typeof record.readinessScore === "number" ? record.readinessScore : null,
    readinessLabel: readString(record.readinessLabel),
    founderClaimed: Boolean(record.founderClaimed),
    status: record.status === "draft" || record.status === "published" || record.status === "stale" || record.status === "archived"
      ? record.status
      : "published",
    updatedAt: readString(record.updatedAt),
    publishedAt: readString(record.publishedAt),
    lastActivityAt: readString(record.lastActivityAt),
    fieldSources: normalizeFieldSources(record.fieldSources),
    rawDataPack: readRawDataPack(record.rawDataPack),
  };
}

function normalizeTenantPortfolioIndex(value: unknown): TenantPortfolioIndex | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const index = value as Record<string, unknown>;
  const tenant = index.tenant && typeof index.tenant === "object" && !Array.isArray(index.tenant)
    ? index.tenant as Record<string, unknown>
    : null;

  if (!tenant) return null;

  const tenantId = readString(tenant.id);
  const tenantSlug = readString(tenant.slug);
  const tenantName = readString(tenant.name);
  if (!tenantId || !tenantSlug || !tenantName) {
    return null;
  }

  const records = Array.isArray(index.records)
    ? index.records
        .map((record) => normalizeTenantPortfolioIndexRecord(record))
        .filter((record): record is TenantPortfolioIndexRecord => Boolean(record))
    : [];

  return {
    tenant: {
      id: tenantId,
      slug: tenantSlug,
      name: tenantName,
      hostname: readString(tenant.hostname),
    },
    generatedAt: readString(index.generatedAt),
    source: index.source === "controller_projection" ? "controller_projection" : "published_snapshot",
    records,
    recordCount: typeof index.recordCount === "number" ? index.recordCount : records.length,
  };
}

export function stripRawDataPackFromIndex(index: TenantPortfolioIndex): TenantPortfolioIndex {
  return {
    ...index,
    records: index.records.map((record) => (
      typeof record.rawDataPack === "undefined"
        ? record
        : {
            ...record,
            rawDataPack: undefined,
          }
    )),
  };
}

export function mapProjectionRow(args: {
  lightweight?: boolean;
  row: TenantIndexProjectionRow | null;
}): TenantPortfolioIndex | null {
  const { row } = args;
  if (!row) return null;
  const normalized = normalizeTenantPortfolioIndex(
    args.lightweight && typeof row.projection_json_light !== "undefined"
      ? row.projection_json_light
      : row.projection_json,
  );
  if (!normalized) return null;

  const source: TenantPortfolioIndex["source"] = row.source === "published_snapshot"
    ? "published_snapshot"
    : "controller_projection";
  const mapped: TenantPortfolioIndex = {
    ...normalized,
    source,
    generatedAt: readString(row.generated_at) ?? normalized.generatedAt ?? readString(row.refreshed_at),
    tenant: {
      ...normalized.tenant,
      id: row.tenant_id,
      slug: readString(row.tenant_slug) ?? normalized.tenant.slug,
      name: readString(row.tenant_name) ?? normalized.tenant.name,
      hostname: readString(row.tenant_hostname) ?? normalized.tenant.hostname,
    },
    recordCount: typeof row.record_count === "number" ? row.record_count : normalized.records.length,
  };

  return args.lightweight ? stripRawDataPackFromIndex(mapped) : mapped;
}

export function isMissingProjectionLightColumnError(error: unknown) {
  const message = readString((error as { message?: unknown } | null)?.message) ?? "";
  return message.includes("projection_json_light") && message.includes("does not exist");
}
