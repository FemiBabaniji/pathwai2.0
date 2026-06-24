import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isImmigrationWorkspacePublicSnapshot,
  parseImmigrationWorkspacePublishedDescriptor,
} from "@/lib/immigration/workspace/published-snapshot";
import type { ImmigrationWorkspacePublicSnapshot } from "@/lib/immigration/workspace/types";
import type {
  TenantPortfolioIndexFieldSource,
  TenantPortfolioIndexRecord,
  TenantPortfolioIndexRecordStatus,
} from "./schema";
import {
  buildImmigrationPublishedSnapshotFieldSources,
  dedupeLinks,
  humanizeKey,
  readString,
} from "./build-tenant-portfolio-index-record-immigration-helpers";
import { normalizeTenantPortfolioStrings } from "./schema";

export type BuildTenantPortfolioIndexRecordFromImmigrationWorkspaceArgs = {
  tenantId: string;
  portalId: string;
  portalSlug?: string | null;
  packetId?: string | null;
  portalSource?: string | null;
  snapshot: ImmigrationWorkspacePublicSnapshot;
  portalName?: string | null;
  updatedAt?: string | null;
  founderClaimed?: boolean;
  status?: TenantPortfolioIndexRecordStatus;
  lastActivityAt?: string | null;
  includeFieldSources?: boolean;
  fieldSourceUpdatedAt?: string | null;
  fieldSourceOrigin?: TenantPortfolioIndexFieldSource["source"];
};

export function buildTenantPortfolioIndexRecordFromImmigrationWorkspace(
  args: BuildTenantPortfolioIndexRecordFromImmigrationWorkspaceArgs,
): TenantPortfolioIndexRecord {
  const descriptor = parseImmigrationWorkspacePublishedDescriptor(args.snapshot);
  const matter = args.snapshot.workspace.matter;
  const primaryPerson = args.snapshot.workspace.people[0] ?? null;
  const activeStageLabel = readString(args.snapshot.workspace.stageSummary.activeLabel)
    ?? humanizeKey(matter.currentStage)
    ?? "Assessment";
  const clientName = readString(primaryPerson?.displayName)
    ?? readString(matter.clientName)
    ?? descriptor?.portalSummary.clientName
    ?? "Client";
  const portalName = readString(matter.displayName)
    ?? readString(descriptor?.portalSummary.portalName)
    ?? readString(args.portalName)
    ?? clientName;
  const openRequests = args.snapshot.workspace.requests.filter((request) => request.status !== "done");
  const supportAreas = normalizeTenantPortfolioStrings(
    openRequests.slice(0, 4).map((request) => request.title),
  );
  const supportQuestions = normalizeTenantPortfolioStrings(
    openRequests
      .map((request) => request.description)
      .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
      .slice(0, 4),
  );
  const bookingLinks = args.snapshot.workspace.appointments
    .filter((appointment) => Boolean(readString(appointment.bookingUrl)))
    .map((appointment) => ({
      label: appointment.title,
      href: appointment.bookingUrl ?? "",
      kind: "schedule" as const,
    }));
  const readinessScore = args.snapshot.workspace.stageSummary.totalCount > 0
    ? Math.round(
        (args.snapshot.workspace.stageSummary.completedCount / args.snapshot.workspace.stageSummary.totalCount) * 100,
      )
    : null;
  const updatedAt = args.updatedAt ?? args.snapshot.publishedAt ?? null;

  return {
    tenantId: args.tenantId,
    portalId: args.portalId,
    portalSlug: readString(args.portalSlug) ?? args.portalId,
    packetId: readString(args.packetId) ?? null,
    ...(typeof args.portalSource !== "undefined"
      ? {
          portalSource: readString(args.portalSource) ?? null,
        }
      : {}),
    founderName: clientName,
    founderEmail: readString(primaryPerson?.email) ?? descriptor?.claimEmail ?? null,
    founderRole: readString(primaryPerson?.relationshipLabel) ?? matter.matterType ?? "Primary applicant",
    founderLocation: readString(primaryPerson?.residenceCountry) ?? readString(primaryPerson?.citizenship) ?? null,
    founderBio: readString(matter.summary),
    startupName: portalName,
    headline: readString(matter.summary)
      ?? `${portalName} is currently in ${activeStageLabel.toLowerCase()}.`,
    stage: activeStageLabel,
    revenueStatus: readString(matter.verificationStatus),
    industries: normalizeTenantPortfolioStrings([
      matter.pathway,
      matter.stream,
      matter.jurisdiction,
    ]),
    cohort: humanizeKey(matter.currentMacroStage),
    openTo: [],
    supportAreas,
    supportQuestions,
    mentorExpertise: [],
    expertiseOffered: [],
    peerTopics: [],
    strengths: [],
    growthAreas: [],
    goals: normalizeTenantPortfolioStrings([
      matter.deadlineAt ? `Deadline ${matter.deadlineAt}` : null,
      activeStageLabel ? `Advance ${activeStageLabel}` : null,
    ]),
    qualitiesSought: [],
    currentTools: [],
    links: dedupeLinks(bookingLinks),
    readinessScore,
    readinessLabel: activeStageLabel,
    founderClaimed: Boolean(args.founderClaimed),
    status: args.status ?? "published",
    updatedAt,
    publishedAt: args.snapshot.publishedAt ?? null,
    lastActivityAt: args.lastActivityAt ?? updatedAt,
    fieldSources: args.includeFieldSources === false
      ? undefined
      : buildImmigrationPublishedSnapshotFieldSources({
          updatedAt: args.fieldSourceUpdatedAt ?? updatedAt,
          source: args.fieldSourceOrigin ?? "published_snapshot",
        }),
    rawDataPack: null,
  };
}

export function buildTenantPortfolioIndexRecordFromImmigrationRuntimeSnapshot(args: {
  tenantId: string;
  portalId: string;
  runtimeSnapshot: unknown;
  portalSlug?: string | null;
  packetId?: string | null;
  portalSource?: string | null;
  portalName?: string | null;
  updatedAt?: string | null;
  founderClaimed?: boolean;
  status?: TenantPortfolioIndexRecordStatus;
  lastActivityAt?: string | null;
  includeFieldSources?: boolean;
  fieldSourceUpdatedAt?: string | null;
  fieldSourceOrigin?: TenantPortfolioIndexFieldSource["source"];
}) {
  if (!isImmigrationWorkspacePublicSnapshot(args.runtimeSnapshot)) {
    return null;
  }

  return buildTenantPortfolioIndexRecordFromImmigrationWorkspace({
    tenantId: args.tenantId,
    portalId: args.portalId,
    portalSlug: args.portalSlug,
    packetId: args.packetId,
    portalSource: args.portalSource,
    snapshot: args.runtimeSnapshot,
    portalName: args.portalName,
    updatedAt: args.updatedAt,
    founderClaimed: args.founderClaimed,
    status: args.status,
    lastActivityAt: args.lastActivityAt,
    includeFieldSources: args.includeFieldSources,
    fieldSourceUpdatedAt: args.fieldSourceUpdatedAt,
    fieldSourceOrigin: args.fieldSourceOrigin,
  });
}

export async function resolveTenantPortfolioIndexRecordFromImmigrationRuntime(args: {
  db: SupabaseClient;
  tenantId: string;
  portalId: string;
  runtimeSnapshot: unknown;
  portalSlug?: string | null;
  packetId?: string | null;
  portalSource?: string | null;
  portalName?: string | null;
  updatedAt?: string | null;
  founderClaimed?: boolean;
  status?: TenantPortfolioIndexRecordStatus;
  lastActivityAt?: string | null;
  includeFieldSources?: boolean;
  fieldSourceUpdatedAt?: string | null;
  fieldSourceOrigin?: TenantPortfolioIndexFieldSource["source"];
  skipSlowRuntimeBackfill?: boolean;
}) {
  const record = buildTenantPortfolioIndexRecordFromImmigrationRuntimeSnapshot(args);
  if (record) {
    return record;
  }

  if (args.skipSlowRuntimeBackfill) {
    return null;
  }

  const { loadImmigrationWorkspacePublicSnapshot } = await import("@/lib/immigration/workspace/service");
  const workspaceSnapshot = await loadImmigrationWorkspacePublicSnapshot({
    db: args.db,
    portalId: args.portalId,
  });

  if (!workspaceSnapshot) {
    return null;
  }

  return buildTenantPortfolioIndexRecordFromImmigrationWorkspace({
    tenantId: args.tenantId,
    portalId: args.portalId,
    portalSlug: args.portalSlug,
    packetId: args.packetId,
    portalSource: args.portalSource,
    snapshot: workspaceSnapshot,
    portalName: args.portalName,
    updatedAt: args.updatedAt,
    founderClaimed: args.founderClaimed,
    status: args.status,
    lastActivityAt: args.lastActivityAt,
    includeFieldSources: args.includeFieldSources,
    fieldSourceUpdatedAt: args.fieldSourceUpdatedAt,
    fieldSourceOrigin: args.fieldSourceOrigin,
  });
}
