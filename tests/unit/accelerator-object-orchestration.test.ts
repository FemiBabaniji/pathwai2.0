import { describe, expect, it } from "vitest";
import { listAcceleratorPrimitiveContracts } from "@/lib/accelerator/packet/primitive-contracts";
import { getAcceleratorResource } from "@/lib/accelerator/primitives";
import { buildAcceleratorPrimitiveRelease } from "@/lib/accelerator/primitives/release";
import {
  assertAcceleratorBusinessFunctionProjectionOnly,
  assertAcceleratorObjectMcpProductionInputPolicy,
  buildAcceleratorObjectMcpResourceUri,
  buildAcceleratorObjectProjectionRecord,
  buildAcceleratorObjectWorkflowHistoryEntry,
  buildAcceleratorPortalObjectCandidate,
  buildAcceleratorProjectionCitation,
  buildAcceleratorSourceEvent,
  buildAcceleratorSourceEventReplayKey,
  deriveAcceleratorObjectSourceIdentities,
  listAcceleratorBusinessFunctions,
  listAcceleratorObjectMcpResources,
  listAcceleratorObjectMcpTools,
  listAcceleratorObjectProjectionChannels,
  listAcceleratorObjectWorkflowDefinitions,
  listAcceleratorSourceConnectors,
  patchAcceleratorPortalObject,
  persistAcceleratorSourceEvent,
  resolveAcceleratorPortalObjectIdentity,
} from "@/lib/accelerator/object-system";

describe("accelerator portal object orchestration", () => {
  it("captures source events with stable identity, hash, connector version, and persistence before mutation", async () => {
    const recorded: unknown[] = [];
    const sourceEvent = buildAcceleratorSourceEvent({
      sourceKind: "airtable",
      tenantId: "tenant_1",
      portalId: "portal_1",
      externalId: "rec_123",
      occurredAt: "2026-05-16T00:00:00.000Z",
      acceptedAt: "2026-05-16T00:00:01.000Z",
      normalizedPayload: {
        name: "Ada Founder",
        email: "ada@example.com",
        domain: "example.com",
      },
    });
    const duplicate = buildAcceleratorSourceEvent({
      sourceKind: "airtable",
      tenantId: "tenant_1",
      portalId: "portal_1",
      externalId: "rec_123",
      occurredAt: "2026-05-16T00:00:00.000Z",
      acceptedAt: "2026-05-16T00:00:01.000Z",
      normalizedPayload: sourceEvent.normalizedPayload,
    });

    await persistAcceleratorSourceEvent({
      recordSourceEvent: (event) => {
        recorded.push(event);
      },
    }, sourceEvent);

    expect(recorded).toEqual([sourceEvent]);
    expect(sourceEvent.sourceEventId).toBe(duplicate.sourceEventId);
    expect(sourceEvent.payloadHash).toHaveLength(64);
    expect(sourceEvent.sourceConnectorVersion).toMatch(/^2026-05-16/);
    expect(listAcceleratorSourceConnectors().map((connector) => connector.sourceKind)).toEqual(expect.arrayContaining([
      "airtable",
      "tally",
      "portal_upload",
      "document_workspace",
      "discord",
      "manual",
      "webhook",
      "csv",
      "mcp_import",
    ]));
  });

  it("resolves portal object identity into candidate, exact, conflict, or review-required states", () => {
    const sourceEvent = buildMemberSourceEvent();
    const candidate = buildAcceleratorPortalObjectCandidate({ sourceEvent, objectClass: "member" });
    const exact = resolveAcceleratorPortalObjectIdentity({
      sourceEvent,
      objectClass: "member",
      candidates: [candidate],
    });
    const newCandidate = resolveAcceleratorPortalObjectIdentity({
      sourceEvent,
      objectClass: "member",
      candidates: [],
    });
    const conflict = resolveAcceleratorPortalObjectIdentity({
      sourceEvent,
      objectClass: "member",
      candidates: [candidate, { ...candidate, objectId: "other_object" }],
    });
    const review = resolveAcceleratorPortalObjectIdentity({
      sourceEvent: buildAcceleratorSourceEvent({
        sourceKind: "manual",
        tenantId: "tenant_1",
        normalizedPayload: { note: "anonymous lead" },
      }),
      objectClass: "member",
      candidates: [],
    });

    expect(deriveAcceleratorObjectSourceIdentities(sourceEvent).map((identity) => identity.identityKind)).toEqual(expect.arrayContaining([
      "airtable_record_id",
      "email",
      "domain",
    ]));
    expect(exact.status).toBe("exact");
    expect(newCandidate.status).toBe("candidate");
    expect(conflict.status).toBe("conflict");
    expect(review.status).toBe("review_required");
  });

  it("declares business functions as primitive-backed projection-effect emitters", () => {
    const functions = listAcceleratorBusinessFunctions();
    const readiness = assertAcceleratorBusinessFunctionProjectionOnly("function.member.compute_readiness");

    expect(functions.map((businessFunction) => businessFunction.functionId)).toEqual(expect.arrayContaining([
      "function.member.compute_readiness",
      "function.member.match_mentor",
      "function.client.update_pipeline_stage",
      "function.portal.refresh_context",
      "function.document.extract_evidence",
      "function.request.materialize_questionnaire",
    ]));
    expect(readiness.primitiveId).toBe("accelerator.function.execute");
    expect(readiness.allowedObjectClasses).toEqual(["member", "honoree_member"]);
    expect(readiness.directWriteResourceIds).toEqual([]);
    expect(readiness.projectionEffects.every((effect) => effect.requiredLineage.includes("source_event"))).toBe(true);
  });

  it("defines replayable primitive workflow blocks with input and output hashes", () => {
    const sourceEvent = buildMemberSourceEvent();
    const object = buildAcceleratorPortalObjectCandidate({ sourceEvent, objectClass: "member" });
    const workflow = listAcceleratorObjectWorkflowDefinitions()
      .find((definition) => definition.workflowDefinitionId === "accelerator.workflow.member_object_lifecycle");
    const history = buildAcceleratorObjectWorkflowHistoryEntry({
      workflowDefinitionId: "accelerator.workflow.member_object_lifecycle",
      sourceEvent,
      object,
      primitiveRunId: "primitive_run_1",
      releaseId: "release_1",
      reason: "member readiness proof",
    });

    expect(workflow?.temporalReady).toBe(true);
    expect(workflow?.blocks.every((block) => block.requiresInputHash && block.requiresOutputHash)).toBe(true);
    expect(buildAcceleratorSourceEventReplayKey(sourceEvent)).toBe(history.replayKey);
    expect(history.objectId).toBe(object.objectId);
  });

  it("records projection freshness and citation lineage for UI, MCP, and AI channels", () => {
    const channels = listAcceleratorObjectProjectionChannels();
    const projection = buildAcceleratorObjectProjectionRecord({
      channel: "object_projection.widget",
      tenantId: "tenant_1",
      portalId: "portal_1",
      sourceEventId: "source_event_1",
      objectId: "object_1",
      primitiveRunId: "primitive_run_1",
      releaseId: "release_1",
      status: "succeeded",
      outputRef: "widget://member-readiness/object_1",
      freshnessAt: "2026-05-16T00:00:00.000Z",
    });

    expect(channels.find((channel) => channel.channel === "object_projection.widget")?.consumers).toContain("ui");
    expect(channels.find((channel) => channel.channel === "object_projection.mcp_resource")?.consumers).toContain("mcp");
    expect(channels.find((channel) => channel.channel === "object_projection.vector_chunk")?.consumers).toContain("ai");
    expect(buildAcceleratorProjectionCitation(projection)).toMatchObject({
      sourceEventId: "source_event_1",
      objectId: "object_1",
      primitiveRunId: "primitive_run_1",
      releaseId: "release_1",
    });
  });

  it("exposes object-aware MCP resources/tools with server-side production input policy", () => {
    const resources = listAcceleratorObjectMcpResources({
      tenantId: "tenant_1",
      actorPermissionClasses: ["accelerator.object.read"],
      releaseId: "release_1",
      policyVersion: "policy_1",
    });
    const tools = listAcceleratorObjectMcpTools({
      tenantId: "tenant_1",
      actorPermissionClasses: ["accelerator.object.read"],
      releaseId: "release_1",
      policyVersion: "policy_1",
    });

    expect(resources.map((resource) => resource.name)).toEqual(expect.arrayContaining([
      "accelerator.object",
      "accelerator.object.timeline",
      "accelerator.portal.objects",
    ]));
    expect(tools.map((tool) => tool.name)).toEqual(["search_portal_objects", "get_portal_object_context"]);
    expect(buildAcceleratorObjectMcpResourceUri({ objectClass: "member", objectId: "object_1" }))
      .toBe("accelerator://objects/member/object_1");
    expect(() => assertAcceleratorObjectMcpProductionInputPolicy({
      mode: "production",
      callerSuppliedPack: {},
    })).toThrow(/server-side/);
  });

  it("wires source event to member readiness projection as the first end-to-end proof", () => {
    const release = buildAcceleratorPrimitiveRelease({ createdAt: "2026-05-16T00:00:00.000Z" });
    const sourceEvent = buildMemberSourceEvent();
    const object = buildAcceleratorPortalObjectCandidate({ sourceEvent, objectClass: "member" });
    const patched = patchAcceleratorPortalObject({
      object,
      sourceEventId: sourceEvent.sourceEventId,
      primitiveRunId: "primitive_run_readiness",
      releaseId: release.releaseId,
      lifecycleState: "active",
      patch: { readinessScore: 84 },
      occurredAt: "2026-05-16T00:00:02.000Z",
    });
    const readiness = assertAcceleratorBusinessFunctionProjectionOnly("function.member.compute_readiness");
    const widgetProjection = buildAcceleratorObjectProjectionRecord({
      channel: "object_projection.widget",
      tenantId: sourceEvent.tenantId,
      portalId: sourceEvent.portalId,
      sourceEventId: sourceEvent.sourceEventId,
      objectId: patched.object.objectId,
      primitiveRunId: "primitive_run_readiness",
      releaseId: release.releaseId,
      status: "succeeded",
    });
    const mcpUri = buildAcceleratorObjectMcpResourceUri({
      objectClass: patched.object.objectClass,
      objectId: patched.object.objectId,
    });

    expect(patched.object.lifecycleState).toBe("active");
    expect(patched.event.sourceEventId).toBe(sourceEvent.sourceEventId);
    expect(readiness.projectionEffects.map((effect) => effect.channel)).toEqual(expect.arrayContaining([
      "object_projection.pack",
      "object_projection.widget",
      "object_projection.vector_chunk",
    ]));
    expect(widgetProjection.sourceEventId).toBe(sourceEvent.sourceEventId);
    expect(mcpUri).toContain(patched.object.objectId);
    expect(buildAcceleratorProjectionCitation(widgetProjection).objectId).toBe(patched.object.objectId);
  });

  it("registers object primitive families and required resources in the platform manifest", () => {
    const contractIds = listAcceleratorPrimitiveContracts().map((contract) => contract.primitiveId);

    expect(contractIds).toEqual(expect.arrayContaining([
      "accelerator.source.capture",
      "accelerator.source.normalize",
      "accelerator.object.resolve_identity",
      "accelerator.object.instantiate",
      "accelerator.object.merge_source",
      "accelerator.object.apply_patch",
      "accelerator.object.link",
      "accelerator.object.archive",
      "accelerator.function.execute",
      "accelerator.object.project",
      "accelerator.route.object_mcp_context",
    ]));
    expect(getAcceleratorResource("resource.source_event_store")).not.toBeNull();
    expect(getAcceleratorResource("resource.portal_object_store")).not.toBeNull();
    expect(getAcceleratorResource("resource.business_function_registry")).not.toBeNull();
    expect(getAcceleratorResource("resource.object_projection_store")).not.toBeNull();
  });
});

function buildMemberSourceEvent() {
  return buildAcceleratorSourceEvent({
    sourceKind: "airtable",
    tenantId: "tenant_1",
    portalId: "portal_1",
    externalId: "rec_123",
    acceptedAt: "2026-05-16T00:00:01.000Z",
    normalizedPayload: {
      name: "Ada Founder",
      email: "ada@example.com",
      domain: "example.com",
      company: "Example Labs",
    },
  });
}
