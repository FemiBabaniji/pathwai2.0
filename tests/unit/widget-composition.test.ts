import { describe, expect, it } from "vitest";
import {
  getAcceleratorWidgetSet,
  mergeAcceleratorTenantWidgetCompositionRecords,
  resolveAcceleratorTenantProductConfig,
  resolveAcceleratorWidgetSetComposition,
} from "@/lib/accelerator/productization";

describe("accelerator widget composition", () => {
  it("merges later columnSpan diffs onto earlier widget overrides without dropping existing fields", () => {
    const merged = mergeAcceleratorTenantWidgetCompositionRecords(
      {
        widgets: [
          {
            widgetId: "case_summary",
            slot: "canvas",
            order: 12,
            isRequired: false,
            defaultVisibility: "operator_only",
          },
        ],
      },
      {
        widgets: [
          {
            widgetId: "case_summary",
            columnSpan: 6,
          },
        ],
      },
    );

    expect(merged?.widgets).toHaveLength(1);
    expect(merged?.widgets[0]).toEqual({
      widgetId: "case_summary",
      enabled: null,
      slot: "canvas",
      order: 12,
      isRequired: false,
      defaultVisibility: "operator_only",
      columnSpan: 6,
    });
  });

  it("lets settings-level widget composition diffs refine metadata overrides for immigration layouts", () => {
    const config = resolveAcceleratorTenantProductConfig({
      id: "tenant-widget-composition-merge",
      slug: "tenant-widget-composition-merge",
      name: "Tenant Widget Composition Merge",
      metadata: {
        accelerator: {
          product: {
            presetKey: "immigration_workspace_accelerator_v1",
            overrides: {
              widgetComposition: {
                widgets: [
                  {
                    widgetId: "case_summary",
                    order: 12,
                    isRequired: false,
                    defaultVisibility: "operator_only",
                  },
                ],
              },
            },
          },
        },
      },
      settings: {
        accelerator: {
          product: {
            overrides: {
              widgetComposition: {
                widgets: [
                  {
                    widgetId: "case_summary",
                    columnSpan: 6,
                  },
                ],
              },
            },
          },
        },
      },
    });

    expect(config.widgetComposition?.widgets).toHaveLength(1);
    expect(config.widgetComposition?.widgets[0]).toEqual({
      widgetId: "case_summary",
      enabled: null,
      slot: null,
      order: 12,
      isRequired: false,
      defaultVisibility: "operator_only",
      columnSpan: 6,
    });

    expect(
      resolveAcceleratorWidgetSetComposition({
        widgetSet: config.widgetSetKey,
        widgetComposition: config.widgetComposition,
      }).widgets.find((widget) => widget.widgetId === "case_summary"),
    ).toMatchObject({
      slot: "canvas",
      order: 12,
      isRequired: false,
      defaultVisibility: "operator_only",
      columnSpan: 6,
    });
  });

  it("accepts either a widget-set key or a resolved widget-set instance", () => {
    const baseWidgetSet = getAcceleratorWidgetSet("accelerator_portfolio_v1");

    expect(baseWidgetSet).not.toBeNull();
    expect(resolveAcceleratorWidgetSetComposition({
      widgetSet: "accelerator_portfolio_v1",
      widgetComposition: {
        widgets: [
          { widgetId: "documents", enabled: false },
        ],
      },
    })).toEqual(resolveAcceleratorWidgetSetComposition({
      widgetSet: baseWidgetSet,
      widgetComposition: {
        widgets: [
          { widgetId: "documents", enabled: false },
        ],
      },
    }));
  });
});
