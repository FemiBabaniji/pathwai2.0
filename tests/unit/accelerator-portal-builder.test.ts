import { describe, expect, it } from "vitest";
import {
  assertPortalBuilderBlockProjectionCoverage,
  assertPortalBuilderBlockRenderOnly,
  assertPortalFunctionBindingRuntimeOnly,
  assertPublishedPortalUsesReleaseScopedProjections,
  buildDefaultPortalBlueprint,
  buildPortalBuilderOutputContext,
  buildPortalFunctionBindingsForBlock,
  buildPortalSourceMapping,
  instantiateMappedPortalObject,
  listDefaultPortalBlueprints,
  listPortalBuilderBlocks,
  previewPortalBlueprint,
  publishPortalBlueprint,
  serializePortalBlueprint,
} from "@/lib/accelerator/portal-builder";
import {
  buildAcceleratorObjectProjectionRecord,
} from "@/lib/accelerator/object-system";
import { getAcceleratorWidgetProjectionContract } from "@/lib/accelerator/portfolio/widget-projection-contracts";

describe("accelerator Softr-style portal builder", () => {
  it("derives render-only builder blocks from widget registrations and projection contracts", () => {
    const blocks = assertPortalBuilderBlockProjectionCoverage();
    const documents = blocks.find((block) => block.widgetId === "documents");

    expect(blocks.length).toBeGreaterThan(0);
    expect(documents?.projectionPrimitiveId).toBe("accelerator.query.widget.documents");
    expect(documents?.supportedObjectClasses).toEqual(expect.arrayContaining(["member", "client", "document"]));
    expect(documents?.sourceBindingKinds).toEqual(expect.arrayContaining(["document_workspace"]));
    expect(documents?.visibilityRuleKinds).toEqual(expect.arrayContaining(["object_class", "projection_freshness"]));
    expect(assertPortalBuilderBlockRenderOnly(documents!)).toBe(documents);
    expect(getAcceleratorWidgetProjectionContract("documents")?.builderContract.builderConfigSchema)
      .toBe("accelerator.portal_builder.block.documents.config");
  });

  it("builds serializable default blueprints without rendering React", () => {
    const member = buildDefaultPortalBlueprint({
      tenantId: "tenant_1",
      kind: "member_portal",
      generatedAt: "2026-05-16T00:00:00.000Z",
    });
    const defaults = listDefaultPortalBlueprints("tenant_1");
    const serialized = serializePortalBlueprint(member);

    expect(defaults.map((blueprint) => blueprint.blueprintId)).toEqual(expect.arrayContaining([
      "member_portal_default",
      "client_portal_default",
      "network_portal_default",
    ]));
    expect(JSON.parse(serialized).blueprintId).toBe("member_portal_default");
    expect(member.releasePolicy).toBe("draft_preview_publish");
    expect(member.pages[0]?.layout.kind).toBe("masonry");
    expect(member.blockInstances.map((instance) => instance.widgetId)).toEqual(expect.arrayContaining([
      "founder_snapshot",
      "documents",
      "open_to",
      "latest_activity",
    ]));
  });

  it("maps source payloads into member/client objects only after source event persistence", async () => {
    const persisted: string[] = [];
    const mapping = buildPortalSourceMapping({
      tenantId: "tenant_1",
      portalId: "portal_1",
      sourceKind: "airtable",
      objectClass: "member",
    });
    const result = await instantiateMappedPortalObject({
      mapping,
      payload: {
        recordId: "rec_123",
        email: "ada@example.com",
        domain: "example.com",
        name: "Ada Founder",
      },
      sourceEventStore: {
        recordSourceEvent: (event) => {
          persisted.push(event.sourceEventId);
        },
      },
      acceptedAt: "2026-05-16T00:00:00.000Z",
    });

    expect(mapping.requireSourceEventBeforeObjectWrite).toBe(true);
    expect(persisted).toEqual([result.sourceEvent.sourceEventId]);
    expect(result.object.objectClass).toBe("member");
    expect(result.mappedFields.email).toBe("ada@example.com");
    expect(result.sourceEvent.payloadHash).toHaveLength(64);
  });

  it("binds block actions to approved primitive runtime functions", () => {
    const blocks = listPortalBuilderBlocks();
    const openTo = blocks.find((block) => block.widgetId === "open_to");
    const bindings = buildPortalFunctionBindingsForBlock(openTo!);
    const readiness = bindings.find((binding) => binding.businessFunctionId === "function.member.compute_readiness");

    expect(readiness?.primitiveId).toBe("accelerator.function.execute");
    expect(readiness?.workflowBlockType).toBe("workflow.block.compute_readiness");
    expect(readiness?.projectionEffects.map((effect) => effect.channel)).toEqual(expect.arrayContaining([
      "object_projection.widget",
      "object_projection.pack",
    ]));
    expect(assertPortalFunctionBindingRuntimeOnly(readiness!)).toBe(readiness);
    expect(readiness?.requiresReview).toBe(false);
  });

  it("previews draft blueprints and publishes release-scoped portal runtime manifests", () => {
    const blueprint = buildDefaultPortalBlueprint({
      tenantId: "tenant_1",
      kind: "member_portal",
      generatedAt: "2026-05-16T00:00:00.000Z",
    });
    const blocks = listPortalBuilderBlocks();
    const bindings = blocks.flatMap(buildPortalFunctionBindingsForBlock);
    const mapping = buildPortalSourceMapping({
      tenantId: "tenant_1",
      portalId: "portal_1",
      sourceKind: "airtable",
      objectClass: "member",
    });
    const preview = previewPortalBlueprint({
      blueprint,
      sampleObjectId: "preview_member_1",
      generatedAt: "2026-05-16T00:00:01.000Z",
    });
    const published = publishPortalBlueprint({
      blueprint,
      sourceMappings: [mapping],
      functionBindings: bindings,
      publishedAt: "2026-05-16T00:00:02.000Z",
    });

    expect(preview.releaseScoped).toBe(false);
    expect(preview.projectionSamples.every((projection) => projection.releaseId === "draft_preview")).toBe(true);
    expect(published.liveProjectionScope.readsDraft).toBe(false);
    expect(published.release.blueprintHash).toHaveLength(64);
    expect(published.release.primitiveReleaseId).toMatch(/^accelerator-release:/);
  });

  it("builds one source-to-member-to-widget-to-MCP fixture proof", async () => {
    const blueprint = buildDefaultPortalBlueprint({
      tenantId: "tenant_1",
      kind: "member_portal",
      generatedAt: "2026-05-16T00:00:00.000Z",
    });
    const openTo = listPortalBuilderBlocks().find((block) => block.widgetId === "open_to");
    const bindings = buildPortalFunctionBindingsForBlock(openTo!);
    const mapping = buildPortalSourceMapping({
      tenantId: "tenant_1",
      portalId: "portal_1",
      sourceKind: "airtable",
      objectClass: "member",
    });
    const published = publishPortalBlueprint({
      blueprint,
      sourceMappings: [mapping],
      functionBindings: bindings,
      publishedAt: "2026-05-16T00:00:02.000Z",
    });
    const objectResult = await instantiateMappedPortalObject({
      mapping,
      payload: {
        recordId: "rec_456",
        email: "grace@example.com",
        domain: "example.com",
        name: "Grace Founder",
      },
      sourceEventStore: {
        recordSourceEvent: () => undefined,
      },
      acceptedAt: "2026-05-16T00:00:03.000Z",
    });
    const widgetProjection = buildAcceleratorObjectProjectionRecord({
      channel: "object_projection.widget",
      tenantId: "tenant_1",
      portalId: "portal_1",
      sourceEventId: objectResult.sourceEvent.sourceEventId,
      objectId: objectResult.object.objectId,
      primitiveRunId: "primitive_run_compute_readiness",
      releaseId: published.release.releaseId,
      status: "succeeded",
      outputRef: `widget://open_to/${objectResult.object.objectId}`,
      freshnessAt: "2026-05-16T00:00:04.000Z",
    });
    const output = buildPortalBuilderOutputContext({
      object: objectResult.object,
      release: published.release,
      projections: [widgetProjection],
    });

    expect(assertPublishedPortalUsesReleaseScopedProjections({
      release: published.release,
      projections: [widgetProjection],
    })).toEqual([widgetProjection]);
    expect(output.uiProjectionRefs).toEqual([`widget://open_to/${objectResult.object.objectId}`]);
    expect(output.mcpResources[0]).toBe(`accelerator://objects/member/${objectResult.object.objectId}`);
    expect(output.aiCitations[0]).toMatchObject({
      sourceEventId: objectResult.sourceEvent.sourceEventId,
      objectId: objectResult.object.objectId,
      releaseId: published.release.releaseId,
    });
    expect(output.freshness.status).toBe("fresh");
  });
});
