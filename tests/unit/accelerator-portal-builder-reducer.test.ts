import { describe, expect, it } from "vitest";
import { buildDefaultPortalBlueprint, getPortalGridLayout, listPortalBuilderBlocks } from "@/lib/accelerator/portal-builder";
import {
  createPortalBuilderReducerInitialState,
  portalBuilderReducer,
} from "@/components/dashboard/accelerator/portal-builder/portal-builder-reducer";

describe("accelerator portal builder reducer", () => {
  it("keeps add, move, resize, configure, and publish transitions serializable", () => {
    const state = createPortalBuilderReducerInitialState(buildDefaultPortalBlueprint({
      tenantId: "tenant_reducer",
      kind: "member_portal",
    }));
    const contact = listPortalBuilderBlocks().find((block) => block.widgetId === "contact");
    expect(contact).toBeTruthy();

    const added = portalBuilderReducer(state, { type: "add_widget_instance", block: contact! });
    const addedId = added.selectedInstanceId ?? "";
    const firstId = added.blueprint.blockInstances[0]?.instanceId ?? "";
    const moved = portalBuilderReducer(added, {
      type: "move_widget_instance",
      activeInstanceId: addedId,
      overInstanceId: firstId,
    });
    const resized = portalBuilderReducer(moved, {
      type: "resize_widget_instance",
      instanceId: addedId,
      sizePreset: "wide",
    });
    const rebound = portalBuilderReducer(resized, {
      type: "update_widget_data_binding",
      instanceId: addedId,
      dataBinding: { sourceBindingKind: "manual" },
    });
    const published = portalBuilderReducer(rebound, {
      type: "mark_publish_succeeded",
      releaseId: "release_dynamic_builder",
    });
    const cell = getPortalGridLayout(published.blueprint).breakpoints.desktop.find((candidate) => candidate.instanceId === addedId);
    const instance = published.blueprint.blockInstances.find((candidate) => candidate.instanceId === addedId);

    expect(cell).toMatchObject({ sizePreset: "wide", w: 6 });
    expect(instance?.dataBinding).toMatchObject({ sourceBindingKind: "manual", releaseScoped: true });
    expect(published.status).toBe("published");
    expect(published.mode).toBe("live");
    expect(JSON.parse(JSON.stringify(published)).releaseId).toBe("release_dynamic_builder");
  });
});
