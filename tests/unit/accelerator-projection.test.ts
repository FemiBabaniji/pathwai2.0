import { describe, expect, it } from "vitest";
import { buildAcceleratorDataPack } from "@/lib/accelerator/packet/build-packet";
import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import { resolveAcceleratorTenantProductConfig } from "@/lib/accelerator/productization";
import { buildAcceleratorPortalState } from "@/lib/accelerator/projector/build-portal-state";
import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";
import { STARTUP_PORTFOLIO_TEMPLATE } from "@/lib/accelerator/templates";
import { parseImmigrationWorkspacePublishedDescriptor } from "@/lib/immigration/workspace/published-snapshot";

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

describe("accelerator projection", () => {
  it("projects a deterministic accelerator portal snapshot without hospitality keys", () => {
    const dataPack = buildAcceleratorDataPack({
      template: loadedTemplate,
      engagement: { name: "Northwind AI", phase: "delivery" },
      existingDataPack: {
        startup: {
          name: "Northwind AI",
          oneLiner: "Applied AI for industrial maintenance",
        },
      },
    });

    const snapshot = buildAcceleratorPortalState({
      template: loadedTemplate,
      engagement: { name: "Northwind AI", phase: "delivery" },
      existingDataPack: dataPack,
      publishedAt: "2026-04-29T12:00:00.000Z",
    });
    const acceleratorSnapshot = parseAcceleratorPublishedSnapshot(snapshot);

    expect(acceleratorSnapshot).not.toBeNull();
    expect(acceleratorSnapshot?.vertical).toBe("accelerator");
    expect(acceleratorSnapshot?.template.slug).toBe("startup_portfolio");
    expect(acceleratorSnapshot?.acceleratorDataPack.startup.name).toBe("Northwind AI");
    expect(acceleratorSnapshot?.acceleratorPresentation.sections.length).toBeGreaterThan(0);
    expect("hospitalityTemplate" in snapshot).toBe(false);
    expect("hospitalityDataPack" in snapshot).toBe(false);
  });

  it("projects immigration workspace templates through the matter-native founder surface contract", () => {
    const immigrationTemplate: LoadedAcceleratorTemplate = {
      ...loadedTemplate,
      productConfig: resolveAcceleratorTenantProductConfig({
        id: "tenant-immigration",
        slug: "immigration-demo",
        name: "Immigration Demo",
        metadata: {
          accelerator: {
            product: {
              presetKey: "immigration_workspace_accelerator_v1",
            },
          },
        },
        settings: null,
      }),
    };

    const snapshot = buildAcceleratorPortalState({
      template: immigrationTemplate,
      engagement: { name: "Priya Singh PR File", phase: "delivery" },
      existingDataPack: {
        founder: {
          email: "priya@example.com",
          name: "Priya Singh",
        },
        startup: {
          name: "Priya Singh PR File",
        },
      },
      publishedAt: "2026-04-29T12:00:00.000Z",
    });

    expect(parseAcceleratorPublishedSnapshot(snapshot)).toBeNull();
    expect(parseImmigrationWorkspacePublishedDescriptor(snapshot)).toMatchObject({
      runtimeFamily: "immigration",
      snapshotKind: "immigration_workspace_v2",
      portalSummary: {
        clientName: "Priya Singh PR File",
        ownerName: "Priya Singh",
      },
    });
  });
});
