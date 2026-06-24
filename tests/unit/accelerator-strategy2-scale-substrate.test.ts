import { describe, expect, it } from "vitest";
import {
  AcceleratorPrimitiveRuntime,
  assertAcceleratorPrimitiveKnownRelease,
  assertAcceleratorPrimitiveResourceAccess,
  buildAcceleratorPrimitiveErrorSemantics,
  buildAcceleratorPrimitiveMcpToolsListChangedNotification,
  buildAcceleratorPrimitiveRelease,
  buildAcceleratorPrimitiveTimeMarkers,
  buildAcceleratorProjectionStaleMarker,
  buildAcceleratorProjectionStatusSet,
  buildAcceleratorRetrievalPlan,
  buildAcceleratorResourceRegistryManifest,
  compareAcceleratorRetrievalTimes,
  orderByAcceleratorRetrievalPlan,
  type AcceleratorPrimitiveRunRecord,
} from "@/lib/accelerator/primitives";
import { buildAcceleratorPortalBlockStreamPacket } from "@/lib/accelerator/portal-block-stream";

describe("accelerator Strategy2 scale substrate", () => {
  it("passes named resource handles through primitive runtime records and handlers", async () => {
    const runtime = new AcceleratorPrimitiveRuntime();
    const records: AcceleratorPrimitiveRunRecord[] = [];

    const result = await runtime.run({
      primitiveId: "accelerator.mutate.profile",
      actor: { actorId: "operator-1", actorClass: "operator", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "operator" },
      input: { field: "bio", value: "Updated" },
      store: {
        rememberIdempotency: () => undefined,
        recordRun: (record) => {
          records.push(record);
        },
      },
      handler: (_input, context) => {
        const portalState = context.resources.find((handle) => handle.resourceId === "resource.portal_state_store");
        return {
          resourceId: assertAcceleratorPrimitiveResourceAccess({
            handle: portalState!,
            access: "write",
          }).resourceId,
        };
      },
    });

    expect(result).toEqual({ resourceId: "resource.portal_state_store" });
    expect(records[0]?.resourceHandles.map((handle) => handle.resourceId)).toEqual(expect.arrayContaining([
      "resource.portal_state_store",
      "resource.next_data_cache",
    ]));
    expect(records[0]?.resourceHandles.every((handle) => handle.rateLimitClass)).toBe(true);
  });

  it("tracks pack/widget/vector/MCP/records as derived projections over canonical runs", () => {
    const projections = buildAcceleratorProjectionStatusSet({
      tenantId: "tenant-1",
      portalId: "portal-1",
      sourcePrimitiveRunId: "run-1",
      sourceWorkflowRunId: "workflow-1",
      sourceEventId: "event-1",
      releaseId: "release-1",
      inputHash: "input-hash",
      occurredAt: "2026-05-16T10:00:00.000Z",
      acceptedAt: "2026-05-16T10:00:01.000Z",
    });
    const stale = buildAcceleratorProjectionStaleMarker({
      projection: projections.find((entry) => entry.projectionKind === "vector")!,
      reason: "embedding job failed",
      errorClass: "vector",
      failedAt: "2026-05-16T10:01:00.000Z",
    });

    expect(projections.map((entry) => entry.projectionKind)).toEqual(["pack", "widget", "vector", "mcp", "records"]);
    expect(projections.every((entry) => entry.sourcePrimitiveRunId === "run-1" && entry.releaseId === "release-1"))
      .toBe(true);
    expect(stale).toMatchObject({
      visibleState: "stale",
      projectionKind: "vector",
      reason: "embedding job failed",
      retryable: true,
    });
  });

  it("separates primitive time markers from freshness ranking semantics", () => {
    const markers = buildAcceleratorPrimitiveTimeMarkers({
      occurredAt: "2026-05-16T10:00:00.000Z",
      acceptedAt: "2026-05-16T10:00:01.000Z",
      startedAt: "2026-05-16T10:00:02.000Z",
      completedAt: "2026-05-16T10:00:03.000Z",
      indexedAt: "2026-05-16T09:59:00.000Z",
      advertisedAt: "2026-05-16T10:00:04.000Z",
    });
    const freshness = compareAcceleratorRetrievalTimes(markers);

    expect(markers.schema).toBe("accelerator.primitive_time_markers");
    expect(freshness).toMatchObject({
      fresh: false,
      freshnessWarnings: ["projection_indexed_before_event", "vector_not_embedded"],
    });
  });

  it("uses source event, workflow, actor, occurred time, and release in stream identity", () => {
    const left = buildAcceleratorPortalBlockStreamPacket({
      streamId: "questionnaire:q1:req1:event-1:submitted",
      streamKind: "questionnaire_response",
      portalId: "portal-1",
      tenantId: "tenant-1",
      source: "questionnaire",
      sourceEventId: "event-1",
      workflowRunId: "workflow-1",
      actorId: "founder-1",
      occurredAt: "2026-05-16T10:00:00.000Z",
      primitiveReleaseId: "release-1",
      generatedAt: "2026-05-16T10:00:01.000Z",
      tokens: [{ kind: "questionnaire_block", blockId: "answer-1", label: "Traction", value: "Signed pilots." }],
    });
    const right = buildAcceleratorPortalBlockStreamPacket({
      streamId: "questionnaire:q1:req1:event-2:submitted",
      streamKind: "questionnaire_response",
      portalId: "portal-1",
      tenantId: "tenant-1",
      source: "questionnaire",
      sourceEventId: "event-2",
      workflowRunId: "workflow-2",
      actorId: "founder-1",
      occurredAt: "2026-05-16T10:05:00.000Z",
      primitiveReleaseId: "release-1",
      generatedAt: "2026-05-16T10:05:01.000Z",
      tokens: [{ kind: "questionnaire_block", blockId: "answer-1", label: "Traction", value: "Signed pilots." }],
    });

    expect(left.streamId).not.toBe(right.streamId);
    expect(left.headHash).not.toBe(right.headHash);
    expect(left).toMatchObject({
      sourceEventId: "event-1",
      workflowRunId: "workflow-1",
      actorId: "founder-1",
      occurredAt: "2026-05-16T10:00:00.000Z",
      primitiveReleaseId: "release-1",
    });
  });

  it("emits release-aware MCP tools/list_changed notifications and one retrieval plan", () => {
    const notification = buildAcceleratorPrimitiveMcpToolsListChangedNotification({
      reason: "policy_changed",
      actorPermissionClasses: ["accelerator.document.write"],
      generatedAt: "2026-05-16T10:00:00.000Z",
    });
    const plan = buildAcceleratorRetrievalPlan({
      query: "Which document proves latest traction?",
      tenantId: "tenant-1",
      portalId: "portal-1",
      actorClass: "operator",
      surface: "ai",
      redactionMode: "redacted",
      maxEvidenceItems: 10,
      indexedAt: "2026-05-16T10:00:00.000Z",
      embeddedAt: "2026-05-16T10:00:01.000Z",
    });
    const ordered = orderByAcceleratorRetrievalPlan(plan, [
      { source: "portal_ledger", id: "ledger" },
      { source: "document_index", id: "document" },
      { source: "portal_block_index", id: "pocket" },
    ]);

    expect(notification).toMatchObject({
      method: "notifications/tools/list_changed",
      params: {
        reason: "policy_changed",
        toolNames: expect.arrayContaining(["accelerator_ingest_document_upload"]),
      },
    });
    expect(plan).toMatchObject({
      schema: "accelerator.retrieval_plan",
      intent: "document_grounded",
      scope: { tenantId: "tenant-1", portalId: "portal-1", actorClass: "operator", surface: "ai" },
      evidenceBudget: { maxPockets: 10, maxChunks: 5 },
      outputs: { blockPockets: true, documentChunks: true, ledgerEvents: true, citations: true },
    });
    expect(ordered.map((entry) => entry.id)).toEqual(["document", "pocket", "ledger"]);
  });

  it("publishes resource versions, product error semantics, and known-release gates", () => {
    const registry = buildAcceleratorResourceRegistryManifest();
    const release = buildAcceleratorPrimitiveRelease({ createdAt: "2026-05-16T10:00:00.000Z" });
    const error = buildAcceleratorPrimitiveErrorSemantics({
      primitiveId: "accelerator.index.document_context",
      errorClass: "vector",
      retryableErrorClasses: ["vector"],
    });

    expect(registry.resources.every((resource) => resource.rateLimitClass && resource.observabilityLabels.length > 0))
      .toBe(true);
    expect(release.resourceBindingVersions["resource.vector_store"]).toBe("2026-05-16.1");
    expect(release).toMatchObject({
      workflowStateModel: { selectedModel: "database_block_runs" },
      aiModelPolicyManifest: { schema: "accelerator.primitive_model_policy_manifest" },
      vectorRelease: { schema: "accelerator.vector_governance" },
    });
    expect(error).toMatchObject({
      retryable: true,
      productState: "retrying_or_stale",
    });
    expect(assertAcceleratorPrimitiveKnownRelease({
      release,
      knownReleaseIds: [release.releaseId],
      expectedManifestHash: release.manifestHash,
    })).toEqual({ allowed: true, reason: null, releaseId: release.releaseId });
    expect(assertAcceleratorPrimitiveKnownRelease({ release, knownReleaseIds: ["other-release"] }))
      .toMatchObject({ allowed: false, reason: "unknown_release" });
  });
});
