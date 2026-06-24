import { describe, expect, it } from "vitest";
import { getTenantTriageDigest } from "@/lib/tenant/triage";
import { createSupabaseMock } from "../helpers/supabase";

type LifecycleRecord = {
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

type Engagement = { id: string; name: string; slug: string; fleet_id: string | null };
type Fleet = { id: string; name: string };

function makeDb(args: {
  records: LifecycleRecord[];
  engagements: Engagement[];
  fleets: Fleet[];
}) {
  return createSupabaseMock((state) => {
    if (state.table === "lifecycle_records" && state.action === "select") {
      return { data: args.records };
    }
    if (state.table === "engagements" && state.action === "select") {
      return { data: args.engagements };
    }
    if (state.table === "fleets" && state.action === "select") {
      return { data: args.fleets };
    }
    return { data: [] };
  });
}

const NOW = new Date("2026-04-27T12:00:00Z");

function hoursAgo(hours: number) {
  return new Date(NOW.getTime() - hours * 3_600_000).toISOString();
}

describe("tenant triage digest", () => {
  it("returns empty digest when no lifecycle records exist", async () => {
    const db = makeDb({ records: [], engagements: [], fleets: [] });
    const digest = await getTenantTriageDigest(db as never, { tenantId: "tenant-1", now: NOW });

    expect(digest.counts.total).toBe(0);
    expect(digest.counts.stuck).toBe(0);
    expect(digest.stuck).toHaveLength(0);
  });

  it("flags records updated longer than the stuck threshold", async () => {
    const db = makeDb({
      records: [
        { id: "rec-fresh", engagement_id: "eng-fresh", record_type: "owner_property", current_stage_key: "intake", qualification_status: "unknown", readiness_status: "unknown", priority_score: 50, blocked_reason: null, next_action_json: null, assigned_operator_id: null, updated_at: hoursAgo(2) },
        { id: "rec-stuck", engagement_id: "eng-stuck", record_type: "owner_property", current_stage_key: "qualification", qualification_status: "in_review", readiness_status: "unknown", priority_score: 80, blocked_reason: null, next_action_json: null, assigned_operator_id: null, updated_at: hoursAgo(72) },
      ],
      engagements: [
        { id: "eng-fresh", name: "Fresh deal", slug: "fresh", fleet_id: "fleet-1" },
        { id: "eng-stuck", name: "Old deal", slug: "old", fleet_id: "fleet-1" },
      ],
      fleets: [{ id: "fleet-1", name: "Owners" }],
    });

    const digest = await getTenantTriageDigest(db as never, { tenantId: "tenant-1", stuckThresholdHours: 48, now: NOW });
    expect(digest.counts.stuck).toBe(1);
    expect(digest.stuck[0].engagementSlug).toBe("old");
    expect(digest.stuck[0].fleetName).toBe("Owners");
    expect(digest.stuck[0].hoursSinceUpdate).toBeCloseTo(72, 0);
  });

  it("sorts stuck records by priority then idle time", async () => {
    const db = makeDb({
      records: [
        { id: "r1", engagement_id: "e1", record_type: "owner_property", current_stage_key: "qualification", qualification_status: "unknown", readiness_status: "unknown", priority_score: 30, blocked_reason: null, next_action_json: null, assigned_operator_id: null, updated_at: hoursAgo(120) },
        { id: "r2", engagement_id: "e2", record_type: "owner_property", current_stage_key: "qualification", qualification_status: "unknown", readiness_status: "unknown", priority_score: 90, blocked_reason: null, next_action_json: null, assigned_operator_id: null, updated_at: hoursAgo(60) },
        { id: "r3", engagement_id: "e3", record_type: "owner_property", current_stage_key: "qualification", qualification_status: "unknown", readiness_status: "unknown", priority_score: 90, blocked_reason: null, next_action_json: null, assigned_operator_id: null, updated_at: hoursAgo(96) },
      ],
      engagements: [
        { id: "e1", name: "A", slug: "a", fleet_id: null },
        { id: "e2", name: "B", slug: "b", fleet_id: null },
        { id: "e3", name: "C", slug: "c", fleet_id: null },
      ],
      fleets: [],
    });

    const digest = await getTenantTriageDigest(db as never, { tenantId: "tenant-1", now: NOW });
    expect(digest.stuck.map((row) => row.recordId)).toEqual(["r3", "r2", "r1"]);
  });

  it("collects blocked records with non-empty blocked_reason", async () => {
    const db = makeDb({
      records: [
        { id: "rb1", engagement_id: "eb1", record_type: "owner_property", current_stage_key: "ready", qualification_status: "qualified", readiness_status: "ready_with_inputs", priority_score: 60, blocked_reason: "Awaiting bank reference", next_action_json: null, assigned_operator_id: null, updated_at: hoursAgo(8) },
        { id: "rb2", engagement_id: "eb2", record_type: "owner_property", current_stage_key: "ready", qualification_status: "qualified", readiness_status: "launch_ready", priority_score: null, blocked_reason: "  ", next_action_json: null, assigned_operator_id: null, updated_at: hoursAgo(4) },
      ],
      engagements: [
        { id: "eb1", name: "Blocker", slug: "blocker", fleet_id: null },
        { id: "eb2", name: "Whitespace", slug: "ws", fleet_id: null },
      ],
      fleets: [],
    });

    const digest = await getTenantTriageDigest(db as never, { tenantId: "tenant-1", now: NOW });
    expect(digest.counts.blocked).toBe(1);
    expect(digest.blocked[0].engagementSlug).toBe("blocker");
  });

  it("counts due-today and past-due actions and sorts by due date", async () => {
    const db = makeDb({
      records: [
        { id: "ra1", engagement_id: "ea1", record_type: "owner_property", current_stage_key: "ready", qualification_status: "qualified", readiness_status: "launch_ready", priority_score: 50, blocked_reason: null, next_action_json: { title: "Call owner", due_at: NOW.toISOString() }, assigned_operator_id: null, updated_at: hoursAgo(1) },
        { id: "ra2", engagement_id: "ea2", record_type: "owner_property", current_stage_key: "ready", qualification_status: "qualified", readiness_status: "launch_ready", priority_score: 50, blocked_reason: null, next_action_json: { title: "Send draft", due_at: hoursAgo(48) }, assigned_operator_id: null, updated_at: hoursAgo(1) },
        { id: "ra3", engagement_id: "ea3", record_type: "owner_property", current_stage_key: "ready", qualification_status: "qualified", readiness_status: "launch_ready", priority_score: 50, blocked_reason: null, next_action_json: { title: "Tomorrow", due_at: new Date(NOW.getTime() + 26 * 3_600_000).toISOString() }, assigned_operator_id: null, updated_at: hoursAgo(1) },
      ],
      engagements: [
        { id: "ea1", name: "Today", slug: "today", fleet_id: null },
        { id: "ea2", name: "Past", slug: "past", fleet_id: null },
        { id: "ea3", name: "Tomorrow", slug: "tomorrow", fleet_id: null },
      ],
      fleets: [],
    });

    const digest = await getTenantTriageDigest(db as never, { tenantId: "tenant-1", now: NOW });
    expect(digest.counts.actionDueToday).toBe(1);
    expect(digest.counts.actionPastDue).toBe(1);
    expect(digest.actionNeeded.map((row) => row.recordId)).toEqual(["ra2", "ra1", "ra3"]);
  });

  it("groups counts by stage and fleet", async () => {
    const db = makeDb({
      records: [
        { id: "c1", engagement_id: "x1", record_type: "owner_property", current_stage_key: "intake", qualification_status: "unknown", readiness_status: "unknown", priority_score: null, blocked_reason: null, next_action_json: null, assigned_operator_id: null, updated_at: hoursAgo(5) },
        { id: "c2", engagement_id: "x2", record_type: "owner_property", current_stage_key: "intake", qualification_status: "unknown", readiness_status: "unknown", priority_score: null, blocked_reason: null, next_action_json: null, assigned_operator_id: null, updated_at: hoursAgo(5) },
        { id: "c3", engagement_id: "x3", record_type: "owner_property", current_stage_key: "qualification", qualification_status: "unknown", readiness_status: "unknown", priority_score: null, blocked_reason: null, next_action_json: null, assigned_operator_id: null, updated_at: hoursAgo(5) },
      ],
      engagements: [
        { id: "x1", name: "X1", slug: "x1", fleet_id: "fleet-a" },
        { id: "x2", name: "X2", slug: "x2", fleet_id: "fleet-a" },
        { id: "x3", name: "X3", slug: "x3", fleet_id: "fleet-b" },
      ],
      fleets: [
        { id: "fleet-a", name: "Owners" },
        { id: "fleet-b", name: "Investors" },
      ],
    });

    const digest = await getTenantTriageDigest(db as never, { tenantId: "tenant-1", now: NOW });
    expect(digest.byStage).toEqual([
      { stageKey: "intake", count: 2 },
      { stageKey: "qualification", count: 1 },
    ]);
    expect(digest.byFleet).toEqual([
      { fleetId: "fleet-a", fleetName: "Owners", count: 2 },
      { fleetId: "fleet-b", fleetName: "Investors", count: 1 },
    ]);
  });

  it("normalizes a stuck threshold of 0 or negative to 1 hour", async () => {
    const db = makeDb({
      records: [
        { id: "z1", engagement_id: "z1e", record_type: "owner_property", current_stage_key: "intake", qualification_status: "unknown", readiness_status: "unknown", priority_score: null, blocked_reason: null, next_action_json: null, assigned_operator_id: null, updated_at: hoursAgo(0.5) },
        { id: "z2", engagement_id: "z2e", record_type: "owner_property", current_stage_key: "intake", qualification_status: "unknown", readiness_status: "unknown", priority_score: null, blocked_reason: null, next_action_json: null, assigned_operator_id: null, updated_at: hoursAgo(2) },
      ],
      engagements: [
        { id: "z1e", name: "Z1", slug: "z1", fleet_id: null },
        { id: "z2e", name: "Z2", slug: "z2", fleet_id: null },
      ],
      fleets: [],
    });

    const digest = await getTenantTriageDigest(db as never, { tenantId: "tenant-1", stuckThresholdHours: 0, now: NOW });
    expect(digest.stuckThresholdHours).toBe(1);
    expect(digest.stuck.map((row) => row.recordId)).toEqual(["z2"]);
  });
});
