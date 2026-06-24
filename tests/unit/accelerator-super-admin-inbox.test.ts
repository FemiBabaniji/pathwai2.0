import { describe, expect, it } from "vitest";
import {
  buildSuperAdminInboxPageData,
  captureSuperAdminInboxWorkItem,
  computeSuperAdminInboxTriageCompleteness,
  promoteSuperAdminInboxWorkItemToRunbookCandidate,
  recordSuperAdminInboxWorkItemOutcome,
  type SuperAdminInboxWorkItem,
} from "@/lib/accelerator/platform/super-admin-inbox";
import {
  generateSuperAdminInboxWorkItemHandoffPlan,
  generateSuperAdminInboxWorkItemRunbook,
} from "@/lib/accelerator/platform/super-admin-inbox-generators";
import {
  buildSuperAdminRunbooksPageData,
  updateSuperAdminRunbookPromptFunction,
} from "@/lib/accelerator/platform/super-admin-runbooks";
import { buildSuperAdminPrimitivesPageData } from "@/lib/accelerator/platform/super-admin-primitives";
import { createSupabaseMock, findQuery, findRpcCall } from "../helpers/supabase";

describe("super admin EA inbox", () => {
  it("loads tenant-scoped work items and managed member labels from durable tables", async () => {
    const db = createSupabaseMock((query) => {
      if (query.table === "accelerator_managed_objects") {
        return {
          data: [{
            canonical_fields_json: { company: "Northwind SaaS", name: "Ankit Rao" },
            derived_fields_json: {},
            managed_object_id: "managed_object_1",
            member_id: "member_1",
            object_class: "founder",
          }],
          error: null,
        };
      }
      if (query.table === "accelerator_ea_work_items") {
        return {
          data: [workItemRow({ managed_object_id: "managed_object_1" })],
          error: null,
        };
      }
      return { data: [], error: null };
    });

    const data = await buildSuperAdminInboxPageData({
      db: db as never,
      platformAdminEmail: "operator@coarray.com",
      platformAdminInitials: "OC",
      selectedTenant: tenantOption(),
      tenantOptions: [tenantOption()],
    });

    expect(data.error).toBeNull();
    expect(data.memberOptions[0]).toMatchObject({ companyName: "Northwind SaaS", managedObjectId: "managed_object_1" });
    expect(data.workItems[0]).toMatchObject({ memberLabel: "Ankit Rao / Northwind SaaS", title: "Prepare board follow-up" });
    expect(findQuery(db.queries, "accelerator_ea_work_items", "select", (query) => (
      query.filters.some((filter) => filter.op === "in" && filter.column === "tenant_id")
    ))).toBeDefined();
  });

  it("captures a real work item through the durable RPC contract", async () => {
    const db = createSupabaseMock(
      () => ({ data: [], error: null }),
      () => ({ data: workItemRow({}), error: null }),
    );

    const workItem = await captureSuperAdminInboxWorkItem({
      actorEmail: "operator@coarray.com",
      actorUserId: "user_1",
      db: db as never,
      input: {
        expectedArtifact: "Client-ready summary",
        humanJudgmentNotes: "Decide whether to mention budget pressure.",
        managedObjectId: "managed_object_1",
        memberId: "member_1",
        priority: "high",
        requestedOutcome: "Draft the response.",
        sourceKind: "email_forward",
        sourceText: "Please turn this founder update into a response and next-step note.",
        title: "Founder update response",
      },
      selectedTenant: { tenantId: "tenant_1", tenantSlug: "tenant-one" },
    });

    expect(workItem.id).toBe("work_item_1");
    expect(findRpcCall(db.rpcCalls, "accelerator_capture_ea_work_item", (call) => {
      const args = call.args as Record<string, unknown>;
      return args.p_expected_artifact === "Client-ready summary"
        && args.p_human_judgment_notes === "Decide whether to mention budget pressure."
        && args.p_tenant_id === "tenant_1";
    })).toBeDefined();
  });

  it("records manual outcomes and promotes only through tenant-scoped RPCs", async () => {
    const db = createSupabaseMock(
      () => ({ data: [], error: null }),
      (call) => ({
        data: workItemRow({
          artifact_refs_json: call.fn === "accelerator_record_ea_work_item_outcome" ? [{ label: "Summary" }] : [{ label: "Summary" }],
          runbook_candidate_json: call.fn === "accelerator_promote_ea_work_item_to_runbook_candidate" ? { candidateId: "runbook_candidate_1" } : null,
          status: call.fn === "accelerator_promote_ea_work_item_to_runbook_candidate" ? "promoted" : "shipped",
          triage_fields_json: {
            expectedArtifact: "Summary",
            humanJudgmentNotes: "Use client voice.",
            manualOutcomeNotes: "Sent summary.",
            promotionTarget: "manual_runbook",
          },
        }),
        error: null,
      }),
    );

    await recordSuperAdminInboxWorkItemOutcome({
      actorEmail: "operator@coarray.com",
      artifactLabel: "Summary",
      artifactUrl: "/artifact/summary",
      db: db as never,
      outcomeNotes: "Sent summary.",
      tenantId: "tenant_1",
      workItemId: "work_item_1",
    });
    const promoted = await promoteSuperAdminInboxWorkItemToRunbookCandidate({
      actorEmail: "operator@coarray.com",
      db: db as never,
      tenantId: "tenant_1",
      workItemId: "work_item_1",
    });

    expect(promoted.runbookCandidate).toMatchObject({ candidateId: "runbook_candidate_1" });
    expect(findRpcCall(db.rpcCalls, "accelerator_record_ea_work_item_outcome")).toBeDefined();
    expect(findRpcCall(db.rpcCalls, "accelerator_promote_ea_work_item_to_runbook_candidate", (call) => (
      (call.args as Record<string, unknown>).p_tenant_id === "tenant_1"
    ))).toBeDefined();
  });

  it("generates runbook and handoff artifacts through tenant-scoped RPCs", async () => {
    const db = createSupabaseMock(
      () => ({ data: [], error: null }),
      (call) => ({
        data: workItemRow({
          automation_stage: call.fn === "accelerator_generate_ea_work_item_handoff_plan"
            ? "client_trainable"
            : "manual_runbook",
          handoff_plan_json: call.fn === "accelerator_generate_ea_work_item_handoff_plan"
            ? { automationCoverage: 82, recommendedMode: "client_owned", workflow: "Board meeting prep" }
            : null,
          runbook_artifact_json: {
            owner: "client_team",
            runbookId: "runbook_1",
            stepByStepSop: ["Collect inputs", "Draft artifact"],
            workflowName: "Board meeting prep",
          },
        }),
        error: null,
      }),
    );

    const runbook = await generateSuperAdminInboxWorkItemRunbook({
      actorEmail: "operator@coarray.com",
      db: db as never,
      ownerMode: "client_team",
      tenantId: "tenant_1",
      workItemId: "work_item_1",
    });
    const handoff = await generateSuperAdminInboxWorkItemHandoffPlan({
      actorEmail: "operator@coarray.com",
      db: db as never,
      recommendedMode: "client_owned",
      tenantId: "tenant_1",
      workItemId: "work_item_1",
    });

    expect(runbook.runbookArtifact).toMatchObject({ owner: "client_team", runbookId: "runbook_1" });
    expect(handoff.handoffPlan).toMatchObject({ automationCoverage: 82, recommendedMode: "client_owned" });
    expect(findRpcCall(db.rpcCalls, "accelerator_generate_ea_work_item_runbook", (call) => {
      const args = call.args as Record<string, unknown>;
      return args.p_tenant_id === "tenant_1" && args.p_owner_mode === "client_team";
    })).toBeDefined();
    expect(findRpcCall(db.rpcCalls, "accelerator_generate_ea_work_item_handoff_plan", (call) => {
      const args = call.args as Record<string, unknown>;
      return args.p_tenant_id === "tenant_1" && args.p_recommended_mode === "client_owned";
    })).toBeDefined();
  });

  it("surfaces generated runbooks separately from raw inbox work", async () => {
    const db = createSupabaseMock((query) => {
      if (query.table === "accelerator_ea_work_items") {
        return {
          data: [
            workItemRow({
              id: "work_item_runbook",
              runbook_artifact_json: {
                owner: "hybrid",
                runbookId: "runbook_1",
                stepByStepSop: ["Collect inputs"],
                workflowName: "Board meeting prep",
              },
            }),
            workItemRow({ id: "work_item_raw", runbook_artifact_json: null }),
          ],
          error: null,
        };
      }
      return { data: [], error: null };
    });

    const data = await buildSuperAdminRunbooksPageData({
      db: db as never,
      platformAdminEmail: "operator@coarray.com",
      platformAdminInitials: "OC",
      selectedTenant: tenantOption(),
      tenantOptions: [tenantOption()],
    });

    expect(data.runbooks).toHaveLength(1);
    expect(data.runbooks[0]).toMatchObject({ id: "work_item_runbook" });
  });

  it("lists generated runbooks as tenant primitive modules", async () => {
    const db = createSupabaseMock((query) => {
      if (query.table === "accelerator_ea_work_items") {
        return {
          data: [workItemRow({
            id: "work_item_runbook",
            requested_outcome: "Prepare board packet.",
            runbook_artifact_json: {
              owner: "hybrid",
              promptFunction: {
                aiConnectionLabel: "Tenant-approved external AI",
                inputInstructions: "Use source refs and member context.",
                outputLabel: "Board prep memo",
              },
              reusablePromptModule: {
                moduleId: "ea.board_prep.runbook.v1",
                prompt: "Draft board prep.",
              },
              runbookId: "board_prep",
              workflowName: "Board meeting prep runbook",
            },
          })],
          error: null,
        };
      }
      return { data: [], error: null };
    });

    const data = await buildSuperAdminPrimitivesPageData({
      db: db as never,
      generatedAt: "2026-05-21T10:00:00.000Z",
      platformAdminEmail: "operator@coarray.com",
      platformAdminInitials: "OC",
      selectedTenant: tenantOption(),
      tenantOptions: [tenantOption()],
    });

    expect(data.error).toBeNull();
    expect(data.modules).toContainEqual(expect.objectContaining({
      bindingStatus: "connected",
      group: "runbook",
      id: "function.board_prep",
      label: "Board meeting prep runbook",
      runtimeAdapter: "accelerator.external_ai.prompt_runner.v1",
      status: "ready",
    }));
  });

  it("persists inline prompt-function edits onto the generated runbook artifact", async () => {
    const db = createSupabaseMock((query) => {
      if (query.table === "accelerator_ea_work_items" && query.action === "select") {
        return {
          data: workItemRow({
            runbook_artifact_json: {
              owner: "hybrid",
              reusablePromptModule: {
                moduleId: "ea.board_prep.runbook.v1",
                prompt: "Old prompt",
              },
              runbookId: "runbook_1",
              stepByStepSop: ["Collect inputs"],
              workflowName: "Board meeting prep",
            },
          }),
          error: null,
        };
      }
      if (query.table === "accelerator_ea_work_items" && query.action === "update") {
        const values = query.values as {
          runbook_artifact_json: Record<string, unknown>;
          triage_fields_json: Record<string, unknown>;
        };
        return {
          data: workItemRow({
            runbook_artifact_json: values.runbook_artifact_json,
            triage_fields_json: values.triage_fields_json,
          }),
          error: null,
        };
      }
      return { data: [], error: null };
    });

    const updated = await updateSuperAdminRunbookPromptFunction({
      actorEmail: "operator@coarray.com",
      db: db as never,
      input: {
        aiConnectionLabel: "Claude",
        inputInstructions: "Ask for board date and desired audience.",
        outputLabel: "Board prep memo",
        prompt: "Draft a board prep memo with citations.",
      },
      tenantId: "tenant_1",
      workItemId: "work_item_1",
    });

    expect(updated.runbookArtifact).toMatchObject({
      promptFunction: {
        aiConnectionLabel: "Claude",
        inputInstructions: "Ask for board date and desired audience.",
        outputLabel: "Board prep memo",
      },
      reusablePromptModule: {
        prompt: "Draft a board prep memo with citations.",
      },
    });
    expect(updated.triage.expectedArtifact).toBe("Board prep memo");
    expect(findQuery(db.queries, "accelerator_ea_work_items", "update", (query) => (
      query.filters.some((filter) => filter.op === "eq" && filter.column === "tenant_id" && filter.value === "tenant_1")
    ))).toBeDefined();
  });

  it("reports field-level triage completeness instead of fake readiness", () => {
    const incomplete = toWorkItem(workItemRow({ artifact_refs_json: [], triage_fields_json: { expectedArtifact: "Memo" } }));
    const complete = toWorkItem(workItemRow({
      artifact_refs_json: [{ label: "Memo" }],
      triage_fields_json: {
        expectedArtifact: "Memo",
        humanJudgmentNotes: "Check sensitivity.",
        manualOutcomeNotes: "Memo shipped.",
        promotionTarget: "manual_runbook",
      },
    }));

    expect(computeSuperAdminInboxTriageCompleteness(incomplete).missing).toEqual(expect.arrayContaining([
      "Human judgment points",
      "Manual outcome",
    ]));
    expect(computeSuperAdminInboxTriageCompleteness(complete).complete).toBe(true);
  });
});

function tenantOption() {
  return {
    domains: [],
    initials: "TO",
    tenantEnvironment: "demo" as const,
    tenantId: "tenant_1",
    tenantName: "Tenant One",
    tenantSlug: "tenant-one",
  };
}

function workItemRow(overrides: Record<string, unknown>) {
  return {
    artifact_refs_json: [],
    automation_stage: "observed",
    created_at: "2026-05-21T10:00:00.000Z",
    id: "work_item_1",
    handoff_plan_json: null,
    managed_object_id: null,
    member_id: null,
    owner_email: "operator@coarray.com",
    priority: "high",
    repeatability_score: 0,
    requested_outcome: "Draft the response.",
    runbook_artifact_json: null,
    runbook_candidate_json: null,
    source_excerpt: "Please turn this founder update into a response and next-step note.",
    source_kind: "email_forward",
    source_refs_json: [{ kind: "email_forward" }],
    status: "new",
    tenant_id: "tenant_1",
    title: "Prepare board follow-up",
    triage_fields_json: {
      expectedArtifact: "Client-ready summary",
      humanJudgmentNotes: "Decide whether to mention budget pressure.",
      promotionTarget: "manual_runbook",
    },
    updated_at: "2026-05-21T10:00:00.000Z",
    ...overrides,
  };
}

function toWorkItem(row: Record<string, unknown>) {
  return {
    artifactRefs: row.artifact_refs_json as SuperAdminInboxWorkItem["artifactRefs"],
    automationStage: row.automation_stage as string,
    createdAt: row.created_at as string,
    handoffPlan: row.handoff_plan_json as SuperAdminInboxWorkItem["handoffPlan"],
    id: row.id as string,
    managedObjectId: row.managed_object_id as string | null,
    memberId: row.member_id as string | null,
    memberLabel: null,
    ownerEmail: row.owner_email as string,
    priority: row.priority as string,
    repeatabilityScore: row.repeatability_score as number,
    requestedOutcome: row.requested_outcome as string,
    runbookArtifact: row.runbook_artifact_json as SuperAdminInboxWorkItem["runbookArtifact"],
    runbookCandidate: row.runbook_candidate_json as SuperAdminInboxWorkItem["runbookCandidate"],
    sourceExcerpt: row.source_excerpt as string,
    sourceKind: "email_forward",
    sourceRefs: row.source_refs_json as SuperAdminInboxWorkItem["sourceRefs"],
    status: row.status as SuperAdminInboxWorkItem["status"],
    tenantId: row.tenant_id as string,
    title: row.title as string,
    triage: {
      expectedArtifact: (row.triage_fields_json as Record<string, string>).expectedArtifact ?? null,
      humanJudgmentNotes: (row.triage_fields_json as Record<string, string>).humanJudgmentNotes ?? null,
      latestArtifactLabel: null,
      latestArtifactUrl: null,
      manualOutcomeNotes: (row.triage_fields_json as Record<string, string>).manualOutcomeNotes ?? null,
      promotionTarget: (row.triage_fields_json as Record<string, string>).promotionTarget ?? null,
    },
    updatedAt: row.updated_at as string,
  } satisfies SuperAdminInboxWorkItem;
}
