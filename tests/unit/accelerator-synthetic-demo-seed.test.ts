import { describe, expect, it } from "vitest";
import {
  applySyntheticDemoAcceleratorSeed,
  buildSyntheticDemoAcceleratorSeed,
  hashSyntheticDemoSeed,
  SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
} from "@/lib/accelerator/demo/synthetic-demo-accelerator";
import { createStatefulSupabaseStateEngineDb } from "../helpers/accelerator-state-engine-supabase-memory";

describe("accelerator synthetic demo accelerator seed", () => {
  it("builds exactly 20 visibly synthetic founders and managed objects", () => {
    const seed = buildSyntheticDemoAcceleratorSeed();

    expect(seed.tenant).toMatchObject({
      slug: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      name: "Demo Accelerator Synthetic Tenant",
    });
    expect(seed.founders).toHaveLength(20);
    expect(seed.managedObjects).toHaveLength(20);
    expect(seed.cohorts).toEqual([
      expect.objectContaining({ cohort_id: "demo_cohort_a", member_count: 10 }),
      expect.objectContaining({ cohort_id: "demo_cohort_b", member_count: 10 }),
    ]);
    expect(seed.founders.every((founder) => founder.memberId.match(/^demo_founder_\d{3}$/))).toBe(true);
    expect(seed.founders.every((founder) => founder.email.endsWith("@example.invalid"))).toBe(true);
    expect(seed.managedObjects.every((object) => object.archetype_id === "bfn_founder_member_object")).toBe(true);
    expect(seed.managedObjects.some((object) => object.current_state === "intake_partial" && object.allowed_actions_json.length > 0)).toBe(true);
    expect(seed.managedObjects.some((object) => object.current_state === "ready_for_enrichment" && object.allowed_actions_json.includes("run_ai_profile_summary"))).toBe(true);
    expect(hashSyntheticDemoSeed(seed)).toBe(hashSyntheticDemoSeed(buildSyntheticDemoAcceleratorSeed()));
  });

  it("refuses off-by-one founder counts", () => {
    expect(() => buildSyntheticDemoAcceleratorSeed({ count: 19 })).toThrow("exactly 20 founders");
    expect(() => buildSyntheticDemoAcceleratorSeed({ count: 21 })).toThrow("exactly 20 founders");
  });

  it("writes tenant, cohort, managed object, context packet, and connection rows through backend tables", async () => {
    const memory = createStatefulSupabaseStateEngineDb();
    const result = await applySyntheticDemoAcceleratorSeed({
      db: memory.db,
      generatedAt: "2026-05-20T00:00:00.000Z",
    });

    expect(result.counts).toEqual({
      tenants: 1,
      cohorts: 2,
      founders: 20,
      managedObjects: 20,
      contextPackets: 23,
      toolConnections: 3,
      capabilityGrants: 3,
    });
    expect(memory.rows("tenants")).toHaveLength(1);
    expect(memory.rows("accelerator_synthetic_demo_cohorts")).toHaveLength(2);
    expect(memory.rows("accelerator_managed_objects")).toHaveLength(20);
    expect(memory.rows("accelerator_tenant_context_packets")).toHaveLength(23);
    expect(memory.rows("accelerator_tool_connections")).toHaveLength(3);
    expect(memory.rows("accelerator_tool_capability_grants")).toHaveLength(3);
    expect(memory.rows("accelerator_tool_connections").every((row) => (
      row.auth_mode === "test_adapter"
      && row.health_status === "degraded"
      && row.last_successful_call_at === null
    ))).toBe(true);
    expect(memory.rows("accelerator_managed_objects").filter((row) => (
      row.tenant_id === SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID
      && row.archetype_id === "bfn_founder_member_object"
    ))).toHaveLength(20);
  });
});
