import { describe, expect, it } from "vitest";
import { resolveAcceleratorTenantProductConfig } from "@/lib/accelerator/productization";
import { buildAcceleratorAirtableSettingsSummary } from "@/lib/accelerator/settings/airtable";

describe("accelerator airtable settings summary", () => {
  it("builds mapping coverage and sample fields from the tenant product config", () => {
    const productConfig = resolveAcceleratorTenantProductConfig({
      id: "tenant-bfn",
      slug: "bfn-uoft",
      name: "BFN Incubator UofT",
      metadata: {
        accelerator: {
          product: {
            presetKey: "bfn_networking",
          },
        },
      },
      settings: null,
    });

    const summary = buildAcceleratorAirtableSettingsSummary({
      connection: {
        status: "live",
        webhookUrl: "https://bfn-uoft.coarray.com/api/intake/founder/airtable",
        tenantSlug: "bfn-uoft",
        secretConfigured: true,
        activeSourceCount: 2,
        linkedPortalCount: 8,
        baseCount: 1,
        tableLabels: ["Founder Intake"],
        lastSeenAt: "2026-05-12T11:55:00.000Z",
        loadError: null,
      },
      founderCount: 8,
      productConfig,
      recordsNeedingAttention: 2,
      reviewTaskCount: 3,
    });

    expect(summary).not.toBeNull();
    expect(summary?.brandName).toBe("BFN Incubator UofT");
    expect(summary?.fieldMapping).not.toBeNull();
    expect(summary?.fieldMapping).toMatchObject({
      sourceProfileName: "BFN Airtable Founder Intake V1",
      intakeProfileName: "BFN Founder Intake V1",
      requiredFieldCount: expect.any(Number),
      coveredRequiredFieldCount: expect.any(Number),
    });
    expect(summary?.fieldMapping?.sampleMappings).toEqual(expect.arrayContaining([
      expect.objectContaining({
        canonicalField: "startupName",
        sourceField: "Startup Name",
      }),
      expect.objectContaining({
        canonicalField: "cohortAcceptedInto",
        sourceField: "What cohort were you accepted into?",
      }),
    ]));
    expect(summary?.operations).toEqual({
      founderCount: 8,
      recordsNeedingAttention: 2,
      reviewTaskCount: 3,
    });
  });

  it("falls back cleanly when product mapping config is unavailable", () => {
    const summary = buildAcceleratorAirtableSettingsSummary({
      connection: {
        status: "ready",
        webhookUrl: "/api/intake/founder/airtable",
        tenantSlug: "tenant-slug",
        secretConfigured: false,
        activeSourceCount: 0,
        linkedPortalCount: 0,
        baseCount: 0,
        tableLabels: [],
        lastSeenAt: null,
        loadError: null,
      },
      founderCount: 0,
      productConfig: null,
      recordsNeedingAttention: 0,
      reviewTaskCount: 0,
    });

    expect(summary).toMatchObject({
      connection: {
        status: "ready",
      },
      brandName: null,
      fieldMapping: null,
      operations: {
        founderCount: 0,
        recordsNeedingAttention: 0,
        reviewTaskCount: 0,
      },
    });
  });
});
