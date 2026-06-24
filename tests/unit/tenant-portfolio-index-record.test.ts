import { describe, expect, it } from "vitest";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";
import type { AcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import {
  buildTenantPortfolioIndexRecord,
  buildTenantPortfolioIndexRecordFromImmigrationWorkspace,
  buildTenantPortfolioIndexRecordFromPortalState,
} from "@/lib/accelerator/tenant-controller/build-tenant-portfolio-index-record";
import { buildImmigrationWorkspacePublishedSnapshot } from "./tenant-portfolio-index.fixtures";

function buildSampleSnapshot(): AcceleratorPublishedSnapshot {
  const template = buildBfnSamplePortalTemplate();
  const dataPack = buildBfnSamplePortalDataPack();
  const presentation = buildBfnSamplePortalPresentation(template, dataPack);

  return {
    runtimeFamily: "accelerator",
    publishedAt: "2026-04-30T12:00:00.000Z",
    vertical: "accelerator",
    template: {
      id: template.templateId,
      versionId: template.versionId,
      slug: template.slug,
      ref: template.ref,
      name: template.name,
      summary: template.summary,
      version: template.version,
      draft: template.draft,
    },
    acceleratorDataPack: dataPack,
    acceleratorPresentation: presentation,
  };
}

describe("tenant portfolio index record", () => {
  it("builds a normalized tenant record from a published accelerator snapshot", () => {
    const snapshot = buildSampleSnapshot();

    const record = buildTenantPortfolioIndexRecord({
      tenantId: "tenant-1",
      portalId: "portal-1",
      portalSlug: "sora-health",
      packetId: "packet-1",
      snapshot,
      founderClaimed: true,
      includeRawDataPack: true,
    });

    expect(record.tenantId).toBe("tenant-1");
    expect(record.portalSlug).toBe("sora-health");
    expect(record.founderName).toBe("Naomi Clarke");
    expect(record.founderEmail).toBe("naomi@sample-bfn.coarray.com");
    expect(record.startupName).toBe("Sora Health");
    expect(record.stage).toBe("MVP");
    expect(record.cohort).toBe("BFN Incubator UofT 2026");
    expect(record.openTo).toContain("Investors");
    expect(record.supportAreas).toContain("Brand Partners");
    expect(record.strengths).toContain("Brand storytelling");
    expect(record.readinessScore).toBe(snapshot.acceleratorPresentation.readinessScore);
    expect(record.links).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "founder",
        href: "https://linkedin.com/in/naomiclarke",
      }),
      expect.objectContaining({
        kind: "website",
        href: "https://sorahealth.co",
      }),
    ]));
    expect(record.fieldSources?.founderName?.source).toBe("published_snapshot");
    expect(record.rawDataPack?.startup.name).toBe("Sora Health");
  });

  it("builds a tenant record directly from portal_state-compatible snapshot data", () => {
    const snapshot = buildSampleSnapshot();

    const record = buildTenantPortfolioIndexRecordFromPortalState({
      tenantId: "tenant-1",
      portalId: "portal-2",
      portalSlug: "sora-health",
      portalState: snapshot,
      updatedAt: "2026-04-30T15:30:00.000Z",
    });

    expect(record).toBeTruthy();
    expect(record?.updatedAt).toBe("2026-04-30T15:30:00.000Z");
    expect(record?.publishedAt).toBe("2026-04-30T12:00:00.000Z");
    expect(record?.headline).toContain("Culturally responsive period care");
  });

  it("builds a normalized tenant record from an immigration workspace snapshot", () => {
    const snapshot = buildImmigrationWorkspacePublishedSnapshot();

    const record = buildTenantPortfolioIndexRecordFromImmigrationWorkspace({
      tenantId: "tenant-1",
      portalId: "portal-immigration-1",
      portalSlug: "priya-singh-immigration-workspace",
      snapshot,
      updatedAt: "2026-05-04T10:30:00.000Z",
    });

    expect(record.portalSlug).toBe("priya-singh-immigration-workspace");
    expect(record.founderName).toBe("Priya Singh");
    expect(record.founderRole).toBe("Primary applicant");
    expect(record.startupName).toBe("Priya Singh Immigration Workspace");
    expect(record.stage).toBe("Eligibility assessment");
    expect(record.industries).toEqual(expect.arrayContaining(["Express Entry", "Canadian Experience Class", "Canada"]));
    expect(record.supportAreas).toContain("Upload police certificate");
    expect(record.links).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "schedule",
        href: "https://cal.com/immigration-demo/case-review",
      }),
    ]));
    expect(record.readinessScore).toBe(0);
    expect(record.rawDataPack).toBeNull();
  });
});
