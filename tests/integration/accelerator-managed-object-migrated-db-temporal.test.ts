import { createHash, randomUUID } from "node:crypto";
import { ApplicationFailure } from "@temporalio/activity";
import { Client, Connection } from "@temporalio/client";
import { NativeConnection, Worker } from "@temporalio/worker";
import { describe, expect, it } from "vitest";
import {
  applySyntheticDemoAcceleratorSeed,
  SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
  SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
} from "@/lib/accelerator/demo/synthetic-demo-accelerator";
import {
  ACCELERATOR_MANAGED_OBJECT_LIFECYCLE_TEMPORAL_WORKER_WORKFLOW,
  createAcceleratorManagedObjectTemporalActivities,
  ACCELERATOR_RUNTIME_PROPOSAL_EXECUTION_TEMPORAL_WORKER_WORKFLOW,
  createAcceleratorRuntimeProposalExecutionTemporalActivities,
} from "@/lib/accelerator/orchestration/temporal";
import { getCoarrayMemberContext } from "@/lib/accelerator/mcp/tenant-context-resources";
import {
  launchCoarrayToolSession,
  recordCoarrayToolSessionOutputProposal,
} from "@/lib/accelerator/mcp/tool-session-runtime";
import { reviewManagedObjectRuntimeProposal } from "@/lib/accelerator/operator-workspace/review-managed-object-runtime-proposal";
import { ensureAcceleratorTemporalSearchAttributesRegistered } from "@/lib/accelerator/orchestration/temporal/search-attributes";
import { getAcceleratorTemporalWorkflowsPath } from "@/lib/accelerator/orchestration/temporal/worker";
import {
  createPsqlSupabaseAdapter,
  expectPsqlFailure,
  localSupabaseDbUrl,
  resetSyntheticDemoManagedObjectTables,
  type PsqlSupabaseAdapter,
} from "../helpers/postgres-supabase-adapter";

describe("accelerator managed-object real Temporal plus migrated app DB", () => {
  it("executes happy and failure lifecycle paths against migrated Postgres tables", async () => {
const dbUrl = localSupabaseDbUrl();
    const db = createPsqlSupabaseAdapter({ dbUrl });
    const temporalAddress = process.env.TEMPORAL_ADDRESS ?? "localhost:7233";
    const namespace = process.env.TEMPORAL_NAMESPACE ?? "default";
    await ensureAcceleratorTemporalSearchAttributesRegistered({
      config: {
        address: temporalAddress,
        namespace,
        taskQueue: "accelerator-primitives",
        tlsEnabled: false,
        clientCertPath: null,
        clientKeyPath: null,
        workerIdentity: "managed-object-migrated-db-test",
        supabaseUrl: null,
        hasSupabaseServiceRoleKey: false,
        portalAppObjectStoreDir: null,
      },
    });

    resetSyntheticDemoManagedObjectTables(dbUrl);
    await applySyntheticDemoAcceleratorSeed({
      db: db as never,
      generatedAt: "2026-05-20T00:00:00.000Z",
    });

    expect(db.rows("accelerator_managed_objects", {
      tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    })).toHaveLength(20);
    expect(db.rows("accelerator_tool_connections", {
      tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    }).every((row) => (
      row.health_status === "degraded"
      && row.last_successful_call_at === null
    ))).toBe(true);
    proveDatabaseConstraints(dbUrl);
    await proveAllSeededObjectsAreAllowedOrBlocked(db);

    const happyWorkflowId = `managed-object-real-db-happy-${randomUUID()}`;
    const happyResult = await runManagedObjectWorkflow({
      activities: createAcceleratorManagedObjectTemporalActivities({
        db: db as never,
        now: clock("2026-05-20T00:05"),
      }),
      inputHash: "real-db-temporal-happy-input-hash",
      managedObjectId: "managed_object_demo_founder_004",
      temporalWorkflowId: happyWorkflowId,
    });
    expect(happyResult).toMatchObject({
      status: "completed",
      managedObjectId: "managed_object_demo_founder_004",
      fromState: "ready_for_enrichment",
      toState: "enrichment_running",
    });
    const happyRunRows = db.rows("accelerator_managed_object_runs", {
      input_hash: "real-db-temporal-happy-input-hash",
    });
    expect(happyRunRows).toEqual([
      expect.objectContaining({
        status: "completed",
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
        temporal_workflow_id: happyWorkflowId,
      }),
    ]);
    const happyPrimitiveRunId = String(happyRunRows[0]?.primitive_run_id);
    const chatgptAuth = {
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      actorId: "demo_internal_user_chatgpt",
      toolId: "chatgpt",
      grantId: `grant_${SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID}_chatgpt_context`,
    };
    const memberContext = await getCoarrayMemberContext({
      db: db as never,
      auth: chatgptAuth,
      memberId: "demo_founder_004",
    });
    const session = await launchCoarrayToolSession({
      db: db as never,
      auth: chatgptAuth,
      now: clock("2026-05-20T00:05"),
      scopeKind: "member",
      scopeId: "demo_founder_004",
      selectedContextPacketIds: ["packet_member_demo_founder_004"],
    });
    const proposal = await recordCoarrayToolSessionOutputProposal({
      db: db as never,
      sessionId: session.sessionId,
      managedObjectId: "managed_object_demo_founder_004",
      outputKind: "deliverable_request",
      output: {
        memberId: "demo_founder_004",
        managedObjectId: "managed_object_demo_founder_004",
        summaryDraft: "Synthetic profile summary returned by ChatGPT test adapter.",
        citedContextReceiptId: memberContext.receiptId,
      },
      now: clock("2026-05-20T00:05"),
    });
    expect(proposal).toMatchObject({
      runtimeDecision: "review_required",
      status: "pending_review",
      sessionId: session.sessionId,
    });
    expect(db.rows("accelerator_tool_sessions", {
      session_id: session.sessionId,
    })).toEqual([
      expect.objectContaining({
        status: "proposal_pending",
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
        returned_output_ids_json: [proposal.outputId],
        receipt_ids_json: [proposal.receiptId],
      }),
    ]);
    expect(db.rows("accelerator_tool_session_outputs", {
      output_id: proposal.outputId,
    })).toEqual([
      expect.objectContaining({
        output_kind: "deliverable_request",
        receipt_id: proposal.receiptId,
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      }),
    ]);
    expect(db.rows("accelerator_managed_object_runtime_proposals", {
      proposal_id: proposal.proposalId,
    })).toEqual([
      expect.objectContaining({
        managed_object_id: "managed_object_demo_founder_004",
        proposal_kind: "deliverable_request",
        requested_action: "attach_tool_output_for_review",
        target_state: "awaiting_review",
        status: "pending_review",
        review_required: true,
        receipt_id: proposal.receiptId,
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      }),
    ]);
    expect(readRecord(db.rows("accelerator_managed_object_runtime_proposals", {
      proposal_id: proposal.proposalId,
    })[0]?.lineage_json).primitiveRunIds).toEqual([happyPrimitiveRunId]);
    expect(db.rows("accelerator_managed_object_receipts", {
      receipt_id: proposal.receiptId,
    })).toEqual([
      expect.objectContaining({
        receipt_kind: "tool_output_runtime_proposal",
        runtime_decision: "review_required",
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      }),
    ]);
    const duplicatePayloadSession = await launchCoarrayToolSession({
      db: db as never,
      auth: chatgptAuth,
      now: clock("2026-05-20T00:07"),
      scopeKind: "member",
      scopeId: "demo_founder_004",
      selectedContextPacketIds: ["packet_member_demo_founder_004"],
    });
    const duplicatePayloadProposal = await recordCoarrayToolSessionOutputProposal({
      db: db as never,
      sessionId: duplicatePayloadSession.sessionId,
      managedObjectId: "managed_object_demo_founder_004",
      outputKind: "deliverable_request",
      output: {
        memberId: "demo_founder_004",
        managedObjectId: "managed_object_demo_founder_004",
        summaryDraft: "Synthetic profile summary returned by ChatGPT test adapter.",
        citedContextReceiptId: memberContext.receiptId,
      },
      now: clock("2026-05-20T00:07"),
    });
    expect(duplicatePayloadProposal.outputId).not.toBe(proposal.outputId);
    expect(duplicatePayloadProposal.receiptId).not.toBe(proposal.receiptId);
    expect(db.rows("accelerator_tool_session_outputs", {
      output_hash: db.rows("accelerator_tool_session_outputs", { output_id: proposal.outputId })[0]?.output_hash,
    }).sort((left, right) => String(left.session_id).localeCompare(String(right.session_id)))).toEqual([
      expect.objectContaining({
        output_id: proposal.outputId,
        session_id: session.sessionId,
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      }),
      expect.objectContaining({
        output_id: duplicatePayloadProposal.outputId,
        session_id: duplicatePayloadSession.sessionId,
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      }),
    ]);
    const approvedReview = await reviewManagedObjectRuntimeProposal({
      db: db as never,
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      proposalId: proposal.proposalId,
      action: "approve",
      reviewerActorId: "operator_demo_001",
      note: "Approve the returned deliverable request from Production Console.",
      now: clock("2026-05-20T00:15"),
    });
    expect(approvedReview).toMatchObject({
      action: "approve",
      proposalId: proposal.proposalId,
      runtimeDecision: "approved",
      status: "approved",
    });
    expect(db.rows("accelerator_managed_object_runtime_proposals", {
      proposal_id: proposal.proposalId,
    })).toEqual([
      expect.objectContaining({
        status: "approved",
        reviewed_by: "operator_demo_001",
        reviewed_at: "2026-05-20T00:15:00+00:00",
      }),
    ]);
    expect(db.rows("accelerator_tool_sessions", {
      session_id: session.sessionId,
    })).toEqual([
      expect.objectContaining({
        status: "output_received",
        receipt_ids_json: [proposal.receiptId, approvedReview.receiptId],
      }),
    ]);
    expect(db.rows("accelerator_managed_object_receipts", {
      receipt_id: approvedReview.receiptId,
    })).toEqual([
      expect.objectContaining({
        receipt_kind: "runtime_proposal_review",
        runtime_decision: "approved",
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      }),
    ]);
    expect(readRecord(db.rows("accelerator_managed_object_receipts", {
      receipt_id: approvedReview.receiptId,
    })[0]?.lineage_json)).toMatchObject({
      action: "approve",
      originalReceiptId: proposal.receiptId,
      outputId: proposal.outputId,
      proposalId: proposal.proposalId,
      reviewerActorId: "operator_demo_001",
      sessionId: session.sessionId,
      toolId: "chatgpt",
    });
    expect(db.rows("accelerator_managed_objects", {
      managed_object_id: "managed_object_demo_founder_004",
    })).toEqual([
      expect.objectContaining({
        current_state: "enrichment_running",
      }),
    ]);
    const unrelatedPrimitiveRunId = "managed_object_primitive_unrelated_deliverable_guard";
    await db.from("accelerator_managed_object_runs").upsert({
      run_id: "managed_object_run_unrelated_deliverable_guard",
      tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      managed_object_id: "managed_object_demo_founder_004",
      temporal_workflow_id: "unrelated-deliverable-guard-workflow",
      action: "retry_failed_primitive",
      from_state: "enrichment_running",
      target_state: "enrichment_running",
      primitive_run_id: unrelatedPrimitiveRunId,
      input_hash: "unrelated-deliverable-guard-input",
      output_hash: "unrelated-deliverable-guard-output",
      status: "completed",
      recorded_at: "2026-05-20T00:14:00+00:00",
      completed_at: "2026-05-20T00:14:30+00:00",
    });
    await expect(db.rpc("execute_accelerator_managed_object_runtime_proposal", {
      p_tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      p_proposal_id: proposal.proposalId,
      p_execution_id: `runtime_execution_wrong_kind_${randomUUID()}`,
      p_execution_kind: "portal_update",
      p_temporal_workflow_id: "wrong-kind-deliverable-workflow",
      p_input_hash: "wrong-kind-deliverable-input",
      p_output_hash: "wrong-kind-deliverable-output",
      p_emission_json: {
        approvedReviewReceiptId: approvedReview.receiptId,
        executionKind: "portal_update",
        managedObjectId: "managed_object_demo_founder_004",
        outputId: proposal.outputId,
        proposalId: proposal.proposalId,
        temporalWorkflowId: "wrong-kind-deliverable-workflow",
        toolId: "chatgpt",
      },
      p_receipt_id: `runtime_receipt_wrong_kind_${randomUUID()}`,
      p_executed_at: "2026-05-20T00:14:35+00:00",
    })).rejects.toThrow(/must execute as deliverable, not portal_update/);
    expect(db.rows("accelerator_managed_object_runtime_executions", {
      proposal_id: proposal.proposalId,
    })).toEqual([]);
    const directExecutionId = deriveRuntimeExecutionId({
      executionKind: "deliverable",
      outputId: proposal.outputId,
      proposalId: proposal.proposalId,
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    });
    const directOutputRow = readRecord(db.rows("accelerator_tool_session_outputs", {
      output_id: proposal.outputId,
    })[0]);
    const directObjectRow = readRecord(db.rows("accelerator_managed_objects", {
      managed_object_id: "managed_object_demo_founder_004",
    })[0]);
    const directDeliverableTitle = "BFN founder/member profile deliverable for demo_founder_004";
    const directDeliverableContent = {
      memberId: "demo_founder_004",
      summaryDraft: "Synthetic profile summary returned by ChatGPT test adapter.",
      title: directDeliverableTitle,
    };
    const directDeliverableSourceRefs = uniqueStrings([
      ...readStringArray(directObjectRow.source_refs_json),
      ...readStringArray(directOutputRow.source_refs_json),
      `tool_output:${proposal.outputId}`,
      `managed_object_receipt:${proposal.receiptId}`,
    ]);
    const directEmissionBase = {
      approvedReviewReceiptId: approvedReview.receiptId,
      content: directDeliverableContent,
      deliveryTargetRef: "tenant_operations_console",
      executionId: directExecutionId,
      executionKind: "deliverable" as const,
      managedObjectId: "managed_object_demo_founder_004",
      memberId: "demo_founder_004",
      output: {
        memberId: "demo_founder_004",
        managedObjectId: "managed_object_demo_founder_004",
        summaryDraft: "Synthetic profile summary returned by ChatGPT test adapter.",
        citedContextReceiptId: memberContext.receiptId,
      },
      outputId: proposal.outputId,
      proposalId: proposal.proposalId,
      requestedAction: "attach_tool_output_for_review",
      reviewNote: "Approve the returned deliverable request from Production Console.",
      sessionId: session.sessionId,
      sourceRefs: directDeliverableSourceRefs,
      targetState: "awaiting_review",
      title: directDeliverableTitle,
      toolId: "chatgpt",
    };
    const forgedIds = deriveRuntimeDeliverableIds({
      executionId: directExecutionId,
      proposalId: proposal.proposalId,
      reviewReceiptId: approvedReview.receiptId,
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    });
    await expect(db.rpc("execute_accelerator_managed_object_runtime_proposal", {
      p_tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      p_proposal_id: proposal.proposalId,
      p_execution_id: directExecutionId,
      p_execution_kind: "deliverable",
      p_temporal_workflow_id: "forged-deliverable-lineage-workflow",
      p_input_hash: "forged-deliverable-lineage-input",
      p_output_hash: "forged-deliverable-lineage-output",
      p_emission_json: buildDirectDeliverableEmission({
        ...directEmissionBase,
        ids: forgedIds,
        primitiveRunIds: [unrelatedPrimitiveRunId],
        temporalWorkflowId: "forged-deliverable-lineage-workflow",
      }),
      p_receipt_id: `runtime_receipt_forged_${randomUUID()}`,
      p_executed_at: "2026-05-20T00:14:40+00:00",
    })).rejects.toThrow(/primitive run lineage must exactly match the approved runtime proposal/);
    expect(db.rows("accelerator_managed_object_runtime_executions", {
      proposal_id: proposal.proposalId,
    })).toEqual([]);
    await expect(db.rpc("execute_accelerator_managed_object_runtime_proposal", {
      p_tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      p_proposal_id: proposal.proposalId,
      p_execution_id: directExecutionId,
      p_execution_kind: "deliverable",
      p_temporal_workflow_id: "forged-deliverable-source-refs-workflow",
      p_input_hash: "forged-deliverable-source-refs-input",
      p_output_hash: "forged-deliverable-source-refs-output",
      p_emission_json: buildDirectDeliverableEmission({
        ...directEmissionBase,
        ids: forgedIds,
        primitiveRunIds: [happyPrimitiveRunId],
        sourceRefs: ["source_ref:forged_by_direct_rpc"],
        temporalWorkflowId: "forged-deliverable-source-refs-workflow",
      }),
      p_receipt_id: `runtime_receipt_forged_sources_${randomUUID()}`,
      p_executed_at: "2026-05-20T00:14:42+00:00",
    })).rejects.toThrow(/source refs must match locked managed-object and tool-output lineage/);
    expect(db.rows("accelerator_managed_object_runtime_executions", {
      proposal_id: proposal.proposalId,
    })).toEqual([]);
    await expect(db.rpc("execute_accelerator_managed_object_runtime_proposal", {
      p_tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      p_proposal_id: proposal.proposalId,
      p_execution_id: directExecutionId,
      p_execution_kind: "deliverable",
      p_temporal_workflow_id: "forged-deliverable-content-workflow",
      p_input_hash: "forged-deliverable-content-input",
      p_output_hash: "forged-deliverable-content-output",
      p_emission_json: buildDirectDeliverableEmission({
        ...directEmissionBase,
        content: {
          ...directDeliverableContent,
          summaryDraft: "Tampered direct RPC summary.",
        },
        ids: forgedIds,
        primitiveRunIds: [happyPrimitiveRunId],
        temporalWorkflowId: "forged-deliverable-content-workflow",
      }),
      p_receipt_id: `runtime_receipt_forged_content_${randomUUID()}`,
      p_executed_at: "2026-05-20T00:14:44+00:00",
    })).rejects.toThrow(/payload must match locked output, review, lineage, and derived artifact facts/);
    expect(db.rows("accelerator_managed_object_runtime_executions", {
      proposal_id: proposal.proposalId,
    })).toEqual([]);
    const collisionIds = deriveRuntimeDeliverableIds({
      executionId: directExecutionId,
      proposalId: proposal.proposalId,
      reviewReceiptId: approvedReview.receiptId,
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    });
    await db.from("accelerator_deliverables").upsert({
      deliverable_id: collisionIds.deliverableId,
      tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      managed_object_id: "managed_object_demo_founder_004",
      proposal_id: proposal.proposalId,
      current_version_id: null,
      deliverable_kind: "bfn_founder_member_profile_summary",
      lifecycle_state: "draft",
      title: "Pre-existing durable deliverable id",
      artifact_ref: collisionIds.artifactRef,
      source_refs_json: [],
      primitive_run_ids_json: [],
      created_at: "2026-05-20T00:14:45+00:00",
      updated_at: "2026-05-20T00:14:45+00:00",
      delivered_at: null,
    });
    await expect(db.rpc("execute_accelerator_managed_object_runtime_proposal", {
      p_tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      p_proposal_id: proposal.proposalId,
      p_execution_id: directExecutionId,
      p_execution_kind: "deliverable",
      p_temporal_workflow_id: "collision-deliverable-workflow",
      p_input_hash: "collision-deliverable-input",
      p_output_hash: "collision-deliverable-output",
      p_emission_json: buildDirectDeliverableEmission({
        ...directEmissionBase,
        ids: collisionIds,
        primitiveRunIds: [happyPrimitiveRunId],
        temporalWorkflowId: "collision-deliverable-workflow",
      }),
      p_receipt_id: `runtime_receipt_collision_${randomUUID()}`,
      p_executed_at: "2026-05-20T00:14:50+00:00",
    })).rejects.toThrow(/Derived deliverable id already exists/);
    db.exec(`DELETE FROM public.accelerator_deliverables WHERE deliverable_id = '${collisionIds.deliverableId}';`);
    expect(db.rows("accelerator_managed_object_runtime_executions", {
      proposal_id: proposal.proposalId,
    })).toEqual([]);
    const executionWorkflowId = `runtime-proposal-execution-${randomUUID()}`;
    const execution = await runRuntimeProposalExecutionWorkflow({
      activities: createAcceleratorRuntimeProposalExecutionTemporalActivities({
        db: db as never,
        now: clock("2026-05-20T00:15"),
      }),
      inputHash: "approved-runtime-proposal-execution-input-hash",
      proposalId: proposal.proposalId,
      temporalWorkflowId: executionWorkflowId,
    });
    expect(execution).toMatchObject({
      status: "completed",
      proposalId: proposal.proposalId,
      executionKind: "deliverable",
    });
    expect(db.rows("accelerator_managed_object_runtime_executions", {
      proposal_id: proposal.proposalId,
    })).toEqual([
      expect.objectContaining({
        execution_id: execution.executionId,
        execution_kind: "deliverable",
        status: "emitted",
        temporal_workflow_id: executionWorkflowId,
        receipt_id: execution.receiptId,
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      }),
    ]);
    expect(db.rows("accelerator_managed_object_receipts", {
      receipt_id: execution.receiptId,
    })).toEqual([
      expect.objectContaining({
        receipt_kind: "runtime_proposal_execution",
        runtime_decision: "emitted",
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      }),
    ]);
    expect(readRecord(db.rows("accelerator_managed_object_receipts", {
      receipt_id: execution.receiptId,
    })[0]?.lineage_json)).toMatchObject({
      approvedReviewReceiptId: approvedReview.receiptId,
      executionId: execution.executionId,
      executionKind: "deliverable",
      managedObjectId: "managed_object_demo_founder_004",
      outputId: proposal.outputId,
      proposalId: proposal.proposalId,
      temporalWorkflowId: executionWorkflowId,
      toolId: "chatgpt",
    });
    const deliverables = db.rows("accelerator_deliverables", {
      proposal_id: proposal.proposalId,
    });
    expect(deliverables).toEqual([
      expect.objectContaining({
        deliverable_kind: "bfn_founder_member_profile_summary",
        lifecycle_state: "delivered",
        artifact_ref: expect.stringContaining("/deliverables/"),
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      }),
    ]);
    expect(deliverables[0]?.source_refs_json).toEqual(expect.arrayContaining([
      "source_ref:demo_founder_004:synthetic_questionnaire",
      `tool_output:${proposal.outputId}`,
    ]));
    expect(deliverables[0]?.primitive_run_ids_json).toEqual(expect.arrayContaining([
      happyPrimitiveRunId,
    ]));
    expect(deliverables[0]?.primitive_run_ids_json).not.toContain(unrelatedPrimitiveRunId);
    expect(db.rows("accelerator_deliverable_versions", {
      deliverable_id: deliverables[0]?.deliverable_id,
    })).toEqual([
      expect.objectContaining({
        status: "approved",
        artifact_ref: deliverables[0]?.artifact_ref,
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      }),
    ]);
    expect(db.rows("accelerator_deliverable_reviews", {
      deliverable_id: deliverables[0]?.deliverable_id,
    })).toEqual([
      expect.objectContaining({
        review_decision: "approved",
        review_receipt_id: approvedReview.receiptId,
        reviewer_actor_id: "operator_demo_001",
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      }),
    ]);
    expect(db.rows("accelerator_deliverable_emission_receipts", {
      deliverable_id: deliverables[0]?.deliverable_id,
    })).toEqual([
      expect.objectContaining({
        delivery_status: "delivered",
        managed_object_receipt_id: execution.receiptId,
        runtime_execution_id: execution.executionId,
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      }),
    ]);
    const retryExecutionWorkflowId = `runtime-proposal-execution-retry-${randomUUID()}`;
    const retryExecution = await runRuntimeProposalExecutionWorkflow({
      activities: createAcceleratorRuntimeProposalExecutionTemporalActivities({
        db: db as never,
        now: clock("2026-05-20T00:16"),
      }),
      inputHash: "approved-runtime-proposal-execution-retry-input-hash",
      proposalId: proposal.proposalId,
      temporalWorkflowId: retryExecutionWorkflowId,
    });
    expect(retryExecution.executionId).toBe(execution.executionId);
    expect(retryExecution.receiptId).toBe(execution.receiptId);
    expect(db.rows("accelerator_managed_object_runtime_executions", {
      proposal_id: proposal.proposalId,
    })).toEqual([
      expect.objectContaining({
        execution_id: execution.executionId,
        input_hash: "approved-runtime-proposal-execution-input-hash",
        receipt_id: execution.receiptId,
        temporal_workflow_id: executionWorkflowId,
      }),
    ]);
    expect(db.rows("accelerator_managed_object_receipts", {
      receipt_id: execution.receiptId,
    })).toEqual([
      expect.objectContaining({
        input_hash: "approved-runtime-proposal-execution-input-hash",
      }),
    ]);
    expect(readRecord(db.rows("accelerator_managed_object_receipts", {
      receipt_id: execution.receiptId,
    })[0]?.lineage_json)).toMatchObject({
      temporalWorkflowId: executionWorkflowId,
    });
    expect(db.rows("accelerator_deliverables", {
      proposal_id: proposal.proposalId,
    })).toHaveLength(1);
    db.exec("DELETE FROM public.accelerator_managed_object_runs WHERE run_id = 'managed_object_run_unrelated_deliverable_guard';");
    expect(db.rows("accelerator_managed_object_runtime_proposals", {
      proposal_id: proposal.proposalId,
    })).toEqual([
      expect.objectContaining({
        status: "approved",
      }),
    ]);
    await expect(reviewManagedObjectRuntimeProposal({
      db: db as never,
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      proposalId: proposal.proposalId,
      action: "approve",
      reviewerActorId: "operator_demo_002",
      now: clock("2026-05-20T00:16"),
    })).rejects.toThrow("not pending review");

    const rejectedReview = await reviewManagedObjectRuntimeProposal({
      db: db as never,
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      proposalId: duplicatePayloadProposal.proposalId,
      action: "reject",
      reviewerActorId: "operator_demo_001",
      note: "Reject the duplicate returned output from Production Console.",
      now: clock("2026-05-20T00:17"),
    });
    expect(rejectedReview).toMatchObject({
      action: "reject",
      proposalId: duplicatePayloadProposal.proposalId,
      runtimeDecision: "rejected",
      status: "rejected",
    });
    expect(db.rows("accelerator_managed_object_runtime_proposals", {
      proposal_id: duplicatePayloadProposal.proposalId,
    })).toEqual([
      expect.objectContaining({
        status: "rejected",
        reviewed_by: "operator_demo_001",
      }),
    ]);

    const replaySession = await launchCoarrayToolSession({
      db: db as never,
      auth: chatgptAuth,
      now: clock("2026-05-20T00:18"),
      scopeKind: "member",
      scopeId: "demo_founder_004",
      selectedContextPacketIds: ["packet_member_demo_founder_004"],
    });
    const replayProposal = await recordCoarrayToolSessionOutputProposal({
      db: db as never,
      sessionId: replaySession.sessionId,
      managedObjectId: "managed_object_demo_founder_004",
      outputKind: "deliverable_request",
      output: {
        memberId: "demo_founder_004",
        managedObjectId: "managed_object_demo_founder_004",
        summaryDraft: "Replay requested by production console after operator review.",
        citedContextReceiptId: memberContext.receiptId,
      },
      now: clock("2026-05-20T00:18"),
    });
    const replayReview = await reviewManagedObjectRuntimeProposal({
      db: db as never,
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      proposalId: replayProposal.proposalId,
      action: "request_replay",
      reviewerActorId: "operator_demo_001",
      note: "Supersede this proposal and request a replay before production effect.",
      now: clock("2026-05-20T00:19"),
    });
    expect(replayReview).toMatchObject({
      action: "request_replay",
      runtimeDecision: "replay_requested",
      status: "superseded",
    });
    expect(db.rows("accelerator_managed_object_runtime_proposals", {
      proposal_id: replayProposal.proposalId,
    })).toEqual([
      expect.objectContaining({
        status: "superseded",
        reviewed_by: "operator_demo_001",
      }),
    ]);
    expect(db.rows("accelerator_managed_object_runs", {
      managed_object_id: "managed_object_demo_founder_004",
    })).toHaveLength(1);

    const escalationSession = await launchCoarrayToolSession({
      db: db as never,
      auth: chatgptAuth,
      now: clock("2026-05-20T00:20"),
      scopeKind: "member",
      scopeId: "demo_founder_004",
      selectedContextPacketIds: ["packet_member_demo_founder_004"],
    });
    const escalationProposal = await recordCoarrayToolSessionOutputProposal({
      db: db as never,
      sessionId: escalationSession.sessionId,
      managedObjectId: "managed_object_demo_founder_004",
      outputKind: "deliverable_request",
      output: {
        memberId: "demo_founder_004",
        managedObjectId: "managed_object_demo_founder_004",
        summaryDraft: "Escalation path proof from Production Console.",
        citedContextReceiptId: memberContext.receiptId,
      },
      now: clock("2026-05-20T00:20"),
    });
    const escalationReview = await reviewManagedObjectRuntimeProposal({
      db: db as never,
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      proposalId: escalationProposal.proposalId,
      action: "escalate",
      reviewerActorId: "operator_demo_001",
      note: "Escalate before final approval.",
      now: clock("2026-05-20T00:21"),
    });
    expect(escalationReview).toMatchObject({
      action: "escalate",
      runtimeDecision: "escalated",
      status: "pending_review",
    });
    expect(db.rows("accelerator_managed_object_runtime_proposals", {
      proposal_id: escalationProposal.proposalId,
    })).toEqual([
      expect.objectContaining({
        status: "pending_review",
        reviewed_at: null,
        reviewed_by: null,
      }),
    ]);
    expect(db.rows("accelerator_tool_sessions", {
      session_id: escalationSession.sessionId,
    })).toEqual([
      expect.objectContaining({
        status: "proposal_pending",
      }),
    ]);
    const approvedAfterEscalation = await reviewManagedObjectRuntimeProposal({
      db: db as never,
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      proposalId: escalationProposal.proposalId,
      action: "approve",
      reviewerActorId: "operator_demo_002",
      note: "Approve after escalation review.",
      now: clock("2026-05-20T00:22"),
    });
    expect(approvedAfterEscalation).toMatchObject({
      action: "approve",
      runtimeDecision: "approved",
      status: "approved",
    });
    expect(readRecord(db.rows("accelerator_managed_object_runtime_proposals", {
      proposal_id: escalationProposal.proposalId,
    })[0]?.lineage_json).productionConsoleReviewHistory).toHaveLength(2);

    const claudeSession = await launchCoarrayToolSession({
      db: db as never,
      auth: {
        tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
        actorId: "demo_internal_user_claude",
        toolId: "claude",
        grantId: `grant_${SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID}_claude_context`,
      },
      now: clock("2026-05-20T00:08"),
      scopeKind: "member",
      scopeId: "demo_founder_004",
      selectedContextPacketIds: ["packet_member_demo_founder_004"],
    });
    await expectDeniedToolOutputAttempt(db, {
      expectedMessage: "deliverable.request",
      managedObjectId: "managed_object_demo_founder_004",
      output: { memberId: "demo_founder_004", managedObjectId: "managed_object_demo_founder_004" },
      outputKind: "deliverable_request",
      sessionId: claudeSession.sessionId,
    });

    const sourceSession = await launchCoarrayToolSession({
      db: db as never,
      auth: chatgptAuth,
      now: clock("2026-05-20T00:09"),
      scopeKind: "member",
      scopeId: "demo_founder_004",
      selectedContextPacketIds: ["packet_member_demo_founder_004"],
    });
    await expectDeniedToolOutputAttempt(db, {
      expectedMessage: "source.submit",
      managedObjectId: "managed_object_demo_founder_004",
      output: { memberId: "demo_founder_004", sourceRef: "source_ref:synthetic_returned_attachment" },
      outputKind: "source_attachment",
      sessionId: sourceSession.sessionId,
    });

    const runtimeProposalSession = await launchCoarrayToolSession({
      db: db as never,
      auth: chatgptAuth,
      now: clock("2026-05-20T00:10"),
      scopeKind: "member",
      scopeId: "demo_founder_004",
      selectedContextPacketIds: ["packet_member_demo_founder_004"],
    });
    await expectDeniedToolOutputAttempt(db, {
      expectedMessage: "runtime.proposal",
      managedObjectId: "managed_object_demo_founder_004",
      output: { memberId: "demo_founder_004", requestedAction: "synthetic runtime proposal" },
      outputKind: "proposal",
      sessionId: runtimeProposalSession.sessionId,
    });

    const mismatchedSession = await launchCoarrayToolSession({
      db: db as never,
      auth: chatgptAuth,
      now: clock("2026-05-20T00:11"),
      scopeKind: "member",
      scopeId: "demo_founder_004",
      selectedContextPacketIds: ["packet_member_demo_founder_004"],
    });
    await expectDeniedToolOutputAttempt(db, {
      expectedMessage: "does not match",
      managedObjectId: "managed_object_demo_founder_008",
      output: { memberId: "demo_founder_008", managedObjectId: "managed_object_demo_founder_008" },
      outputKind: "deliverable_request",
      sessionId: mismatchedSession.sessionId,
    });

    const endedSession = await launchCoarrayToolSession({
      db: db as never,
      auth: chatgptAuth,
      now: clock("2026-05-20T00:12"),
      scopeKind: "member",
      scopeId: "demo_founder_004",
      selectedContextPacketIds: ["packet_member_demo_founder_004"],
    });
    await db
      .from("accelerator_tool_sessions")
      .update({ ended_at: "2026-05-20T00:12:30.000Z", status: "ended" })
      .eq("session_id", endedSession.sessionId);
    await expectDeniedToolOutputAttempt(db, {
      expectedMessage: "running active session",
      managedObjectId: "managed_object_demo_founder_004",
      output: { memberId: "demo_founder_004", managedObjectId: "managed_object_demo_founder_004" },
      outputKind: "deliverable_request",
      sessionId: endedSession.sessionId,
    });

    const unboundPacketSession = await launchCoarrayToolSession({
      db: db as never,
      auth: chatgptAuth,
      now: clock("2026-05-20T00:14"),
      scopeKind: "member",
      scopeId: "demo_founder_004",
      selectedContextPacketIds: ["packet_member_demo_founder_004"],
    });
    await db
      .from("accelerator_tenant_context_packets")
      .update({
        packet_json: {
          memberId: "demo_founder_004",
          founderName: "Demo Founder 004",
        },
      })
      .eq("packet_id", "packet_member_demo_founder_004");
    await expectDeniedToolOutputAttempt(db, {
      expectedMessage: "does not bind a managed object",
      managedObjectId: "managed_object_demo_founder_004",
      output: { memberId: "demo_founder_004", managedObjectId: "managed_object_demo_founder_004" },
      outputKind: "deliverable_request",
      sessionId: unboundPacketSession.sessionId,
    });

    const failedWorkflowId = `managed-object-real-db-failed-${randomUUID()}`;
    await expect(runManagedObjectWorkflow({
      activities: {
        ...createAcceleratorManagedObjectTemporalActivities({
          db: db as never,
          now: clock("2026-05-20T00:06"),
        }),
        advance_managed_object_state: async () => {
          throw ApplicationFailure.nonRetryable("synthetic migrated-db post-run failure", "SyntheticPostRunFailure");
        },
      },
      inputHash: "real-db-temporal-failure-input-hash",
      managedObjectId: "managed_object_demo_founder_008",
      temporalWorkflowId: failedWorkflowId,
    })).rejects.toThrow();
    expect(db.rows("accelerator_managed_object_runs", {
      input_hash: "real-db-temporal-failure-input-hash",
    })).toEqual([
      expect.objectContaining({
        status: "failed",
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
        temporal_workflow_id: failedWorkflowId,
      }),
    ]);
    expect(db.rows("accelerator_managed_object_activity_records", {
      temporal_workflow_id: failedWorkflowId,
    }).sort((left, right) => String(right.activity_name).localeCompare(String(left.activity_name)))).toEqual([
      expect.objectContaining({ activity_name: "record_managed_object_run", status: "succeeded" }),
      expect.objectContaining({ activity_name: "fail_managed_object_run", status: "failed" }),
    ]);
  }, 60_000);
});

function proveDatabaseConstraints(dbUrl: string) {
  expectPsqlFailure(dbUrl, `
INSERT INTO public.accelerator_managed_object_runs (
  run_id,
  tenant_id,
  managed_object_id,
  temporal_workflow_id,
  action,
  from_state,
  target_state,
  primitive_run_id,
  input_hash,
  output_hash,
  status
) VALUES (
  'constraint_missing_tenant_uuid',
  'tenant_demo_accelerator',
  'managed_object_demo_founder_004',
  'constraint_workflow',
  'run_ai_profile_summary',
  'ready_for_enrichment',
  'enrichment_running',
  'primitive_constraint',
  'constraint_input',
  'constraint_output',
  'recorded'
);
`, /null value in column "tenant_uuid"/i);

  expectPsqlFailure(dbUrl, `
INSERT INTO public.accelerator_managed_object_runs (
  run_id,
  tenant_id,
  tenant_uuid,
  managed_object_id,
  temporal_workflow_id,
  action,
  from_state,
  target_state,
  primitive_run_id,
  input_hash,
  output_hash,
  status
) VALUES (
  'constraint_bad_tenant_uuid',
  'tenant_demo_accelerator',
  '00000000-0000-4000-8000-000000009999'::uuid,
  'managed_object_demo_founder_004',
  'constraint_workflow',
  'run_ai_profile_summary',
  'ready_for_enrichment',
  'enrichment_running',
  'primitive_constraint',
  'constraint_input',
  'constraint_output',
  'recorded'
);
`, /foreign key constraint/i);

  expectPsqlFailure(dbUrl, `
BEGIN;
SET LOCAL ROLE authenticated;
INSERT INTO public.accelerator_managed_object_runs (
  run_id,
  tenant_id,
  tenant_uuid,
  managed_object_id,
  temporal_workflow_id,
  action,
  from_state,
  target_state,
  primitive_run_id,
  input_hash,
  output_hash,
  status
) VALUES (
  'constraint_authenticated_write',
  'tenant_demo_accelerator',
  '${SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID}'::uuid,
  'managed_object_demo_founder_004',
  'constraint_workflow',
  'run_ai_profile_summary',
  'ready_for_enrichment',
  'enrichment_running',
  'primitive_constraint',
  'constraint_input',
  'constraint_output',
  'recorded'
);
ROLLBACK;
`, /permission denied|row-level security/i);
}

async function expectDeniedToolOutputAttempt(db: PsqlSupabaseAdapter, args: {
  expectedMessage: string;
  managedObjectId: string;
  output: Record<string, unknown>;
  outputKind: "proposal" | "deliverable_request" | "source_attachment";
  sessionId: string;
}) {
  await expect(recordCoarrayToolSessionOutputProposal({
    db: db as never,
    managedObjectId: args.managedObjectId,
    now: clock("2026-05-20T00:13"),
    output: args.output,
    outputKind: args.outputKind,
    sessionId: args.sessionId,
  })).rejects.toThrow(args.expectedMessage);

  expect(db.rows("accelerator_tool_session_outputs", {
    session_id: args.sessionId,
  })).toEqual([]);
  expect(db.rows("accelerator_managed_object_runtime_proposals", {
    session_id: args.sessionId,
  })).toEqual([]);
  const deniedReceipts = db.rows("accelerator_managed_object_receipts", {
    receipt_kind: "tool_output_runtime_proposal_denied",
  }).filter((row) => (
    readRecord(row.lineage_json).sessionId === args.sessionId
  ));
  expect(deniedReceipts).toEqual([
    expect.objectContaining({
      managed_object_id: args.managedObjectId,
      runtime_decision: "denied",
      tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
    }),
  ]);
}

async function proveAllSeededObjectsAreAllowedOrBlocked(db: PsqlSupabaseAdapter) {
  const activities = createAcceleratorManagedObjectTemporalActivities({
    db: db as never,
    now: clock("2026-05-20T00:07"),
  });
  const objects = db.rows("accelerator_managed_objects", {
    tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
  });
  const decisions = await Promise.all(objects.map(async (object) => {
    const managedObjectId = String(object.managed_object_id);
    const context = await activities.load_managed_object_runtime_context({
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      managedObjectId,
      archetypeId: "bfn_founder_member_object",
      requestedAction: "run_ai_profile_summary",
      targetState: "enrichment_running",
      actorId: "operator_demo_001",
      inputHash: `policy-${managedObjectId}`,
      temporalWorkflowId: `policy-${managedObjectId}`,
    });
    const decision = await activities.derive_managed_object_action_decision(context);
    return {
      managedObjectId,
      state: object.current_state,
      allowed: decision.allowed,
      reason: decision.reason,
    };
  }));

  expect(decisions).toHaveLength(20);
  expect(decisions
    .filter((decision) => decision.allowed)
    .sort((left, right) => left.managedObjectId.localeCompare(right.managedObjectId))).toEqual([
    expect.objectContaining({ managedObjectId: "managed_object_demo_founder_004", state: "ready_for_enrichment" }),
    expect.objectContaining({ managedObjectId: "managed_object_demo_founder_008", state: "ready_for_enrichment" }),
    expect.objectContaining({ managedObjectId: "managed_object_demo_founder_012", state: "ready_for_enrichment" }),
    expect.objectContaining({ managedObjectId: "managed_object_demo_founder_016", state: "ready_for_enrichment" }),
  ]);
  expect(decisions.filter((decision) => !decision.allowed)).toHaveLength(16);
}

async function runManagedObjectWorkflow(args: {
  activities: ReturnType<typeof createAcceleratorManagedObjectTemporalActivities>;
  inputHash: string;
  managedObjectId: string;
  temporalWorkflowId: string;
}) {
  const temporalAddress = process.env.TEMPORAL_ADDRESS ?? "localhost:7233";
  const namespace = process.env.TEMPORAL_NAMESPACE ?? "default";
  const taskQueue = `accelerator-managed-object-db-${randomUUID()}`;
  const connection = await Connection.connect({ address: temporalAddress });
  const nativeConnection = await NativeConnection.connect({ address: temporalAddress });
  const client = new Client({ connection, namespace });
  const worker = await Worker.create({
    connection: nativeConnection,
    namespace,
    taskQueue,
    workflowsPath: getAcceleratorTemporalWorkflowsPath(),
    activities: args.activities,
  });
  try {
    return await worker.runUntil(async () => (
      client.workflow.execute(ACCELERATOR_MANAGED_OBJECT_LIFECYCLE_TEMPORAL_WORKER_WORKFLOW, {
        args: [{
          tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
          managedObjectId: args.managedObjectId,
          archetypeId: "bfn_founder_member_object",
          requestedAction: "run_ai_profile_summary",
          targetState: "enrichment_running",
          actorId: "operator_demo_001",
          inputHash: args.inputHash,
          temporalWorkflowId: args.temporalWorkflowId,
        }],
        taskQueue,
        workflowId: args.temporalWorkflowId,
      })
    ));
  } finally {
    await nativeConnection.close();
    await connection.close();
  }
}

async function runRuntimeProposalExecutionWorkflow(args: {
  activities: ReturnType<typeof createAcceleratorRuntimeProposalExecutionTemporalActivities>;
  inputHash: string;
  proposalId: string;
  temporalWorkflowId: string;
}) {
  const temporalAddress = process.env.TEMPORAL_ADDRESS ?? "localhost:7233";
  const namespace = process.env.TEMPORAL_NAMESPACE ?? "default";
  const taskQueue = `accelerator-runtime-proposal-execution-${randomUUID()}`;
  const connection = await Connection.connect({ address: temporalAddress });
  const nativeConnection = await NativeConnection.connect({ address: temporalAddress });
  const client = new Client({ connection, namespace });
  const worker = await Worker.create({
    connection: nativeConnection,
    namespace,
    taskQueue,
    workflowsPath: getAcceleratorTemporalWorkflowsPath(),
    activities: args.activities,
  });
  try {
    return await worker.runUntil(async () => (
      client.workflow.execute(ACCELERATOR_RUNTIME_PROPOSAL_EXECUTION_TEMPORAL_WORKER_WORKFLOW, {
        args: [{
          tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
          proposalId: args.proposalId,
          actorId: "operator_demo_001",
          inputHash: args.inputHash,
          temporalWorkflowId: args.temporalWorkflowId,
        }],
        taskQueue,
        workflowId: args.temporalWorkflowId,
      })
    ));
  } finally {
    await nativeConnection.close();
    await connection.close();
  }
}

function clock(prefix: string) {
  let tick = 0;
  return () => `${prefix}:${String(tick++).padStart(2, "0")}.000Z`;
}

function deriveRuntimeDeliverableIds(args: {
  executionId: string;
  proposalId: string;
  reviewReceiptId: string;
  tenantId: string;
}) {
  const deliverableId = `deliverable_${md5(`${args.tenantId}:${args.proposalId}:${args.executionId}`)}`;
  const versionId = `deliverable_version_${md5(`${deliverableId}:1`)}`;
  const reviewId = `deliverable_review_${md5(`${versionId}:${args.reviewReceiptId}`)}`;
  const deliveryReceiptId = `deliverable_receipt_${md5(`${deliverableId}:${versionId}:${args.executionId}`)}`;
  return {
    artifactRef: `coarray://artifacts/${args.tenantId}/deliverables/${deliverableId}/v1.json`,
    deliverableId,
    deliveryReceiptId,
    reviewId,
    versionId,
  };
}

function deriveRuntimeExecutionId(args: {
  executionKind: "deliverable" | "questionnaire" | "portal_update" | "writeback";
  outputId: string;
  proposalId: string;
  tenantId: string;
}) {
  return `runtime_execution_${md5(`${args.tenantId}:${args.proposalId}:${args.outputId}:${args.executionKind}`)}`;
}

function buildDirectDeliverableEmission(args: {
  ids: ReturnType<typeof deriveRuntimeDeliverableIds>;
  approvedReviewReceiptId: string;
  content: Record<string, unknown>;
  deliveryTargetRef: string;
  executionId: string;
  executionKind: "deliverable";
  managedObjectId: string;
  memberId: string;
  output: Record<string, unknown>;
  outputId: string;
  primitiveRunIds: readonly string[];
  proposalId: string;
  requestedAction: string;
  reviewNote: string | null;
  sessionId: string;
  sourceRefs: readonly string[];
  targetState: string;
  temporalWorkflowId: string;
  title: string;
  toolId: string;
}) {
  return {
    schema: "coarray.runtime_proposal_emission",
    version: 1,
    approvedReviewReceiptId: args.approvedReviewReceiptId,
    deliverable: {
      artifactRef: args.ids.artifactRef,
      content: args.content,
      deliverableId: args.ids.deliverableId,
      deliverableKind: "bfn_founder_member_profile_summary",
      deliveryReceiptId: args.ids.deliveryReceiptId,
      deliveryTargetRef: args.deliveryTargetRef,
      primitiveRunIds: args.primitiveRunIds,
      reviewId: args.ids.reviewId,
      ...(args.reviewNote ? { reviewNote: args.reviewNote } : {}),
      reviewerActorId: "operator_demo_001",
      reviewReceiptId: args.approvedReviewReceiptId,
      sourceRefs: args.sourceRefs,
      title: args.title,
      versionId: args.ids.versionId,
    },
    executionId: args.executionId,
    executionKind: args.executionKind,
    managedObjectId: args.managedObjectId,
    memberId: args.memberId,
    output: args.output,
    outputId: args.outputId,
    proposalId: args.proposalId,
    requestedAction: args.requestedAction,
    sessionId: args.sessionId,
    targetState: args.targetState,
    temporalWorkflowId: args.temporalWorkflowId,
    toolId: args.toolId,
  };
}

function md5(value: string) {
  return createHash("md5").update(value).digest("hex");
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function readStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

function uniqueStrings(values: readonly string[]) {
  return [...new Set(values.filter((value) => value.trim().length > 0))];
}
