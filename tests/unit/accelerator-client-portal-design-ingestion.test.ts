import { describe, expect, it } from "vitest";
import {
  assertClientPortalDashboardReleaseScopedRead,
  assertClientPortalExternalContextIsPolicyReady,
  assertClientPortalIngestionRequiresSourceEvents,
  buildClientPortalDashboardRelease,
  buildClientPortalDesignSession,
  buildClientPortalExternalContext,
  buildClientPortalInputSourceEvent,
  buildClientPortalNudgeDelivery,
  buildClientPortalNudgeRequest,
  completeClientPortalNudge,
  listClientPortalIngestionPorts,
  resumeClientPortalDesignSession,
  routeClientPortalInputToObjectIdentity,
  saveClientPortalDesignSession,
  serializeClientPortalDesignSession,
  type ClientPortalDesignSession,
} from "@/lib/accelerator/client-portal";
import {
  buildAcceleratorObjectProjectionRecord,
  buildAcceleratorPortalObjectCandidate,
  listAcceleratorSourceConnectors,
} from "@/lib/accelerator/object-system";
import { buildPortalSourceMapping } from "@/lib/accelerator/portal-builder";

describe("accelerator client portal design and ingestion flow", () => {
  it("saves and resumes a design session without rendering React", async () => {
    const saved = new Map<string, ClientPortalDesignSession>();
    const session = buildClientPortalDesignSession({
      tenantId: "tenant_1",
      actorId: "operator_1",
      portalId: "portal_1",
      portalMode: "sales_room",
      objectClass: "client",
      assumptions: {
        audience: "buyer champion",
        requiredInputs: ["email", "required_documents"],
      },
      generatedAt: "2026-05-16T00:00:00.000Z",
    });

    await saveClientPortalDesignSession({
      saveDesignSession: (value) => {
        saved.set(value.sessionId, value);
      },
      readDesignSession: (sessionId) => saved.get(sessionId) ?? null,
    }, session);
    const resumed = await resumeClientPortalDesignSession({
      saveDesignSession: () => undefined,
      readDesignSession: (sessionId) => saved.get(sessionId) ?? null,
    }, session.sessionId);

    expect(JSON.parse(serializeClientPortalDesignSession(resumed)).sessionId).toBe(session.sessionId);
    expect(resumed.portalMode).toBe("sales_room");
    expect(resumed.objectClass).toBe("client");
    expect(resumed.assumptions.externalOutputs).toEqual(expect.arrayContaining(["ui", "mcp", "vector"]));
  });

  it("publishes dashboard releases that read only release-scoped projections", () => {
    const session = buildSalesRoomSession();
    const mapping = buildPortalSourceMapping({
      tenantId: session.tenantId,
      portalId: session.portalId,
      sourceKind: "airtable",
      objectClass: "client",
    });
    const release = buildClientPortalDashboardRelease({
      session,
      sourceMappings: [mapping],
      publishedAt: "2026-05-16T00:01:00.000Z",
    });
    const projection = buildAcceleratorObjectProjectionRecord({
      channel: "object_projection.widget",
      tenantId: session.tenantId,
      portalId: session.portalId,
      sourceEventId: "source_event_1",
      objectId: "client_object_1",
      primitiveRunId: "primitive_run_1",
      releaseId: release.blueprintReleaseId,
      status: "succeeded",
    });

    expect(release.liveProjectionScope.readsDraft).toBe(false);
    expect(release.dashboardBlocks.length).toBeGreaterThan(0);
    expect(release.dashboardBlocks.every((block) => block.objectClass === "client")).toBe(true);
    expect(assertClientPortalDashboardReleaseScopedRead({ release, projections: [projection] })).toEqual([projection]);
    expect(() => assertClientPortalDashboardReleaseScopedRead({
      release,
      projections: [{ ...projection, releaseId: "draft_preview" }],
    })).toThrow(/outside release scope/);
  });

  it("normalizes all input paths into source events before identity resolution", async () => {
    const session = buildSalesRoomSession();
    const persisted: string[] = [];
    const ports = listClientPortalIngestionPorts();
    const route = await routeClientPortalInputToObjectIdentity({
      session,
      ingestionPoint: "portal_form",
      payload: {
        email: "client@example.com",
        domain: "example.com",
        name: "Client Co",
        submissionId: "submission_1",
      },
      sourceEventStore: {
        recordSourceEvent: (event) => {
          persisted.push(event.sourceEventId);
        },
      },
    });

    expect(assertClientPortalIngestionRequiresSourceEvents(ports)).toBe(ports);
    expect(ports.map((port) => port.ingestionPoint)).toEqual(expect.arrayContaining([
      "portal_form",
      "document_upload",
      "airtable_row",
      "csv_import",
      "webhook_api",
      "manual_edit",
      "message",
      "portal_activity",
    ]));
    expect(listAcceleratorSourceConnectors().map((connector) => connector.sourceKind)).toEqual(expect.arrayContaining([
      "portal_form",
      "portal_activity",
      "message",
    ]));
    expect(persisted).toEqual([route.sourceEvent.sourceEventId]);
    expect(route.sourceEvent.payloadHash).toHaveLength(64);
    expect(route.identityResolution.status).toBe("candidate");
  });

  it("creates nudges whose completion becomes a source event and object update", async () => {
    const session = buildSalesRoomSession();
    const release = buildClientPortalDashboardRelease({
      session,
      sourceMappings: [buildPortalSourceMapping({
        tenantId: session.tenantId,
        portalId: session.portalId,
        sourceKind: "airtable",
        objectClass: "client",
      })],
      publishedAt: "2026-05-16T00:01:00.000Z",
    });
    const sourceEvent = buildClientPortalInputSourceEvent({
      session,
      ingestionPoint: "airtable_row",
      payload: { email: "client@example.com", domain: "example.com", name: "Client Co" },
    });
    const object = buildAcceleratorPortalObjectCandidate({ sourceEvent, objectClass: "client" });
    const nudge = buildClientPortalNudgeRequest({
      object,
      release,
      reason: "missing required security review document",
      requestedAction: "upload_document",
      dueAt: "2026-05-20T00:00:00.000Z",
    });
    const completion = await completeClientPortalNudge({
      nudge,
      object,
      responsePayload: {
        documentId: "document_1",
        documentContentHash: "hash_1",
      },
      primitiveRunId: "primitive_run_nudge_completion",
      sourceEventStore: {
        recordSourceEvent: () => undefined,
      },
      completedAt: "2026-05-16T00:02:00.000Z",
    });

    expect(buildClientPortalNudgeDelivery({ nudge, channel: "email" }).status).toBe("sent");
    expect(nudge.primitiveId).toBe("accelerator.nudge.request");
    expect(completion.nudge.status).toBe("completed");
    expect(completion.sourceEvent.sourceKind).toBe("portal_upload");
    expect(completion.objectEvent.sourceEventId).toBe(completion.sourceEvent.sourceEventId);
    expect(completion.object.canonicalFields.lastNudgeId).toBe(nudge.nudgeId);
  });

  it("exposes current portal context through MCP/AI resources with citations and freshness warnings", () => {
    const session = buildSalesRoomSession();
    const release = buildClientPortalDashboardRelease({
      session,
      sourceMappings: [buildPortalSourceMapping({
        tenantId: session.tenantId,
        portalId: session.portalId,
        sourceKind: "airtable",
        objectClass: "client",
      })],
      publishedAt: "2026-05-16T00:01:00.000Z",
    });
    const sourceEvent = buildClientPortalInputSourceEvent({
      session,
      ingestionPoint: "airtable_row",
      payload: { email: "client@example.com", domain: "example.com", name: "Client Co" },
    });
    const object = buildAcceleratorPortalObjectCandidate({ sourceEvent, objectClass: "client" });
    const projection = buildAcceleratorObjectProjectionRecord({
      channel: "object_projection.mcp_resource",
      tenantId: session.tenantId,
      portalId: session.portalId,
      sourceEventId: sourceEvent.sourceEventId,
      objectId: object.objectId,
      primitiveRunId: "primitive_run_context",
      releaseId: release.blueprintReleaseId,
      status: "stale",
      staleReason: "required document missing",
    });
    const nudge = buildClientPortalNudgeRequest({
      object,
      release,
      reason: "required document missing",
      requestedAction: "upload_document",
    });
    const context = buildClientPortalExternalContext({
      release,
      object,
      projections: [projection],
      nudges: [nudge],
    });

    expect(assertClientPortalExternalContextIsPolicyReady(context)).toBe(context);
    expect(context.resources).toEqual(expect.arrayContaining([
      `accelerator://dashboards/${release.dashboardReleaseId}`,
      `accelerator://objects/client/${object.objectId}`,
    ]));
    expect(context.tools.map((tool) => tool.primitiveId)).toEqual(expect.arrayContaining([
      "accelerator.nudge.request",
      "accelerator.document.request",
      "accelerator.object.apply_patch",
    ]));
    expect(context.citations[0]).toMatchObject({
      sourceEventId: sourceEvent.sourceEventId,
      objectId: object.objectId,
      releaseId: release.blueprintReleaseId,
    });
    expect(context.freshnessWarnings).toEqual(expect.arrayContaining([
      "object_projection.mcp_resource:stale",
      "nudge:upload_document:queued",
    ]));
  });
});

function buildSalesRoomSession() {
  return buildClientPortalDesignSession({
    tenantId: "tenant_1",
    actorId: "operator_1",
    portalId: "portal_1",
    portalMode: "sales_room",
    objectClass: "client",
    generatedAt: "2026-05-16T00:00:00.000Z",
  });
}
