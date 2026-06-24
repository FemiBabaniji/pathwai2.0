import { describe, expect, it } from "vitest";
import {
  resolveAcceleratorTenantAiHighlightColor,
} from "@/lib/accelerator/ai-highlight";
import { ACCELERATOR_TENANT_PRESETS } from "@/lib/accelerator/productization/tenant-presets";

describe("accelerator ai highlight", () => {
  it("uses the configured color when one is provided", () => {
    expect(resolveAcceleratorTenantAiHighlightColor({
      configuredColor: "#123456",
      defaultColor: "#0F8A5F",
    })).toBe("#123456");
  });

  it("uses the resolved preset default when one is provided", () => {
    expect(resolveAcceleratorTenantAiHighlightColor({
      defaultColor: "#0F8A5F",
    })).toBe("#0F8A5F");
  });

  it("does not infer a preset highlight when the preset default was not provided", () => {
    expect(resolveAcceleratorTenantAiHighlightColor({
    })).toBeNull();
  });

  it("uses the preset-provided default when callers pass it through", () => {
    expect(resolveAcceleratorTenantAiHighlightColor({
      defaultColor: ACCELERATOR_TENANT_PRESETS.bfn_networking.defaultAiHighlightColor,
    })).toBe(ACCELERATOR_TENANT_PRESETS.bfn_networking.defaultAiHighlightColor);

    expect(resolveAcceleratorTenantAiHighlightColor({
      defaultColor: ACCELERATOR_TENANT_PRESETS.immigration_workspace_accelerator_v1.defaultAiHighlightColor,
    })).toBe(ACCELERATOR_TENANT_PRESETS.immigration_workspace_accelerator_v1.defaultAiHighlightColor);
  });
});
