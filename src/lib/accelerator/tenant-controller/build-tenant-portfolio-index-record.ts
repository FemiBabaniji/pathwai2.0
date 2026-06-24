import {
  parseAcceleratorPublishedSnapshot,
  type AcceleratorPublishedSnapshot,
} from "@/lib/accelerator/published-snapshot";
import type {
  TenantPortfolioIndex,
  TenantPortfolioIndexFieldSource,
  TenantPortfolioIndexRecord,
  TenantPortfolioIndexRecordStatus,
  TenantPortfolioIndexTenant,
} from "./schema";
import {
  buildIndexLinks,
  buildPublishedSnapshotFieldSources,
  readString,
} from "./build-tenant-portfolio-index-record-helpers";
import {
  normalizeTenantPortfolioStrings,
  sortTenantPortfolioIndexRecords,
} from "./schema";

export type BuildTenantPortfolioIndexRecordArgs = {
  tenantId: string;
  portalId: string;
  portalSlug?: string | null;
  packetId?: string | null;
  portalSource?: string | null;
  snapshot: AcceleratorPublishedSnapshot;
  portalName?: string | null;
  updatedAt?: string | null;
  founderClaimed?: boolean;
  status?: TenantPortfolioIndexRecordStatus;
  lastActivityAt?: string | null;
  includeRawDataPack?: boolean;
  includeFieldSources?: boolean;
  fieldSourceUpdatedAt?: string | null;
  fieldSourceOrigin?: TenantPortfolioIndexFieldSource["source"];
};

export function buildTenantPortfolioIndexRecord(
  args: BuildTenantPortfolioIndexRecordArgs,
): TenantPortfolioIndexRecord {
  const dataPack = args.snapshot.acceleratorDataPack;
  const presentation = args.snapshot.acceleratorPresentation;
  const updatedAt = args.updatedAt ?? args.snapshot.publishedAt ?? null;
  const startupName = readString(dataPack.startup.name)
    ?? readString(args.portalName)
    ?? "Startup";

  const record: TenantPortfolioIndexRecord = {
    tenantId: args.tenantId,
    portalId: args.portalId,
    portalSlug: readString(args.portalSlug) ?? args.portalId,
    packetId: readString(args.packetId) ?? null,
    ...(typeof args.portalSource !== "undefined"
      ? {
          portalSource: readString(args.portalSource) ?? null,
        }
      : {}),
    founderName: readString(dataPack.founder.name),
    founderEmail: readString(dataPack.founder.email),
    founderRole: readString(dataPack.founder.role),
    founderLocation: readString(dataPack.founder.location ?? dataPack.startup.location),
    founderBio: readString(dataPack.founder.bio),
    startupName,
    headline: readString(
      dataPack.startup.oneLiner
      ?? dataPack.pitch.summary
      ?? dataPack.startup.overview,
    ),
    stage: readString(dataPack.startup.stage),
    revenueStatus: readString(dataPack.traction.revenueStatus),
    industries: normalizeTenantPortfolioStrings(dataPack.startup.industries),
    cohort: readString(dataPack.program.cohort ?? dataPack.fleet.cohort),
    openTo: normalizeTenantPortfolioStrings(dataPack.networking.openTo),
    supportAreas: normalizeTenantPortfolioStrings(dataPack.networking.supportAreas),
    supportQuestions: normalizeTenantPortfolioStrings(dataPack.networking.supportQuestions),
    mentorExpertise: normalizeTenantPortfolioStrings(dataPack.networking.mentorExpertise),
    expertiseOffered: normalizeTenantPortfolioStrings(dataPack.networking.expertiseOffered),
    peerTopics: normalizeTenantPortfolioStrings(dataPack.networking.peerTopics),
    strengths: normalizeTenantPortfolioStrings(dataPack.networking.strengths),
    growthAreas: normalizeTenantPortfolioStrings(dataPack.networking.growthAreas),
    goals: normalizeTenantPortfolioStrings(dataPack.program.goals),
    qualitiesSought: normalizeTenantPortfolioStrings(dataPack.networking.qualitiesSought),
    currentTools: normalizeTenantPortfolioStrings(dataPack.networking.currentTools),
    links: buildIndexLinks(args.snapshot),
    readinessScore: Number.isFinite(presentation.readinessScore) ? presentation.readinessScore : null,
    readinessLabel: readString(presentation.readinessLabel),
    founderClaimed: Boolean(args.founderClaimed),
    status: args.status ?? "published",
    updatedAt,
    publishedAt: args.snapshot.publishedAt ?? null,
    lastActivityAt: args.lastActivityAt ?? updatedAt,
    fieldSources: args.includeFieldSources === false
      ? undefined
      : buildPublishedSnapshotFieldSources({
          updatedAt: args.fieldSourceUpdatedAt ?? updatedAt,
          source: args.fieldSourceOrigin ?? "published_snapshot",
        }),
    rawDataPack: args.includeRawDataPack ? dataPack : undefined,
  };

  return record;
}

export function buildTenantPortfolioIndexRecordFromPortalState(args: {
  tenantId: string;
  portalId: string;
  portalState: unknown;
  portalSlug?: string | null;
  packetId?: string | null;
  portalName?: string | null;
  updatedAt?: string | null;
  founderClaimed?: boolean;
  status?: TenantPortfolioIndexRecordStatus;
  lastActivityAt?: string | null;
  includeRawDataPack?: boolean;
  includeFieldSources?: boolean;
  fieldSourceUpdatedAt?: string | null;
  fieldSourceOrigin?: TenantPortfolioIndexFieldSource["source"];
}) {
  const snapshot = parseAcceleratorPublishedSnapshot(args.portalState);
  if (!snapshot) return null;

  return buildTenantPortfolioIndexRecord({
    ...args,
    snapshot,
  });
}

export function buildTenantPortfolioIndexRecordFromPublishedRuntimeSnapshot(args: {
  tenantId: string;
  portalId: string;
  portalSlug?: string | null;
  packetId?: string | null;
  portalSource?: string | null;
  runtimeSnapshot: unknown;
  portalName?: string | null;
  updatedAt?: string | null;
  founderClaimed?: boolean;
  status?: TenantPortfolioIndexRecordStatus;
  lastActivityAt?: string | null;
  includeRawDataPack?: boolean;
  includeFieldSources?: boolean;
  fieldSourceUpdatedAt?: string | null;
  fieldSourceOrigin?: TenantPortfolioIndexFieldSource["source"];
}) {
  const acceleratorSnapshot = parseAcceleratorPublishedSnapshot(args.runtimeSnapshot);
  if (!acceleratorSnapshot) return null;

  return buildTenantPortfolioIndexRecord({
    tenantId: args.tenantId,
    portalId: args.portalId,
    portalSlug: args.portalSlug,
    packetId: args.packetId,
    portalSource: args.portalSource,
    snapshot: acceleratorSnapshot,
    portalName: args.portalName,
    updatedAt: args.updatedAt,
    founderClaimed: args.founderClaimed,
    status: args.status,
    lastActivityAt: args.lastActivityAt,
    includeRawDataPack: args.includeRawDataPack,
    includeFieldSources: args.includeFieldSources,
    fieldSourceUpdatedAt: args.fieldSourceUpdatedAt,
    fieldSourceOrigin: args.fieldSourceOrigin,
  });
}

export function buildTenantPortfolioIndex(args: {
  tenant: TenantPortfolioIndexTenant;
  records: ReadonlyArray<TenantPortfolioIndexRecord>;
  generatedAt?: string | null;
  source?: TenantPortfolioIndex["source"];
}) : TenantPortfolioIndex {
  const records = sortTenantPortfolioIndexRecords(args.records);

  return {
    tenant: args.tenant,
    generatedAt: args.generatedAt ?? new Date().toISOString(),
    source: args.source ?? "controller_projection",
    records,
    recordCount: records.length,
  };
}
