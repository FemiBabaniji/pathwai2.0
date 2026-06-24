import { describe, expect, it } from "vitest";
import { shouldUseHospitalityBlockRenderer } from "@/lib/hospitality/block-rollout";
import { getHospitalityTemplate } from "@/lib/hospitality/templates";

describe("hospitality block rollout", () => {
  it("enables the corporate block renderer for internal preview even without the global flag", () => {
    const template = getHospitalityTemplate("corporate");
    if (!template) {
      throw new Error("Corporate template not found");
    }

    expect(shouldUseHospitalityBlockRenderer({
      templateSlug: "corporate",
      hospitalityTemplate: {
        schemaVersion: template.schemaVersion,
        shell: template.shell,
        blocksByStage: template.blocksByStage,
      },
      preferBlockRenderer: true,
      globalBlockRendererEnabled: false,
    })).toBe(true);
  });

  it("enables the owner block renderer for internal preview even without the global flag", () => {
    const template = getHospitalityTemplate("owner");
    if (!template) {
      throw new Error("Owner template not found");
    }

    expect(shouldUseHospitalityBlockRenderer({
      templateSlug: "owner",
      hospitalityTemplate: {
        schemaVersion: template.schemaVersion,
        shell: template.shell,
        blocksByStage: template.blocksByStage,
      },
      preferBlockRenderer: true,
      globalBlockRendererEnabled: false,
    })).toBe(true);
  });

  it("keeps the renderer off for live public portals until the global flag is enabled", () => {
    const template = getHospitalityTemplate("corporate");
    if (!template) {
      throw new Error("Corporate template not found");
    }

    expect(shouldUseHospitalityBlockRenderer({
      templateSlug: "corporate",
      hospitalityTemplate: {
        schemaVersion: template.schemaVersion,
        shell: template.shell,
        blocksByStage: template.blocksByStage,
      },
      preferBlockRenderer: false,
      globalBlockRendererEnabled: false,
    })).toBe(false);

    expect(shouldUseHospitalityBlockRenderer({
      templateSlug: "corporate",
      hospitalityTemplate: {
        schemaVersion: template.schemaVersion,
        shell: template.shell,
        blocksByStage: template.blocksByStage,
      },
      preferBlockRenderer: false,
      globalBlockRendererEnabled: true,
    })).toBe(true);
  });

  it("keeps the owner renderer off for live public portals until the global flag is enabled", () => {
    const template = getHospitalityTemplate("owner");
    if (!template) {
      throw new Error("Owner template not found");
    }

    expect(shouldUseHospitalityBlockRenderer({
      templateSlug: "owner",
      hospitalityTemplate: {
        schemaVersion: template.schemaVersion,
        shell: template.shell,
        blocksByStage: template.blocksByStage,
      },
      preferBlockRenderer: false,
      globalBlockRendererEnabled: false,
    })).toBe(false);

    expect(shouldUseHospitalityBlockRenderer({
      templateSlug: "owner",
      hospitalityTemplate: {
        schemaVersion: template.schemaVersion,
        shell: template.shell,
        blocksByStage: template.blocksByStage,
      },
      preferBlockRenderer: false,
      globalBlockRendererEnabled: true,
    })).toBe(true);
  });
});
