import { describe, expect, it } from "vitest";
import {
  buildLoadedAcceleratorTemplateFromPublishedSnapshot,
  parseAcceleratorPublishedSnapshot,
} from "@/lib/accelerator/published-snapshot";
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

describe("accelerator published snapshot", () => {
  it("parses accelerator portal state and rebuilds a renderable template", () => {
    const snapshot = buildAcceleratorPortalState({
      template: loadedTemplate,
      engagement: { name: "Northwind AI", phase: "delivery" },
      existingDataPack: {
        startup: {
          name: "Northwind AI",
          oneLiner: "Applied AI for industrial maintenance",
        },
      },
      publishedAt: "2026-04-29T12:00:00.000Z",
    });

    const parsed = parseAcceleratorPublishedSnapshot(snapshot);
    expect(parsed?.runtimeFamily).toBe("accelerator");
    expect(parsed?.vertical).toBe("accelerator");
    expect(parsed?.template.slug).toBe("startup_portfolio");
    expect(parsed?.acceleratorPresentation.title).toBe("Northwind AI");
    expect(parsed?.portalDataPack).toEqual(parsed?.acceleratorDataPack);
    expect(parsed?.portalLedger).toBeNull();

    const rebuiltTemplate = parsed
      ? buildLoadedAcceleratorTemplateFromPublishedSnapshot(parsed)
      : null;

    expect(rebuiltTemplate?.versionId).toBe("version-1");
    expect(rebuiltTemplate?.draft.sections.length).toBeGreaterThan(0);
  });

  it("keeps legacy BFN snapshots parseable without inferring product config", () => {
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
    delete (legacySnapshot.template as Record<string, unknown>).productConfig;
    legacySnapshot.acceleratorDataPack = {
      ...(legacySnapshot.acceleratorDataPack as Record<string, unknown>),
      branding: {
        tenantName: "BFN Incubator UofT",
        accentColor: null,
        logoUrl: null,
      },
    };

    const parsed = parseAcceleratorPublishedSnapshot(legacySnapshot);
    expect(parsed?.runtimeFamily).toBe("accelerator");
    expect(parsed?.template.productConfig).toBeNull();
  });

  it("parses the explicit portal data-pack and ledger aliases for authoring consumers", () => {
    const portalLedger = {
      provenance: {
        "identity.name": {
          source: "founder_intake",
          updatedAt: "2026-04-29T12:00:00.000Z",
          confidence: null,
          eventId: null,
        },
      },
      latestActivity: [],
      contextSubmissions: [],
      proposals: [],
      matchFeedback: [],
      documentProcessing: {},
    };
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

    const aliasedSnapshot = structuredClone(snapshot) as Record<string, unknown>;
    aliasedSnapshot.portalDataPack = aliasedSnapshot.acceleratorDataPack;
    aliasedSnapshot.portalLedger = portalLedger;
    delete aliasedSnapshot.acceleratorDataPack;
    delete aliasedSnapshot.portfolioState;

    const parsed = parseAcceleratorPublishedSnapshot(aliasedSnapshot);
    expect(parsed?.portalDataPack.startup.name).toBe("Northwind AI");
    expect(parsed?.portalLedger).toMatchObject({
      provenance: {
        "identity.name": {
          source: "founder_intake",
          updatedAt: "2026-04-29T12:00:00.000Z",
          confidence: null,
          eventId: null,
        },
      },
      latestActivity: [],
      proposals: [],
      matchFeedback: [],
    });
  });

  it("requires runtimeFamily to be persisted on the current snapshot contract", () => {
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

    expect(parseAcceleratorPublishedSnapshot(legacySnapshot)).toBeNull();
  });
});
