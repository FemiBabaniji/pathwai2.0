import type { SupabaseClient } from "@supabase/supabase-js";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type TriageDb = SupabaseClient;

export type TriageEngagementSummary = {
  recordId: string;
  engagementId: string;
  engagementName: string;
  engagementSlug: string;
  fleetId: string | null;
  fleetName: string | null;
  recordType: string;
  currentStageKey: string;
  qualificationStatus: string;
  readinessStatus: string;
  priorityScore: number | null;
  blockedReason: string | null;
  nextActionTitle: string | null;
  nextActionDueAt: string | null;
  assignedOperatorId: string | null;
  hoursSinceUpdate: number;
  lastUpdatedAt: string;
};

export type TriageDigest = {
  tenantId: string;
  generatedAt: string;
  stuckThresholdHours: number;
  counts: {
    total: number;
    stuck: number;
    blocked: number;
    actionDueToday: number;
    actionPastDue: number;
  };
  stuck: TriageEngagementSummary[];
  blocked: TriageEngagementSummary[];
  actionNeeded: TriageEngagementSummary[];
  byStage: Array<{ stageKey: string; count: number }>;
  byFleet: Array<{ fleetId: string | null; fleetName: string | null; count: number }>;
};

const DEFAULT_STUCK_THRESHOLD_HOURS = 48;
const STUCK_LIMIT = 20; const BLOCKED_LIMIT = 10;
const ACTION_LIMIT = 20;

type LifecycleRecordRow = {
  id: string;
  engagement_id: string;
  record_type: string;
  current_stage_key: string;
  qualification_status: string;
  readiness_status: string;
  priority_score: number | null;
  blocked_reason: string | null;
  next_action_json: Record<string, unknown> | null;
  assigned_operator_id: string | null;
  updated_at: string;
};

type EngagementSummaryRow = { id: string; name: string; slug: string; fleet_id: string | null };
type FleetRow = { id: string; name: string };

function readNextAction(json: Record<string, unknown> | null) {
  if (!json) return { title: null as string | null, dueAt: null as string | null };
  const title = typeof json.title === "string" ? json.title
    : typeof json.label === "string" ? json.label
    : typeof json.action === "string" ? json.action
    : null;
  const dueAt = typeof json.due_at === "string" ? json.due_at
    : typeof json.dueAt === "string" ? json.dueAt
    : null;
  return { title, dueAt };
}

function hoursBetween(later: Date, earlierIso: string) {
  return Math.max(0, (later.getTime() - new Date(earlierIso).getTime()) / 3_600_000);
}

function isSameUtcDay(a: Date, b: Date) {
  return a.getUTCFullYear() === b.getUTCFullYear()
    && a.getUTCMonth() === b.getUTCMonth()
    && a.getUTCDate() === b.getUTCDate();
}

export function getTriageAdminDb(): TriageDb | null {
  return getDemoAdminClient() ?? null;
}

export async function getTenantTriageDigest(
  db: TriageDb,
  args: { tenantId: string; stuckThresholdHours?: number; now?: Date },
): Promise<TriageDigest> {
  const now = args.now ?? new Date();
  const stuckThresholdHours = Math.max(1, args.stuckThresholdHours ?? DEFAULT_STUCK_THRESHOLD_HOURS);

  const { data: recordsData, error: recordsError } = await db
    .from("lifecycle_records")
    .select("id, engagement_id, record_type, current_stage_key, qualification_status, readiness_status, priority_score, blocked_reason, next_action_json, assigned_operator_id, updated_at")
    .eq("tenant_id", args.tenantId)
    .order("updated_at", { ascending: true })
    .limit(500);

  if (recordsError) {
    throw new Error(recordsError.message || "Failed to load lifecycle records for triage");
  }

  const records = ((recordsData ?? []) as LifecycleRecordRow[]).filter(Boolean);
  if (records.length === 0) {
    return {
      tenantId: args.tenantId,
      generatedAt: now.toISOString(),
      stuckThresholdHours,
      counts: { total: 0, stuck: 0, blocked: 0, actionDueToday: 0, actionPastDue: 0 },
      stuck: [],
      blocked: [],
      actionNeeded: [],
      byStage: [],
      byFleet: [],
    };
  }

  const engagementIds = Array.from(new Set(records.map((row) => row.engagement_id).filter(Boolean)));
  const engagementsResp = engagementIds.length > 0
    ? await db.from("engagements").select("id, name, slug, fleet_id").in("id", engagementIds)
    : { data: [], error: null };

  if (engagementsResp.error) {
    throw new Error(engagementsResp.error.message || "Failed to load engagements for triage");
  }

  const engagementsById = new Map<string, EngagementSummaryRow>();
  for (const row of (engagementsResp.data ?? []) as EngagementSummaryRow[]) {
    engagementsById.set(row.id, row);
  }

  const fleetIds = Array.from(new Set(Array.from(engagementsById.values())
    .map((row) => row.fleet_id)
    .filter((id): id is string => Boolean(id))));
  const fleetsResp = fleetIds.length > 0
    ? await db.from("fleets").select("id, name").in("id", fleetIds)
    : { data: [], error: null };

  if (fleetsResp.error) {
    throw new Error(fleetsResp.error.message || "Failed to load fleets for triage");
  }

  const fleetsById = new Map<string, FleetRow>();
  for (const row of (fleetsResp.data ?? []) as FleetRow[]) {
    fleetsById.set(row.id, row);
  }

  const summaries: TriageEngagementSummary[] = records.map((row) => {
    const engagement = engagementsById.get(row.engagement_id);
    const fleet = engagement?.fleet_id ? fleetsById.get(engagement.fleet_id) : null;
    const { title: nextActionTitle, dueAt: nextActionDueAt } = readNextAction(row.next_action_json);
    return {
      recordId: row.id,
      engagementId: row.engagement_id,
      engagementName: engagement?.name ?? "Untitled engagement",
      engagementSlug: engagement?.slug ?? "",
      fleetId: engagement?.fleet_id ?? null,
      fleetName: fleet?.name ?? null,
      recordType: row.record_type,
      currentStageKey: row.current_stage_key,
      qualificationStatus: row.qualification_status,
      readinessStatus: row.readiness_status,
      priorityScore: typeof row.priority_score === "number" ? row.priority_score : null,
      blockedReason: row.blocked_reason,
      nextActionTitle,
      nextActionDueAt,
      assignedOperatorId: row.assigned_operator_id,
      hoursSinceUpdate: hoursBetween(now, row.updated_at),
      lastUpdatedAt: row.updated_at,
    };
  });

  const stuck = summaries
    .filter((row) => row.hoursSinceUpdate >= stuckThresholdHours)
    .sort((a, b) => {
      const priorityDiff = (b.priorityScore ?? 0) - (a.priorityScore ?? 0);
      if (priorityDiff !== 0) return priorityDiff;
      return b.hoursSinceUpdate - a.hoursSinceUpdate;
    })
    .slice(0, STUCK_LIMIT);

  const blocked = summaries
    .filter((row) => row.blockedReason && row.blockedReason.trim().length > 0)
    .sort((a, b) => (b.priorityScore ?? 0) - (a.priorityScore ?? 0))
    .slice(0, BLOCKED_LIMIT);

  let actionDueToday = 0;
  let actionPastDue = 0;
  const actionNeeded: TriageEngagementSummary[] = [];
  for (const row of summaries) {
    if (!row.nextActionTitle && !row.nextActionDueAt) continue;
    if (!row.nextActionDueAt) {
      actionNeeded.push(row);
      continue;
    }
    const dueDate = new Date(row.nextActionDueAt);
    if (isSameUtcDay(dueDate, now)) actionDueToday += 1;
    if (dueDate.getTime() < now.getTime()) actionPastDue += 1;
    actionNeeded.push(row);
  }

  actionNeeded.sort((a, b) => {
    const aTime = a.nextActionDueAt ? new Date(a.nextActionDueAt).getTime() : Number.POSITIVE_INFINITY;
    const bTime = b.nextActionDueAt ? new Date(b.nextActionDueAt).getTime() : Number.POSITIVE_INFINITY;
    return aTime - bTime;
  });
  const actionNeededTrimmed = actionNeeded.slice(0, ACTION_LIMIT);

  const byStageMap = new Map<string, number>();
  const byFleetMap = new Map<string, { fleetId: string | null; fleetName: string | null; count: number }>();
  for (const row of summaries) {
    byStageMap.set(row.currentStageKey, (byStageMap.get(row.currentStageKey) ?? 0) + 1);
    const key = row.fleetId ?? "_unfleeted";
    const existing = byFleetMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      byFleetMap.set(key, { fleetId: row.fleetId, fleetName: row.fleetName, count: 1 });
    }
  }

  return {
    tenantId: args.tenantId,
    generatedAt: now.toISOString(),
    stuckThresholdHours,
    counts: {
      total: summaries.length,
      stuck: stuck.length,
      blocked: blocked.length,
      actionDueToday,
      actionPastDue,
    },
    stuck,
    blocked,
    actionNeeded: actionNeededTrimmed,
    byStage: Array.from(byStageMap.entries())
      .map(([stageKey, count]) => ({ stageKey, count }))
      .sort((a, b) => b.count - a.count),
    byFleet: Array.from(byFleetMap.values()).sort((a, b) => b.count - a.count),
  };
}
