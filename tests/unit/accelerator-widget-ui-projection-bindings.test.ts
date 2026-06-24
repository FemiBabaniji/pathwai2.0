import { describe, expect, it } from "vitest";
import {
  auditPortfolioWidgetUiProjectionBindings,
  getPortfolioWidgetDataProjection,
  listPortfolioWidgetUiProjectionBindings,
} from "@/components/accelerator/portfolio/widgets";

describe("accelerator widget UI projection bindings", () => {
  it("binds every React widget registration to a UI-free data projection contract", () => {
    const audit = auditPortfolioWidgetUiProjectionBindings();

    expect(audit.valid).toBe(true);
    expect(audit.uiCount).toBe(audit.projectionCount);
    expect(audit.missingProjectionForUi).toEqual([]);
    expect(audit.missingUiForProjection).toEqual([]);
  });

  it("exposes projection metadata without making UI the canonical data owner", () => {
    const documents = getPortfolioWidgetDataProjection("documents");

    expect(documents?.primitiveId).toBe("accelerator.query.widget.documents");
    expect(documents?.renderContract.ownsCanonicalData).toBe(false);
    expect(documents?.renderContract.styleMutable).toBe(true);
    expect(documents?.dataContract.cacheTags).toContain("accelerator-block-pocket-index:{tenantId}:{portalId}");
  });

  it("keeps surface availability separate from primitive data reads and writes", () => {
    const bindings = listPortfolioWidgetUiProjectionBindings();
    const venture = bindings.find((binding) => binding.widgetId === "venture_summary");

    expect(venture?.surfaces).toEqual(expect.arrayContaining(["default", "dropdown", "drilldown", "mobile"]));
    expect(venture?.projection?.dataContract.reads.length).toBeGreaterThan(0);
    expect(venture?.projection?.renderContract.pageLayoutMutable).toBe(true);
  });
});
