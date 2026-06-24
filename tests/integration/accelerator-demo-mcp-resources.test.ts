import { describe, expect, it } from "vitest";
import {
  compareCoarrayMembers,
  getCoarrayCohortContext,
  getCoarrayCommunitySnapshot,
  getCoarrayMemberContext,
  searchCoarrayMembers,
} from "@/lib/accelerator/mcp/tenant-context-resources";
import {
  applySyntheticDemoAcceleratorSeed,
  SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
  SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
} from "@/lib/accelerator/demo/synthetic-demo-accelerator";
import { createStatefulSupabaseStateEngineDb } from "../helpers/accelerator-state-engine-supabase-memory";

const chatgptAuth = {
  tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
  actorId: "demo_internal_user_chatgpt",
  toolId: "chatgpt",
  grantId: `grant_${SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID}_chatgpt_context`,
};

const claudeAuth = {
  tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
  actorId: "demo_internal_user_claude",
  toolId: "claude",
  grantId: `grant_${SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID}_claude_context`,
};

describe("accelerator synthetic demo MCP resources", () => {
  it("reads backend seeded member/cohort/community hierarchy through scoped grants and receipts", async () => {
    const memory = createStatefulSupabaseStateEngineDb();
    await applySyntheticDemoAcceleratorSeed({
      db: memory.db,
      generatedAt: "2026-05-20T00:00:00.000Z",
    });

    const search = await searchCoarrayMembers({ db: memory.db, auth: chatgptAuth });
    const member = await getCoarrayMemberContext({ db: memory.db, auth: chatgptAuth, memberId: "demo_founder_001" });
    const comparison = await compareCoarrayMembers({
      db: memory.db,
      auth: claudeAuth,
      memberIds: ["demo_founder_001", "demo_founder_004", "demo_founder_005"],
    });
    const cohort = await getCoarrayCohortContext({ db: memory.db, auth: claudeAuth, cohortId: "demo_cohort_a" });
    const community = await getCoarrayCommunitySnapshot({ db: memory.db, auth: claudeAuth });

    expect(search.data.members).toHaveLength(20);
    expect(member.data).toMatchObject({
      memberId: "demo_founder_001",
      managedObjectId: "managed_object_demo_founder_001",
      sourceRefs: expect.arrayContaining(["source_ref:demo_founder_001:synthetic_questionnaire"]),
    });
    expect(comparison.data.comparison).toHaveLength(3);
    expect(cohort.data).toMatchObject({
      cohortId: "demo_cohort_a",
      memberCount: 10,
    });
    expect(community.data).toMatchObject({
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      founderCount: 20,
      cohortCount: 2,
    });
    expect(memory.rows("accelerator_mcp_audit_receipts")).toHaveLength(5);
    expect(memory.rows("accelerator_mcp_audit_receipts").every((row) => (
      row.tenant_id === SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID
      && row.tenant_uuid === SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID
      && typeof row.input_hash === "string"
      && typeof row.output_hash === "string"
      && row.runtime_decision === "allowed"
    ))).toBe(true);
  });

  it("fails closed without the required capability grant or tenant scope", async () => {
    const memory = createStatefulSupabaseStateEngineDb();
    await applySyntheticDemoAcceleratorSeed({
      db: memory.db,
      generatedAt: "2026-05-20T00:00:00.000Z",
    });
    await memory.db.from("tenants").upsert({
      id: "00000000-0000-4000-8000-000000000099",
      slug: "tenant_other",
      name: "Other Synthetic Tenant",
      status: "active",
      settings: {},
      metadata: {},
    });

    await expect(searchCoarrayMembers({
      db: memory.db,
      auth: {
        ...chatgptAuth,
        grantId: "missing_grant",
      },
    })).rejects.toThrow("capability grant");
    await expect(getCoarrayCommunitySnapshot({
      db: memory.db,
      auth: {
        ...claudeAuth,
        tenantId: "tenant_other",
      },
    })).rejects.toThrow("capability grant");
    await expect(compareCoarrayMembers({
      db: memory.db,
      auth: chatgptAuth,
      memberIds: ["demo_founder_001", "demo_founder_002"],
    })).rejects.toThrow("member.compare");
    expect(memory.rows("accelerator_mcp_audit_receipts").filter((row) => (
      row.runtime_decision === "denied"
    ))).toHaveLength(3);
    expect(memory.rows("accelerator_mcp_audit_receipts").filter((row) => (
      row.runtime_decision === "denied"
    )).every((row) => typeof row.tenant_uuid === "string" && row.tenant_uuid.length > 0)).toBe(true);
  });

  it("denies and receipts expired grants and resource-filter mismatches", async () => {
    const memory = createStatefulSupabaseStateEngineDb();
    await applySyntheticDemoAcceleratorSeed({
      db: memory.db,
      generatedAt: "2026-05-20T00:00:00.000Z",
    });

    await memory.db
      .from("accelerator_tool_capability_grants")
      .update({ expires_at: "2026-01-01T00:00:00.000Z" })
      .eq("grant_id", claudeAuth.grantId);
    await expect(getCoarrayCommunitySnapshot({
      db: memory.db,
      auth: claudeAuth,
    })).rejects.toThrow("expired");

    await memory.db
      .from("accelerator_tool_capability_grants")
      .update({ resource_filters_json: { tenantId: "tenant_other" } })
      .eq("grant_id", chatgptAuth.grantId);
    await expect(getCoarrayMemberContext({
      db: memory.db,
      auth: chatgptAuth,
      memberId: "demo_founder_001",
    })).rejects.toThrow("resource filter");

    expect(memory.rows("accelerator_mcp_audit_receipts").filter((row) => (
      row.runtime_decision === "denied"
    ))).toHaveLength(2);
    expect(memory.rows("accelerator_mcp_audit_receipts").filter((row) => (
      row.runtime_decision === "denied"
    )).every((row) => row.tenant_uuid === SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID)).toBe(true);
  });
});
