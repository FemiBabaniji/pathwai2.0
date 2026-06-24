import { describe, expect, it } from "vitest";
import { parseLegacyCompatibleAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot-compat";
import { buildExplicitBfnAcceleratorProductConfig } from "@/lib/accelerator/productization/bfn-tenant-config";
import { resolveAcceleratorTenantProductConfig } from "@/lib/accelerator/productization";
import { buildAcceleratorPortalState } from "@/lib/accelerator/projector/build-portal-state";
import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";
import { STARTUP_PORTFOLIO_TEMPLATE } from "@/lib/accelerator/templates";

const loadedTemplate: LoadedAcceleratorTemplate = {
  templateId: "template-1",
  versionId: "version-1",
  slug: "startup_portfolio",
  ref: "startup_portfolio",
  name: "Startup Portfolio",
  summary: "Startup portfolio page for incubator and accelerator tenants.",
  fleetId: "fleet-1",
  version: 1,
  draft: STARTUP_PORTFOLIO_TEMPLATE,
};

describe("accelerator published snapshot compat", () => {
  it("does not invent product config from tenant branding text alone", () => {
    const snapshot = buildAcceleratorPortalState({
      template: loadedTemplate,
      engagement: { name: "Northwind AI", phase: "delivery" },
      existingDataPack: {
        startup: {
          name: "Northwind AI",
        },
      },
      publishedAt: "2026-04-29T12:00:00.000Z",
    }) as Record<string, unknown>;

    const legacySnapshot = structuredClone(snapshot) as Record<string, unknown>;
    delete legacySnapshot.runtimeFamily;
    delete (legacySnapshot.template as Record<string, unknown>).productConfig;
    legacySnapshot.acceleratorDataPack = {
      ...(legacySnapshot.acceleratorDataPack as Record<string, unknown>),
      branding: {
        tenantName: "BFN Incubator UofT",
        accentColor: null,
        logoUrl: null,
      },
    };

    const parsed = parseLegacyCompatibleAcceleratorPublishedSnapshot(legacySnapshot);
    expect(parsed?.runtimeFamily).toBe("accelerator");
    expect(parsed?.template.productConfig).toBeNull();
  });

  it("repairs legacy accelerator snapshots only when the caller supplies explicit product config", () => {
    const snapshot = buildAcceleratorPortalState({
      template: loadedTemplate,
      engagement: { name: "Northwind AI", phase: "delivery" },
      existingDataPack: {
        startup: {
          name: "Northwind AI",
        },
      },
      publishedAt: "2026-04-29T12:00:00.000Z",
    }) as Record<string, unknown>;

    const legacySnapshot = structuredClone(snapshot) as Record<string, unknown>;
    delete legacySnapshot.runtimeFamily;
    delete (legacySnapshot.template as Record<string, unknown>).productConfig;
    legacySnapshot.acceleratorDataPack = {
      ...(legacySnapshot.acceleratorDataPack as Record<string, unknown>),
      branding: {
        tenantName: "BFN Incubator UofT",
        accentColor: null,
        logoUrl: null,
      },
    };

    const fallbackProductConfig = resolveAcceleratorTenantProductConfig({
      id: "tenant-bfn",
      slug: "bfn-uoft",
      name: "BFN Incubator UofT",
      metadata: {
        accelerator: {
          product: buildExplicitBfnAcceleratorProductConfig({
            brandName: "BFN Incubator UofT",
          }),
        },
      },
      settings: null,
    });
    const parsed = parseLegacyCompatibleAcceleratorPublishedSnapshot(legacySnapshot, {
      fallbackProductConfig,
    });
    expect(parsed?.runtimeFamily).toBe("accelerator");
    expect(parsed?.template.productConfig?.presetKey).toBe("bfn_networking");
    expect(parsed?.template.productConfig?.shellPresetKey).toBe("accelerator_editorial_shell");
    expect(parsed?.template.productConfig?.directoryAccessPolicy).toBe("member_or_portal_holder");
    expect(parsed?.template.productConfig?.paths.directory).toBe("/directory");
  });
});
