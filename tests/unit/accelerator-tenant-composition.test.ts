import { describe, expect, it } from "vitest";
import {
  resolveAcceleratorTenantPortalRegistration,
  resolveAcceleratorTenantProductConfig,
  resolveAcceleratorWidgetSetFromConfig,
} from "@/lib/accelerator/productization";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";
import { buildAcceleratorPortfolioRenderModel } from "@/lib/accelerator/portfolio";

function buildTenantConfig() {
  return resolveAcceleratorTenantProductConfig({
    id: "tenant-composed",
    slug: "tenant-composed",
    name: "Tenant Composed",
    metadata: {
      vertical: "accelerator",
    },
    settings: {
      accelerator: {
        product: {
          presetKey: "generic_accelerator",
          overrides: {
            shellRendererKey: "accelerator_editorial_portfolio",
            widgetComposition: {
              widgets: [
                { widgetId: "documents", enabled: false },
                { widgetId: "venture_website", defaultVisibility: "visible", order: 6, slot: "network" },
              ],
            },
          },
        },
      },
    },
  });
}

describe("accelerator tenant composition", () => {
  it("resolves tenant-managed shell selection and widget composition from config", () => {
    const config = buildTenantConfig();
    const registration = resolveAcceleratorTenantPortalRegistration(config);
    const widgetSet = resolveAcceleratorWidgetSetFromConfig(config);

    expect(config.shellRendererKey).toBe("accelerator_editorial_portfolio");
    expect(registration.shellVariantKey).toBe("accelerator_editorial");
    expect(widgetSet.widgets.map((widget) => widget.widgetId)).not.toContain("documents");
    expect(widgetSet.widgets.find((widget) => widget.widgetId === "venture_website")).toMatchObject({
      slot: "network",
      order: 6,
      defaultVisibility: "visible",
    });
  });

  it("uses the resolved tenant widget set when building the accelerator portfolio model", () => {
    const config = buildTenantConfig();
    const template = buildBfnSamplePortalTemplate();
    template.productConfig = config;
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);

    const model = buildAcceleratorPortfolioRenderModel({
      dataPack,
      presentation,
      productConfig: config,
      latestChanges: [],
    });

    expect(model.widgets.map((widget) => widget.id)).not.toContain("documents");
    expect(model.widgets.map((widget) => widget.id)).toContain("venture_website");
  });
});
