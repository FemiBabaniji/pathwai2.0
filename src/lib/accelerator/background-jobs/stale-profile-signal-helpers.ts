import type {
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import { isTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/capability-helpers";
import type { PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema";
import type {
  AcceleratorStaleProfileSignal,
  StaleProfileSignalRow,
} from "./stale-profile-signal-types";

const STALE_PROFILE_MEDIUM_DAYS = 45;
const STALE_PROFILE_HIGH_DAYS = 90;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function readStaleProfileSignalsGeneratedAt(
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>,
  generatedAt?: string | null,
) {
  if (generatedAt !== undefined) return generatedAt;
  return isTenantPortfolioIndex(index) ? index.generatedAt ?? null : null;
}

function resolveStaleProfileWidgetTarget(record: TenantPortfolioIndexRecord): PortfolioWidgetId | null {
  if (record.openTo.length === 0 || record.supportAreas.length === 0) {
    return "open_to";
  }

  if (!record.headline || !record.founderBio) {
    return "founder_snapshot";
  }

  if (record.goals.length === 0) {
    return "program_goals";
  }

  if (!record.stage || !record.revenueStatus) {
    return "metric_strip";
  }

  return "venture_summary";
}

function buildCurrentSignal(args: {
  record: TenantPortfolioIndexRecord;
  generatedAt: string | null;
}) {
  const targetWidgetId = resolveStaleProfileWidgetTarget(args.record);

  return {
    tenantId: args.record.tenantId,
    portalId: args.record.portalId,
    portalSlug: args.record.portalSlug,
    founderName: args.record.founderName,
    founderEmail: args.record.founderEmail,
    startupName: args.record.startupName,
    status: "current" as const,
    severity: "low" as const,
    targetWidgetId,
    summary: `${args.record.startupName} has refreshed portfolio signals recently enough to stay current.`,
    rationale: "No stale-profile follow-up is needed right now.",
    lastActivityAt: args.record.lastActivityAt ?? args.record.updatedAt ?? args.record.publishedAt ?? null,
    staleSince: null,
    staleDays: 0,
    generatedAt: args.generatedAt,
    detectedAt: args.generatedAt,
    metadata: {
      openToCount: args.record.openTo.length,
      supportAreaCount: args.record.supportAreas.length,
      readinessScore: args.record.readinessScore ?? null,
    },
    lastReason: null,
    lastTriggerEventType: null,
  } satisfies AcceleratorStaleProfileSignal;
}

function buildStaleSignal(args: {
  record: TenantPortfolioIndexRecord;
  generatedAt: string | null;
  lastActivityAt: string | null;
  staleDays: number;
  severity: "medium" | "high";
}) {
  const targetWidgetId = resolveStaleProfileWidgetTarget(args.record);
  const timeSummary = args.lastActivityAt
    ? `Last founder activity was recorded on ${args.lastActivityAt.slice(0, 10)}.`
    : "No founder activity has been recorded yet.";

  return {
    tenantId: args.record.tenantId,
    portalId: args.record.portalId,
    portalSlug: args.record.portalSlug,
    founderName: args.record.founderName,
    founderEmail: args.record.founderEmail,
    startupName: args.record.startupName,
    status: "stale" as const,
    severity: args.severity,
    targetWidgetId,
    summary: `${args.record.startupName} has stale networking profile signals (${args.staleDays} days since the last meaningful update).`,
    rationale: `${timeSummary} Refresh founder positioning, recent traction, or current asks so search, matching, and operator follow-up stay accurate.`,
    lastActivityAt: args.lastActivityAt,
    staleSince: args.lastActivityAt,
    staleDays: args.staleDays,
    generatedAt: args.generatedAt,
    detectedAt: args.generatedAt,
    metadata: {
      openToCount: args.record.openTo.length,
      supportAreaCount: args.record.supportAreas.length,
      readinessScore: args.record.readinessScore ?? null,
    },
    lastReason: null,
    lastTriggerEventType: null,
  } satisfies AcceleratorStaleProfileSignal;
}

export function buildStaleProfileSignal(args: {
  record: TenantPortfolioIndexRecord;
  generatedAt: string | null;
  now: Date;
}) {
  const lastActivityAt = args.record.lastActivityAt ?? args.record.updatedAt ?? args.record.publishedAt ?? null;
  const lastActivityTime = lastActivityAt ? Date.parse(lastActivityAt) : Number.NaN;

  if (!Number.isFinite(lastActivityTime)) {
    return buildStaleSignal({
      record: args.record,
      generatedAt: args.generatedAt,
      lastActivityAt,
      staleDays: STALE_PROFILE_HIGH_DAYS,
      severity: "high",
    });
  }

  const ageMs = Math.max(0, args.now.getTime() - lastActivityTime);
  const staleDays = Math.floor(ageMs / MS_PER_DAY);
  if (staleDays >= STALE_PROFILE_HIGH_DAYS) {
    return buildStaleSignal({
      record: args.record,
      generatedAt: args.generatedAt,
      lastActivityAt,
      staleDays,
      severity: "high",
    });
  }

  if (staleDays >= STALE_PROFILE_MEDIUM_DAYS) {
    return buildStaleSignal({
      record: args.record,
      generatedAt: args.generatedAt,
      lastActivityAt,
      staleDays,
      severity: "medium",
    });
  }

  return buildCurrentSignal({
    record: args.record,
    generatedAt: args.generatedAt,
  });
}

export function compareStaleProfileSignals(
  left: AcceleratorStaleProfileSignal,
  right: AcceleratorStaleProfileSignal,
) {
  const statusRank = left.status === right.status
    ? 0
    : left.status === "stale"
      ? -1
      : 1;
  const severityRank = {
    high: 0,
    medium: 1,
    low: 2,
  } satisfies Record<AcceleratorStaleProfileSignal["severity"], number>;

  return statusRank
    || severityRank[left.severity] - severityRank[right.severity]
    || right.staleDays - left.staleDays
    || left.startupName.localeCompare(right.startupName)
    || left.portalId.localeCompare(right.portalId);
}

export function normalizeStaleProfileSignalRow(row: StaleProfileSignalRow | null) {
  if (!row) return null;
  const tenantId = readString(row.tenant_id);
  const portalId = readString(row.portal_id);
  const portalSlug = readString(row.portal_slug);
  const startupName = readString(row.startup_name);
  const status = row.status;
  const severity = row.severity;

  if (!tenantId || !portalId || !portalSlug || !startupName) return null;
  if (status !== "current" && status !== "stale") return null;
  if (severity !== "low" && severity !== "medium" && severity !== "high") return null;

  return {
    tenantId,
    portalId,
    portalSlug,
    founderName: readString(row.founder_name),
    founderEmail: readString(row.founder_email),
    startupName,
    status,
    severity,
    targetWidgetId: readString(row.target_widget_id) as PortfolioWidgetId | null,
    summary: readString(row.summary) ?? `${startupName} stale-profile signal`,
    rationale: readString(row.rationale) ?? "Stale-profile review needed.",
    lastActivityAt: readString(row.last_activity_at),
    staleSince: readString(row.stale_since),
    staleDays: typeof row.stale_days === "number" ? row.stale_days : 0,
    generatedAt: readString(row.generated_at),
    detectedAt: readString(row.detected_at),
    metadata: row.metadata_json && typeof row.metadata_json === "object" && !Array.isArray(row.metadata_json)
      ? row.metadata_json as Record<string, unknown>
      : {},
    lastReason: readString(row.last_reason),
    lastTriggerEventType: readString(row.last_trigger_event_type),
  } satisfies AcceleratorStaleProfileSignal;
}
