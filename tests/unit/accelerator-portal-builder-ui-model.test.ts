import { describe, expect, it } from "vitest";
import {
  assertPortalBuilderRoutePlanTiersToInstantiationPrimitive,
  buildPortalBuilderWorkspaceModel,
} from "@/lib/accelerator/portal-builder";

describe("accelerator portal builder UI model", () => {
  it("ties the operator builder to control primitives and the root instantiation primitive", () => {
    const model = buildPortalBuilderWorkspaceModel({
      tenantId: "tenant_ui_model",
      generatedAt: "2026-05-16T00:00:00.000Z",
    });
    const routePlan = assertPortalBuilderRoutePlanTiersToInstantiationPrimitive(model.primitiveRoutePlan);

    expect(model.blueprint.pages[0]?.layout.kind).toBe("grid_v1");
    expect(model.portalTypes.map((type) => type.id)).toEqual(expect.arrayContaining([
      "member",
      "client",
      "network",
      "honoree_member",
      "document_room",
    ]));
    expect(routePlan.publish).toBe("accelerator.release.bind_graph");
    expect(routePlan.projectionMaterialization).toBe("accelerator.projection.materialize_outbox");
    expect(routePlan.runtimeReads).toEqual([
      "accelerator.snapshot.read_runtime",
      "accelerator.lineage.read_timeline",
    ]);
    expect(model.instantiation).toMatchObject({
      primitiveId: "accelerator.portal.instantiate_solution",
      businessFunctionId: "function.portal.instantiate_solution",
      transition: "portal.instantiated",
    });
    expect(model.release.liveReadsDraft).toBe(false);
  });
});
