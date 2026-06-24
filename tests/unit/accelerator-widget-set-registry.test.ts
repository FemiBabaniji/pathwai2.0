import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildAcceleratorPortfolioRenderModel,
  type BfnPortfolioWidgetRenderEntry,
} from "@/lib/accelerator/portfolio";
import {
  loadAcceleratorWidgetSetFromDb,
  resolveAcceleratorWidgetSetFromConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";
import { createSupabaseMock } from "../helpers/supabase";
import { buildAcceleratorPortfolioWorkspaceRegistry } from "@/components/accelerator/shell/accelerator-portfolio-workspace-registry";

function findWidget<T extends BfnPortfolioWidgetRenderEntry["id"]>(
  widgets: readonly BfnPortfolioWidgetRenderEntry[],
  id: T,
) {
  return widgets.find((widget): widget is Extract<BfnPortfolioWidgetRenderEntry, { id: T }> => widget.id === id) ?? null;
}

const CUSTOM_WIDGET_SET_ROW = {
  key: "custom_network_compact_v1",
  name: "Custom Network Compact V1",
  layout_id: "custom_network_compact_v1",
  widgets: [
    { widget_id: "founder_identity", slot: "hero", order: 1, is_required: true, default_visibility: "visible" },
    { widget_id: "metric_strip", slot: "metrics", order: 2, is_required: true, default_visibility: "visible" },
    { widget_id: "founder_snapshot", slot: "main_left", order: 3, is_required: true, default_visibility: "visible" },
    { widget_id: "venture_summary", slot: "main_right", order: 4, is_required: true, default_visibility: "visible" },
    { widget_id: "program_goals", slot: "main_right", order: 5, is_required: true, default_visibility: "visible" },
    { widget_id: "open_to", slot: "network", order: 6, is_required: true, default_visibility: "visible" },
    { widget_id: "contact", slot: "footer", order: 7, is_required: false, default_visibility: "visible" },
  ],
} as const;

describe("accelerator widget-set registry", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("loads a custom accelerator widget set from the db-backed registry", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_widget_set_registry" && state.action === "select") {
        return {
          data: [CUSTOM_WIDGET_SET_ROW],
        };
      }

      return { data: null };
    });

    const widgetSet = await loadAcceleratorWidgetSetFromDb({
      db: db as never,
      key: "custom_network_compact_v1",
    });

    expect(widgetSet).toMatchObject({
      key: "custom_network_compact_v1",
      layoutId: "custom_network_compact_v1",
      widgets: [
        { widgetId: "founder_identity", slot: "hero", order: 1 },
        { widgetId: "metric_strip", slot: "metrics", order: 2 },
        { widgetId: "founder_snapshot", slot: "main_left", order: 3 },
        { widgetId: "venture_summary", slot: "main_right", order: 4 },
        { widgetId: "program_goals", slot: "main_right", order: 5 },
        { widgetId: "open_to", slot: "network", order: 6 },
        { widgetId: "contact", slot: "footer", order: 7 },
      ],
    });
  });

  it("falls back to the built-in widget-set registry when the db table is unavailable", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_widget_set_registry" && state.action === "select") {
        return {
          data: null,
          error: {
            message: "relation \"public.accelerator_widget_set_registry\" does not exist",
          },
        };
      }

      return { data: null };
    });

    const widgetSet = await loadAcceleratorWidgetSetFromDb({
      db: db as never,
      key: "accelerator_portfolio_v1",
    });

    expect(widgetSet?.key).toBe("accelerator_portfolio_v1");
    expect(widgetSet?.widgets.map((widget) => widget.widgetId)).toContain("documents");
    expect(warnSpy).toHaveBeenCalled();
  });

  it("threads a resolved db-backed widget set through runtime model and workspace routing", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            id: "tenant-custom-widget-set",
            slug: "custom-widget-set",
            name: "Custom Widget Set",
            metadata: {
              accelerator: {
                product: {
                  presetKey: "generic_accelerator",
                  overrides: {
                    widgetSetKey: "custom_network_compact_v1",
                  },
                },
              },
            },
            settings: null,
          },
        };
      }

      if (state.table === "accelerator_tenant_preset_registry" && state.action === "select") {
        return {
          data: null,
          error: {
            message: "relation \"public.accelerator_tenant_preset_registry\" does not exist",
          },
        };
      }

      if (state.table === "accelerator_widget_set_registry" && state.action === "select") {
        return {
          data: [CUSTOM_WIDGET_SET_ROW],
        };
      }

      return { data: null };
    });

    const config = await loadAcceleratorTenantProductConfig({
      db: db as never,
      tenantId: "tenant-custom-widget-set",
    });

    const resolvedWidgetSet = resolveAcceleratorWidgetSetFromConfig(config!);
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);
    const model = buildAcceleratorPortfolioRenderModel({
      dataPack,
      presentation,
      latestChanges: ["Founder tightened the profile."],
      productConfig: config!,
    });

    expect(config?.widgetSetKey).toBe("custom_network_compact_v1");
    expect(resolvedWidgetSet.key).toBe("custom_network_compact_v1");
    expect(resolvedWidgetSet.widgets.map((widget) => widget.widgetId)).not.toContain("documents");
    expect(model.layoutId).toBe("custom_network_compact_v1");
    expect(model.widgets.map((widget) => widget.id)).not.toContain("documents");
    expect(model.widgets.map((widget) => widget.id)).not.toContain("intro_video");

    const founderIdentity = findWidget(model.widgets, "founder_identity");
    const founderSnapshot = findWidget(model.widgets, "founder_snapshot");
    const ventureSummary = findWidget(model.widgets, "venture_summary");
    const metricStrip = findWidget(model.widgets, "metric_strip");
    const programGoals = findWidget(model.widgets, "program_goals");
    const latestActivity = findWidget(model.widgets, "latest_activity");
    const contact = findWidget(model.widgets, "contact");
    const ventureWebsite = findWidget(model.widgets, "venture_website");
    const documents = findWidget(model.widgets, "documents");
    const introVideo = findWidget(model.widgets, "intro_video");

    const registry = buildAcceleratorPortfolioWorkspaceRegistry({
      contact,
      dataPack,
      documents,
      founderIdentity,
      founderSnapshot,
      introVideo,
      latestActivity,
      metricStrip,
      model,
      presentation,
      programGoals,
      resolvedWidgetSet,
      ventureSummary,
      ventureWebsite,
    });

    expect(registry.founder_workspace.enabled).toBe(true);
    expect(registry.venture_workspace.enabled).toBe(true);
    expect(registry.documents_workspace.enabled).toBe(false);
    expect(registry.documents_workspace.interaction).toBeNull();
  });
});
