import { describe, expect, it } from "vitest";
import {
  assertOperatorFunctionStudioNoBackendCode,
  assertOperatorOutputRouterGoverned,
  assertOperatorSolutionOperable,
  assertOperatorSolutionPrimitiveBoundary,
  assertOperatorSolutionTemplatePreviewable,
  assertOperatorSourceWiringRequiresSourceEvents,
  buildOperatorFunctionBindingStudio,
  buildOperatorMissingDocumentRule,
  buildOperatorOutputRouter,
  buildOperatorReleaseCenter,
  buildOperatorSolutionBlueprintTemplate,
  buildOperatorSolutionDesignSession,
  buildOperatorSolutionMonitor,
  buildOperatorSourceWiring,
  completeOperatorDocumentNudge,
  createOperatorNudgeFromRule,
  deliverOperatorNudge,
  previewOperatorSolutionTemplate,
  runOperatorSourceWiring,
  saveOperatorSolutionDesignSession,
} from "@/lib/accelerator/operator-solution";
import {
  buildAcceleratorObjectProjectionRecord,
} from "@/lib/accelerator/object-system";
import { buildClientPortalDashboardRelease } from "@/lib/accelerator/client-portal";

describe("accelerator operator production solution builder", () => {
  it("saves an operator solution design session inside the Accelerator workspace shell", async () => {
    const savedSolutions: string[] = [];
    const savedClientSessions: string[] = [];
    const session = buildMemberPortfolioSession();

    await saveOperatorSolutionDesignSession({
      solutionStore: {
        saveSolutionDesignSession: (value) => {
          savedSolutions.push(value.solutionDesignSessionId);
        },
      },
      clientPortalStore: {
        saveDesignSession: (value) => {
          savedClientSessions.push(value.sessionId);
        },
        readDesignSession: () => null,
      },
      session,
    });

    expect(savedSolutions).toEqual([session.solutionDesignSessionId]);
    expect(savedClientSessions).toEqual([session.clientPortalDesignSession.sessionId]);
    expect(assertOperatorSolutionPrimitiveBoundary(session)).toBe(session);
    expect(session.workspaceRoutePlan.map((route) => route.module)).toEqual(expect.arrayContaining([
      "solutions",
      "portal_builder",
      "source_wiring",
      "nudge_studio",
      "ai_mcp_outputs",
      "release_center",
      "operations_monitor",
    ]));
  });

  it("builds previewable blueprint templates from stored widget configuration", () => {
    const session = buildMemberPortfolioSession();
    const template = buildOperatorSolutionBlueprintTemplate({ session });
    const preview = previewOperatorSolutionTemplate({
      template,
      sampleObjectId: "member_object_preview",
      generatedAt: "2026-05-16T00:00:01.000Z",
    });

    expect(assertOperatorSolutionTemplatePreviewable(template)).toBe(template);
    expect(template.reusable).toBe(true);
    expect(template.blockConfiguration.length).toBeGreaterThan(0);
    expect(template.blockConfiguration.every((block) => block.projectionPrimitiveId.startsWith("accelerator.query.widget."))).toBe(true);
    expect(preview.releaseScoped).toBe(false);
    expect(preview.projectionSamples.length).toBeGreaterThan(0);
  });

  it("wires Airtable source rows through source events before member object creation", async () => {
    const session = buildMemberPortfolioSession();
    const wiring = buildOperatorSourceWiring({ session, sourceKind: "airtable" });
    const persisted: string[] = [];
    const result = await runOperatorSourceWiring({
      wiring,
      payload: {
        recordId: "rec_member_1",
        email: "member@example.com",
        domain: "example.com",
        name: "Member Founder",
      },
      sourceEventStore: {
        recordSourceEvent: (event) => {
          persisted.push(event.sourceEventId);
        },
      },
    });

    expect(assertOperatorSourceWiringRequiresSourceEvents([wiring])).toEqual([wiring]);
    expect(wiring.primitiveRoute).toBe("accelerator.source.capture");
    expect(persisted).toEqual([result.sourceEvent.sourceEventId]);
    expect(result.object.objectClass).toBe("member");
  });

  it("sends and completes a missing-document nudge with indexed document context", async () => {
    const slice = buildProductionSliceBase();
    const rule = buildOperatorMissingDocumentRule({
      requiredDocumentId: "pitch_deck",
      label: "Pitch deck",
    });
    const nudge = createOperatorNudgeFromRule({
      rule,
      object: slice.object,
      release: slice.release,
    });
    const delivery = deliverOperatorNudge(nudge);
    const completion = await completeOperatorDocumentNudge({
      nudge,
      object: slice.object,
      primitiveRunId: "primitive_run_document_nudge",
      documentId: "doc_1",
      documentContentHash: "document_hash_1",
      sourceEventStore: {
        recordSourceEvent: () => undefined,
      },
    });

    expect(rule.documentRequest?.indexOnCompletion).toBe(true);
    expect(delivery.status).toBe("sent");
    expect(completion.indexed).toBe(true);
    expect(completion.sourceEvent.sourceKind).toBe("portal_upload");
    expect(completion.object.canonicalFields.documentIndexed).toBe(true);
  });

  it("exposes approved primitive functions without backend code edits", () => {
    const session = buildMemberPortfolioSession();
    const studio = buildOperatorFunctionBindingStudio(session);

    expect(assertOperatorFunctionStudioNoBackendCode(studio)).toBe(studio);
    expect(studio.backendCodeEditable).toBe(false);
    expect(studio.approvedPrimitiveIds).toEqual(expect.arrayContaining([
      "accelerator.function.execute",
      "accelerator.object.project",
    ]));
    expect(studio.bindings.some((binding) => binding.businessFunctionId === "function.member.compute_readiness")).toBe(true);
  });

  it("routes AI/MCP outputs with release-aware citations and freshness warnings", () => {
    const slice = buildProductionSliceBase();
    const nudge = buildOperatorNudgeFromRuleForSlice(slice);
    const projection = buildAcceleratorObjectProjectionRecord({
      channel: "object_projection.mcp_resource",
      tenantId: slice.session.tenantId,
      portalId: slice.session.clientPortalDesignSession.portalId,
      sourceEventId: slice.sourceEvent.sourceEventId,
      objectId: slice.object.objectId,
      primitiveRunId: "primitive_run_refresh_ai_context",
      releaseId: slice.release.blueprintReleaseId,
      status: "stale",
      staleReason: "missing document nudge pending",
    });
    const router = buildOperatorOutputRouter({
      release: slice.release,
      object: slice.object,
      projections: [projection],
      nudges: [nudge],
    });

    expect(assertOperatorOutputRouterGoverned(router)).toBe(router);
    expect(router.routes.map((route) => route.target)).toEqual(expect.arrayContaining(["mcp", "vector", "operator_ask", "webhook_crm"]));
    expect(router.context.citations[0]).toMatchObject({
      sourceEventId: slice.sourceEvent.sourceEventId,
      objectId: slice.object.objectId,
      releaseId: slice.release.blueprintReleaseId,
    });
    expect(router.freshnessWarnings).toEqual(expect.arrayContaining([
      "object_projection.mcp_resource:stale",
      "nudge:upload_document:queued",
    ]));
  });

  it("operates a live solution with release center, clone template, health, and replay controls", () => {
    const slice = buildProductionSliceBase();
    const projection = buildAcceleratorObjectProjectionRecord({
      channel: "object_projection.widget",
      tenantId: slice.session.tenantId,
      portalId: slice.session.clientPortalDesignSession.portalId,
      sourceEventId: slice.sourceEvent.sourceEventId,
      objectId: slice.object.objectId,
      primitiveRunId: "primitive_run_widget_projection",
      releaseId: slice.release.blueprintReleaseId,
      status: "succeeded",
    });
    const completedNudge = { ...buildOperatorNudgeFromRuleForSlice(slice), status: "completed" as const };
    const releaseCenter = buildOperatorReleaseCenter({
      release: slice.release,
      previousReleaseId: "previous_release",
      template: slice.template,
    });
    const monitor = buildOperatorSolutionMonitor({
      release: slice.release,
      sourceEvents: [slice.sourceEvent],
      primitiveRunIds: ["primitive_run_widget_projection"],
      nudges: [completedNudge],
      projections: [projection],
    });

    expect(assertOperatorSolutionOperable({ releaseCenter, monitor })).toEqual({ releaseCenter, monitor });
    expect(releaseCenter.actions).toEqual(expect.arrayContaining(["publish", "rollback", "clone_template"]));
    expect(releaseCenter.cloneTemplateId).toContain(slice.template.templateId);
    expect(monitor.health).toBe("healthy");
    expect(monitor.replayControls).toEqual(expect.arrayContaining(["replay_source_event", "replay_primitive_run", "replay_projection"]));
  });
});

function buildMemberPortfolioSession() {
  return buildOperatorSolutionDesignSession({
    tenantId: "tenant_1",
    actorId: "operator_1",
    archetypeId: "member_portfolio",
    portalId: "portal_1",
    generatedAt: "2026-05-16T00:00:00.000Z",
    assumptions: {
      audience: "BFN member",
      businessGoal: "keep member portfolio fresh",
      requiredDocuments: ["pitch_deck"],
      sourceSystems: ["airtable", "portal_form", "portal_upload"],
    },
  });
}

function buildProductionSliceBase() {
  const session = buildMemberPortfolioSession();
  const template = buildOperatorSolutionBlueprintTemplate({ session });
  const sourceWiring = buildOperatorSourceWiring({ session, sourceKind: "airtable" });
  const functionStudio = buildOperatorFunctionBindingStudio(session);
  const release = buildClientPortalDashboardRelease({
    session: session.clientPortalDesignSession,
    sourceMappings: [sourceWiring.mapping],
    functionBindings: functionStudio.bindings,
    publishedAt: "2026-05-16T00:01:00.000Z",
  });
  const sourceEvent = {
    schema: "accelerator.source_event" as const,
    version: 1 as const,
    sourceEventId: "source_event_member_1",
    sourceKind: "airtable" as const,
    sourceConnectorId: "source_connector.airtable",
    sourceConnectorVersion: "2026-05-16.1",
    tenantId: session.tenantId,
    portalId: session.clientPortalDesignSession.portalId,
    externalId: "rec_member_1",
    occurredAt: "2026-05-16T00:02:00.000Z",
    acceptedAt: "2026-05-16T00:02:00.000Z",
    payloadHash: "hash".padEnd(64, "0"),
    idempotencyKey: "idempotency",
    rawPayloadRef: null,
    normalizedPayload: {
      email: "member@example.com",
      domain: "example.com",
      name: "Member Founder",
    },
  };
  const object = {
    schema: "accelerator.portal_object" as const,
    versionSchema: 1 as const,
    objectId: "portal_object_member_1",
    tenantId: session.tenantId,
    portalId: session.clientPortalDesignSession.portalId,
    objectClass: "member" as const,
    lifecycleState: "active" as const,
    sourceIdentities: [],
    canonicalFields: {
      email: "member@example.com",
      name: "Member Founder",
    },
    derivedFields: {},
    version: 1,
    headHash: "object_head_hash",
  };

  return { session, template, sourceWiring, functionStudio, release, sourceEvent, object };
}

function buildOperatorNudgeFromRuleForSlice(slice: ReturnType<typeof buildProductionSliceBase>) {
  return createOperatorNudgeFromRule({
    rule: buildOperatorMissingDocumentRule({
      requiredDocumentId: "pitch_deck",
      label: "Pitch deck",
    }),
    object: slice.object,
    release: slice.release,
  });
}
