import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PortalBuilderWorkspace } from "@/components/dashboard/accelerator/portal-builder/PortalBuilderWorkspace";
import { buildPortalBuilderWorkspaceModel } from "@/lib/accelerator/portal-builder";

describe("accelerator portal builder workspace", () => {
  it("renders the operator builder as a primitive-backed workspace surface", () => {
    const model = buildPortalBuilderWorkspaceModel({
      tenantId: "tenant_workspace",
      generatedAt: "2026-05-16T00:00:00.000Z",
    });
    const html = renderToStaticMarkup(createElement(PortalBuilderWorkspace, { model }));

    expect(html).toContain("Portal builder");
    expect(html).toContain("Responsive canvas");
    expect(html).toContain("Inspector");
    expect(html).toContain("Honoree member");
    expect(html).toContain("Document room");
    expect(html).toContain("accelerator.release.bind_graph");
    expect(html).toContain("accelerator.portal.instantiate_solution");
    expect(html).toContain("function.portal.instantiate_solution");
    expect(html).toContain("accelerator.snapshot.read_runtime");
    expect(html).toContain("accelerator.lineage.read_timeline");
    expect(html).toContain("No broken bindings");
    expect(html).toContain("data-layout-kind=\"grid_v1\"");
    expect(html).toContain("data-dnd-kit-sortable");
    expect(html).not.toContain("<pre");
  });
});
