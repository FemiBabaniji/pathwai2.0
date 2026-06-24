import { describe, expect, it } from "vitest";
import {
  buildDefaultPortalBlueprint,
  ensurePortalGridBlueprint,
  getPortalGridLayout,
  resizePortalGridCell,
  updatePortalGridLayout,
} from "@/lib/accelerator/portal-builder";

describe("accelerator portal builder grid layout", () => {
  it("adds grid_v1 without removing the legacy masonry migration path", () => {
    const blueprint = buildDefaultPortalBlueprint({
      tenantId: "tenant_grid",
      kind: "member_portal",
      generatedAt: "2026-05-16T00:00:00.000Z",
    });
    const gridBlueprint = ensurePortalGridBlueprint(blueprint);
    const layout = getPortalGridLayout(gridBlueprint);

    expect(blueprint.pages[0]?.layout.kind).toBe("masonry");
    expect(layout.kind).toBe("grid_v1");
    expect(layout.columns).toBe(12);
    expect(layout.breakpoints.desktop.length).toBe(blueprint.blockInstances.length);
    expect(layout.breakpoints.mobile.every((cell) => cell.w === 1 && cell.x === 0)).toBe(true);
    expect(gridBlueprint.blockInstances.every((instance) => instance.dataBinding?.releaseScoped)).toBe(true);
    expect(JSON.parse(JSON.stringify(gridBlueprint)).pages[0].layout.kind).toBe("grid_v1");
  });

  it("stores resize changes as blueprint layout cells", () => {
    const blueprint = ensurePortalGridBlueprint(buildDefaultPortalBlueprint({
      tenantId: "tenant_grid",
      kind: "member_portal",
    }));
    const instanceId = blueprint.blockInstances[0]?.instanceId ?? "";
    const resized = updatePortalGridLayout(
      blueprint,
      resizePortalGridCell(getPortalGridLayout(blueprint), "desktop", instanceId, "wide"),
    );
    const cell = getPortalGridLayout(resized).breakpoints.desktop.find((candidate) => candidate.instanceId === instanceId);

    expect(cell).toMatchObject({ sizePreset: "wide", w: 6 });
    expect(resized.blockInstances[0]?.style?.sizePreset).toBe("medium");
  });
});
