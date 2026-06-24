import { describe, expect, it } from "vitest";
import {
  buildAcceleratorWidgetProjectionManifest,
  getAcceleratorWidgetProjectionContract,
  listAcceleratorWidgetProjectionContracts,
} from "@/lib/accelerator/portfolio/widget-projection-contracts";
import {
  ACCELERATOR_WIDGET_APP_CATEGORY_LIST,
  listAcceleratorWidgetAppManifests,
} from "@/lib/accelerator/portfolio/widget-app-manifest";
import {
  PORTFOLIO_RENDER_MODEL_PRIMITIVE_ID,
  RENDER_WIDGET_BUILDER_PRIMITIVE_IDS,
} from "@/lib/accelerator/portfolio/render-model";

describe("accelerator widget projection contracts", () => {
  it("derives UI-free widget projections from primitive contracts", () => {
    const contracts = listAcceleratorWidgetProjectionContracts();
    const documents = getAcceleratorWidgetProjectionContract("documents");

    expect(contracts.length).toBeGreaterThan(0);
    expect(documents?.primitiveId).toBe("accelerator.query.widget.documents");
    expect(documents?.renderContract.ownsCanonicalData).toBe(false);
    expect(documents?.renderContract.styleMutable).toBe(true);
    expect(documents?.renderContract.pageLayoutMutable).toBe(true);
  });

  it("preserves data reads, writes, cache tags, and AI/MCP surfaces outside React", () => {
    const venture = getAcceleratorWidgetProjectionContract("venture_summary");

    expect(venture?.dataContract.cacheTags).toEqual(expect.arrayContaining([
      "accelerator-widget-projection:{tenantId}:{portalId}",
      "accelerator-block-pocket-index:{tenantId}:{portalId}",
    ]));
    expect(venture?.dataContract.mutationPolicy).toBe("none");
    expect(venture?.dataContract.surfaces).toEqual(expect.arrayContaining(["portal", "operator"]));
    expect(venture?.renderContract.allowedSurfaces).toEqual(expect.arrayContaining(["default", "workspace"]));
  });

  it("builds a versioned projection manifest for AI, MCP, and alternate portal renderers", () => {
    const manifest = buildAcceleratorWidgetProjectionManifest({ generatedAt: "2026-05-16T00:00:00.000Z" });

    expect(manifest.schema).toBe("accelerator.widget_projection_manifest");
    expect(manifest.generatedAt).toBe("2026-05-16T00:00:00.000Z");
    expect(manifest.contracts.every((contract) => contract.renderContract.renderBoundary === "react_component_registry")).toBe(true);
    expect(manifest.contracts.every((contract) => contract.schema === "accelerator.widget_projection_contract")).toBe(true);
  });

  it("adds app-like manifests without replacing widget contract language or surfaces", () => {
    const categories = ACCELERATOR_WIDGET_APP_CATEGORY_LIST.map((category) => category.id);
    const manifests = listAcceleratorWidgetAppManifests();
    const announcements = getAcceleratorWidgetProjectionContract("announcements_feed");
    const mediaKit = getAcceleratorWidgetProjectionContract("media_kit");
    const tasks = getAcceleratorWidgetProjectionContract("tasks_list");

    expect(categories).toEqual([
      "shared_synced",
      "descriptive",
      "request_based",
      "workflow",
      "communication",
      "resource",
      "directory_network",
      "integration",
      "ai_assisted",
    ]);
    expect(announcements?.appContract.category).toBe("communication");
    expect(announcements?.appContract.syncPolicy).toMatchObject({
      sharedAcrossPortals: true,
      supportsAudienceFilters: true,
    });
    expect(announcements?.appContract.contractLanguage.dataRoots).toEqual(expect.arrayContaining(["workflow.announcements"]));
    expect(announcements?.appContract.surfaceContract.required).toEqual(["compact", "sidebar", "workspace"]);
    expect(announcements?.renderContract.allowedSurfaces).toEqual(expect.arrayContaining(["default", "dropdown", "drilldown", "mobile", "workspace"]));

    expect(tasks?.appContract.category).toBe("request_based");
    expect(tasks?.appContract.contractLanguage.actionRoot).toBe("action.tasks");
    expect(tasks?.appContract.operatorControls.nextActions).toEqual(expect.arrayContaining(["complete_task", "open_source_widget"]));
    expect(mediaKit?.appContract.category).toBe("resource");
    expect(mediaKit?.appContract.contractLanguage.dataRoots).toEqual(expect.arrayContaining(["workflow.media"]));
    expect(new Set(manifests.map((manifest) => manifest.id)).size).toBe(manifests.length);
    expect(manifests.every((manifest) => manifest.objectClass === manifest.dataContract.objectClass)).toBe(true);
    expect(manifests.every((manifest) => manifest.surfaceContract.required.join(",") === "compact,sidebar,workspace")).toBe(true);
    expect(manifests.filter((manifest) => manifest.syncPolicy.sharedAcrossPortals).every((manifest) => manifest.syncPolicy.supportsAudienceFilters)).toBe(true);
    expect(manifests.every((manifest) => manifest.permissions.operatorScopes.every((scope) => scope.includes(".")))).toBe(true);
  });

  it("declares the primitive query satisfied by every render-model widget builder", () => {
    const contracts = listAcceleratorWidgetProjectionContracts();

    expect(PORTFOLIO_RENDER_MODEL_PRIMITIVE_ID).toBe("accelerator.query.portfolio_render_model");
    expect(Object.keys(RENDER_WIDGET_BUILDER_PRIMITIVE_IDS).sort()).toEqual(
      contracts.map((contract) => contract.widgetId).sort(),
    );
    expect(Object.values(RENDER_WIDGET_BUILDER_PRIMITIVE_IDS).sort()).toEqual(
      contracts.map((contract) => contract.primitiveId).sort(),
    );
  });
});
