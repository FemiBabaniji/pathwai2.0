import { describe, expect, it } from "vitest";
import {
  BFN_SAMPLE_PORTAL_PATH,
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";

describe("BFN sample portal", () => {
  it("keeps a stable public sample path", () => {
    expect(BFN_SAMPLE_PORTAL_PATH).toBe("/bfn-uoft/sample-portal");
  });

  it("builds branded sample data for the accelerator canvas", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);

    expect(dataPack.founder.name).toBe("Naomi Clarke");
    expect(dataPack.startup.name).toBe("Sora Health");
    expect(dataPack.branding.tenantName).toContain("Black Founders Network");
    expect(presentation.title).toBe("Sora Health");
    expect(presentation.readinessLabel).toBeTruthy();
  });
});
