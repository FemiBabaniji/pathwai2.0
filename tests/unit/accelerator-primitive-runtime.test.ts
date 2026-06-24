import { describe, expect, it } from "vitest";
import {
  AcceleratorPrimitiveRuntime,
  buildAcceleratorPrimitiveMcpResource,
  buildAcceleratorPrimitiveRelease,
  buildAcceleratorPrimitiveReleaseMcpResource,
  buildAcceleratorUnifiedCacheInvalidation,
  buildAcceleratorWorkflowBlockRun,
  buildAcceleratorWorkflowRun,
  createBestEffortSupabasePrimitiveReleaseStore,
  createInMemoryAcceleratorPlatformOperationStore,
  createInMemoryAcceleratorPolicyGateVerifier,
  createSupabasePrimitiveRunStore,
  ensureAcceleratorPrimitiveRuntimeRelease,
  getAcceleratorPrimitiveContract,
  listAcceleratorPrimitiveMcpTools,
  listAcceleratorResources,
  registerAcceleratorPlatformOperationPrimitiveHandlers,
  resolveAcceleratorPrimitiveCacheTags,
  subscribeAcceleratorPrimitiveProcessCacheInvalidation,
  type AcceleratorPrimitiveRunRecord,
  type AcceleratorWorkflowBlockRun,
  type AcceleratorWorkflowRun,
} from "@/lib/accelerator/primitives";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

describe("accelerator primitive runtime", () => {
  it("executes registered primitives through policy, run records, and cache invalidation", async () => {
    const runtime = new AcceleratorPrimitiveRuntime();
    const records: AcceleratorPrimitiveRunRecord[] = [];
    const workflowRuns: AcceleratorWorkflowRun[] = [];
    const workflowBlocks: AcceleratorWorkflowBlockRun[] = [];
    const invalidated: string[][] = [];
    const unsubscribe = subscribeAcceleratorPrimitiveProcessCacheInvalidation((tags) => invalidated.push([...tags]));

    runtime.register("accelerator.mutate.profile", async (input, context) => ({
      input,
      runId: context.runId,
      releaseId: context.release.releaseId,
    }));

    const result = await runtime.run({
      primitiveId: "accelerator.mutate.profile",
      actor: { actorId: "actor-1", actorClass: "founder", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "portal" },
      input: { field: "bio", value: "Updated" },
      store: {
        rememberIdempotency: () => undefined,
        recordRun: (record) => {
          records.push(record);
        },
      },
      workflow: {
        workflowDefinitionId: "accelerator.workflow.profile_mutation",
        blockType: "profile_mutation.apply",
        parentPocketRef: "community/tenant-1/portal-1/profile",
        store: {
          recordWorkflowRun: (record) => {
            workflowRuns.push(record);
          },
          recordBlockRun: (record) => {
            workflowBlocks.push(record);
          },
        },
      },
    });

    unsubscribe();

    expect(result).toMatchObject({ input: { field: "bio" }, releaseId: expect.stringContaining("accelerator-release") });
    expect(records.map((record) => record.status)).toEqual(["started", "succeeded"]);
    expect(records[1]?.cacheTags).toEqual(expect.arrayContaining([
      "accelerator-pack-core:tenant-1:portal-1",
      "accelerator-widget-projection:tenant-1:portal-1",
    ]));
    expect(workflowRuns.map((record) => record.status)).toEqual(["started", "succeeded"]);
    expect(workflowBlocks[0]).toMatchObject({
      primitiveId: "accelerator.mutate.profile",
      blockType: "profile_mutation.apply",
      parentPocketRef: "community/tenant-1/portal-1/profile",
      outputHash: expect.any(String),
    });
    expect(invalidated.at(-1)).toEqual(records[1]?.cacheTags);
  });

  it("builds one cache invalidation contract for Next, worker, MCP, and UI refresh", () => {
    const invalidation = buildAcceleratorUnifiedCacheInvalidation({
      tags: [
        "accelerator-pack-core:tenant-1:portal-1",
        "accelerator-block-pocket-index:tenant-1:portal-1",
      ],
      scope: {
        runtimeFamily: "accelerator",
        tenantId: "tenant-1",
        portalId: "portal-1",
        releaseId: "release-1",
      },
      redactionMode: "redacted",
    });

    expect(invalidation.nextTags).toContain("accelerator-pack-core:tenant-1:portal-1");
    expect(invalidation.workerCacheKeys[0]).toContain("accelerator:tenant-1:portal-1:release-1:redacted");
    expect(invalidation.mcpCacheTags).toEqual(["accelerator-block-pocket-index:tenant-1:portal-1"]);
    expect(invalidation.uiRefreshHints).toContain("ui-refresh:accelerator-pack-core:tenant-1:portal-1");
  });

  it("rejects policy and idempotency violations before handlers run", async () => {
    const runtime = new AcceleratorPrimitiveRuntime();
    let calls = 0;
    runtime.register("accelerator.mutate.profile", () => {
      calls += 1;
      return { ok: true };
    });

    await expect(runtime.run({
      primitiveId: "accelerator.mutate.profile",
      actor: { actorId: "actor-1", actorClass: "founder", tenantId: "tenant-2", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "portal" },
      input: { value: 1 },
    })).rejects.toThrow("tenant");

    await expect(runtime.run({
      primitiveId: "accelerator.mutate.profile",
      actor: {
        actorId: "actor-1",
        actorClass: "founder",
        tenantId: "tenant-1",
        portalId: "portal-1",
        permissionClasses: ["accelerator.document.read"],
      },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "portal" },
      input: { value: 1 },
    })).rejects.toThrow("lacks accelerator.profile.write");

    await runtime.run({
      primitiveId: "accelerator.mutate.profile",
      actor: { actorId: "actor-1", actorClass: "founder", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "portal" },
      input: { value: 1 },
      idempotencyKey: "same-action",
    });

    await expect(runtime.run({
      primitiveId: "accelerator.mutate.profile",
      actor: { actorId: "actor-1", actorClass: "founder", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "portal" },
      input: { value: 2 },
      idempotencyKey: "same-action",
    })).rejects.toThrow("different input");

    expect(calls).toBe(1);
  });

  it("requires a durable run store when recording mode is required", async () => {
    const runtime = new AcceleratorPrimitiveRuntime();
    runtime.register("accelerator.query.document_context_reuse", () => ({ status: "checked" }));

    await expect(runtime.run({
      primitiveId: "accelerator.query.document_context_reuse",
      actor: { actorId: "worker-1", actorClass: "worker", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "worker" },
      input: { contentHash: "hash-1" },
      recordingMode: "required",
    })).rejects.toThrow("requires a durable run store");

    const db = createSupabaseMock(() => ({ data: null, error: null }));
    await runtime.run({
      primitiveId: "accelerator.query.document_context_reuse",
      actor: { actorId: "worker-1", actorClass: "worker", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "worker" },
      input: { contentHash: "hash-1" },
      store: createSupabasePrimitiveRunStore(db as never),
      recordingMode: "required",
    });

    expect(findQuery(db.queries, "accelerator_primitive_runs", "select", (query) => (
      query.filters.some((filter) => filter.column === "idempotency_key")
    ))).toBeDefined();
    expect(findQuery(db.queries, "accelerator_primitive_runs", "upsert", (query) => (
      (query.values as Record<string, unknown>).status === "succeeded"
    ))).toBeDefined();
  });

  it("runs business-function primitive aliases through the canonical function executor", async () => {
    const runtime = new AcceleratorPrimitiveRuntime();
    const records: AcceleratorPrimitiveRunRecord[] = [];
    runtime.register("accelerator.function.execute", (input, context) => ({
      input,
      contractPrimitiveId: context.contract.primitiveId,
      permissionClass: context.contract.policyBinding.permissionClass,
    }));

    await expect(runtime.run({
      primitiveId: "function.bfn.prepare_sponsor_profile",
      actor: { actorId: "worker-1", actorClass: "worker", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "worker" },
      input: { functionId: "function.bfn.prepare_sponsor_profile", objectId: "managed-object-1" },
      policyGates: ["operator_approved_output"],
    })).rejects.toThrow("policy gate verifier");

    const result = await runtime.run({
      primitiveId: "function.bfn.prepare_sponsor_profile",
      actor: { actorId: "worker-1", actorClass: "worker", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "worker" },
      input: { functionId: "function.bfn.prepare_sponsor_profile", objectId: "managed-object-1" },
      policyGateEvidence: [{
        gate: "operator_approved_output",
        evidenceId: "review-decision-1",
        evidenceKind: "review_decision",
        status: "approved",
        source: "accelerator_review_items",
        verifiedAt: "2026-05-21T00:00:00.000Z",
      }],
      policyGateVerifier: createInMemoryAcceleratorPolicyGateVerifier({
        reviewDecisions: [{
          gate: "operator_approved_output",
          evidenceId: "review-decision-1",
          evidenceKind: "review_decision",
          status: "approved",
          source: "accelerator_review_decisions",
          verifiedAt: "2026-05-21T00:00:00.000Z",
          tenantId: "tenant-1",
          portalId: "portal-1",
        }],
      }),
      store: {
        rememberIdempotency: () => undefined,
        recordRun: (record) => {
          records.push(record);
        },
      },
    });

    expect(result).toMatchObject({
      contractPrimitiveId: "accelerator.function.execute",
      permissionClass: "accelerator.business_function.execute",
    });
    expect(records.map((record) => record.primitiveId)).toEqual([
      "function.bfn.prepare_sponsor_profile",
      "function.bfn.prepare_sponsor_profile",
    ]);
    expect(records.at(-1)?.resourceHandles.map((handle) => handle.resourceId)).toEqual(expect.arrayContaining([
      "resource.business_function_registry",
      "resource.object_projection_store",
    ]));
    expect(records.at(-1)?.metadata).toMatchObject({
      primitiveAlias: {
        aliasId: "function.bfn.prepare_sponsor_profile",
        canonicalPrimitiveId: "accelerator.function.execute",
      },
    });
  });

  it("executes platform-operation primitive families through structured handlers and receipts", async () => {
    const runtime = new AcceleratorPrimitiveRuntime();
    const store = createInMemoryAcceleratorPlatformOperationStore();
    expect(() => registerAcceleratorPlatformOperationPrimitiveHandlers(runtime, { store }))
      .toThrow("durable store");
    registerAcceleratorPlatformOperationPrimitiveHandlers(runtime, { store, allowEphemeralForTests: true });

    await runtime.run({
      primitiveId: "accelerator.external.bind_object",
      actor: { actorId: "operator-1", actorClass: "operator", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "operator" },
      input: {
        tenantId: "tenant-1",
        portalId: "portal-1",
        dataPlaneId: "data-plane-1",
        runtimeScopeId: "scope-1",
        sourceEventId: "source-event-1",
        objectId: "managed-object-1",
        objectClass: "member_profile",
        externalSystemId: "airtable-main",
        externalObjectId: "rec_123",
        authorityRuleSetId: "authority_rules_v1",
      },
    });
    const reviewOutput = await runtime.run<Record<string, unknown>, Record<string, unknown>>({
      primitiveId: "accelerator.review.open",
      actor: { actorId: "operator-1", actorClass: "operator", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "operator" },
      input: {
        tenantId: "tenant-1",
        portalId: "portal-1",
        managedObjectId: "managed-object-1",
        evidenceRefs: [{ refKind: "primitive_run", refId: "run-1", hash: "hash-1" }],
        reason: "review AI summary",
        requestedBy: "operator-1",
      },
    });
    await runtime.run({
      primitiveId: "accelerator.review.decide",
      actor: { actorId: "operator-1", actorClass: "operator", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "operator" },
      input: {
        tenantId: "tenant-1",
        portalId: "portal-1",
        reviewItemId: String(reviewOutput.reviewItemId),
        decision: "approve",
        reviewerId: "operator-1",
        notes: "Approved for sponsor output",
        approvedOutputRef: "output-1",
      },
    });
    await runtime.run({
      primitiveId: "accelerator.automation.rule_bind",
      actor: { actorId: "operator-1", actorClass: "operator", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "operator" },
      input: {
        tenantId: "tenant-1",
        portalId: "portal-1",
        trigger: "review.decided",
        action: { actionType: "primitive", primitiveId: "accelerator.truth.promote", payload: {} },
        policyGates: ["operator_approved_output"],
      },
    });

    const receipts = await store.listPlatformOperationReceipts({ tenantId: "tenant-1" });
    expect(receipts.map((receipt) => receipt.primitiveId)).toEqual([
      "accelerator.external.bind_object",
      "accelerator.review.open",
      "accelerator.review.decide",
      "accelerator.automation.rule_bind",
    ]);
    expect(receipts[0]?.output).toMatchObject({ status: "bound", bindingId: expect.any(String) });
    expect(receipts[1]?.output).toMatchObject({ status: "open", reviewItemId: expect.any(String) });
    expect(receipts[2]?.output).toMatchObject({ status: "approved", decisionId: expect.any(String) });
    expect(receipts[3]?.output).toMatchObject({ status: "bound", ruleId: expect.any(String) });
  });

  it("records failed derived projection statuses through the Supabase run store", async () => {
    const runtime = new AcceleratorPrimitiveRuntime();
    const db = createSupabaseMock(() => ({ data: null, error: null }));

    await expect(runtime.run({
      primitiveId: "accelerator.index.vector_context",
      actor: { actorId: "worker-1", actorClass: "worker", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "worker" },
      input: { sourceEventId: "event-1" },
      store: createSupabasePrimitiveRunStore(db as never),
      recordingMode: "required",
      handler: () => {
        throw new Error("projection cache failed");
      },
    })).rejects.toThrow("projection cache failed");

    expect(findQuery(db.queries, "accelerator_projection_statuses", "select", (query) => (
      query.filters.some((filter) => filter.column === "projection_key")
    ))).toBeDefined();
    expect(findQuery(db.queries, "accelerator_projection_statuses", "insert", (query) => {
      const values = query.values as Record<string, unknown>;
      return Boolean(values.status === "failed"
        && values.source_primitive_run_id
        && values.release_id
        && values.stale_reason === "projection cache failed");
    })).toBeDefined();
  });

  it("binds resources, releases, MCP metadata, cache tags, and workflow block records", () => {
    const contract = getAcceleratorPrimitiveContract("accelerator.index.document_context");
    const release = buildAcceleratorPrimitiveRelease({ createdAt: "2026-05-16T00:00:00.000Z" });
    const resources = listAcceleratorResources();
    const mcpResource = buildAcceleratorPrimitiveMcpResource({ generatedAt: "2026-05-16T00:00:00.000Z" });
    const tools = listAcceleratorPrimitiveMcpTools({ actorPermissionClasses: ["accelerator.document.write"] });
    const workflowRun = buildAcceleratorWorkflowRun({
      workflowDefinitionId: "accelerator.workflow.document_ingestion",
      workflowReleaseId: release.releaseId,
      actor: { actorId: "actor-1", actorClass: "worker", tenantId: "tenant-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "worker" },
      occurredAt: "2026-05-16T00:00:00.000Z",
    });
    const blockRun = buildAcceleratorWorkflowBlockRun({
      workflowRun,
      contract,
      input: { fileRef: "deck.pdf" },
      output: { status: "ready" },
      parentPocketRef: "community/tenant-1/portal-1/documents",
    });

    expect(resources.map((resource) => resource.resourceId)).toEqual(expect.arrayContaining([
      "resource.pack_store",
      "resource.document_context_store",
      "resource.mcp_adapter",
    ]));
    expect(release.manifestHash).toHaveLength(64);
    expect(JSON.parse(mcpResource.text).schema).toBe("accelerator.primitive_contract_manifest");
    expect(tools.map((tool) => tool.primitiveId)).toEqual(expect.arrayContaining([
      "accelerator.ingest.document_upload",
      "accelerator.ingest.document_delete",
      "accelerator.index.document_context",
    ]));
    expect(tools.map((tool) => tool.primitiveId)).not.toContain("accelerator.external.bind_object");
    expect(listAcceleratorPrimitiveMcpTools({
      actorPermissionClasses: ["accelerator.external_authority.write"],
      callablePrimitiveIds: ["accelerator.external.bind_object"],
    }).map((tool) => tool.primitiveId)).toContain("accelerator.external.bind_object");
    expect(resolveAcceleratorPrimitiveCacheTags(contract, { tenantId: "tenant-1", portalId: "portal-1" }))
      .toContain("accelerator-vector-source-context:tenant-1:portal-1");
    expect(blockRun).toMatchObject({
      workflowRunId: workflowRun.workflowRunId,
      primitiveId: "accelerator.index.document_context",
      outputHash: expect.any(String),
      parentPocketRef: "community/tenant-1/portal-1/documents",
    });
  });

  it("persists and advertises the primitive runtime release at boot", async () => {
    const db = createSupabaseMock(() => ({ data: null, error: null }));
    const release = await ensureAcceleratorPrimitiveRuntimeRelease({
      store: createBestEffortSupabasePrimitiveReleaseStore(db as never),
      createdAt: "2026-05-16T00:00:00.000Z",
    });
    const advertised = buildAcceleratorPrimitiveReleaseMcpResource({ generatedAt: "2026-05-16T00:00:00.000Z" });
    const releaseJson = JSON.parse(advertised.text) as Record<string, unknown>;

    expect(findQuery(db.queries, "accelerator_primitive_releases", "upsert", (query) => (
      (query.values as Record<string, unknown>).id === release.releaseId
      && (query.values as Record<string, unknown>).manifest_hash === release.manifestHash
    ))).toBeDefined();
    expect(releaseJson).toMatchObject({
      schema: "accelerator.primitive_release_advertisement",
      releaseId: release.releaseId,
      manifestHash: release.manifestHash,
      primitiveCount: release.primitiveManifest.counts.total,
    });
  });
});
