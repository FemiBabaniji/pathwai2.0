import { describe, expect, it } from "vitest";
import {
  getTenantProvisioningTypeLabel,
  resolveTenantIdentityVerticalPreset,
  resolveTenantProvisioningIntent,
  resolveTenantProvisioningTypeFromTenant,
  resolveTenantWorkspaceVerticalPreset,
} from "@/lib/tenant/provisioning-types";

describe("tenant provisioning type helpers", () => {
  it("maps Immigration Workspace to an immigration runtime with the reusable preset", () => {
    expect(resolveTenantProvisioningIntent({
      provisioningType: "immigration_workspace",
    })).toEqual({
      provisioningType: "immigration_workspace",
      verticalPreset: "immigration",
      acceleratorProductPreset: "immigration_workspace_accelerator_v1",
    });
  });

  it("treats the immigration workspace preset as an Immigration Workspace tenant for admin surfaces", () => {
    expect(resolveTenantProvisioningTypeFromTenant({
      metadata: {
        vertical: "accelerator",
        accelerator: {
          product: {
            presetKey: "immigration_workspace_accelerator_v1",
          },
        },
      },
      settings: null,
    })).toBe("immigration_workspace");
  });

  it("separates immigration tenant identity from accelerator-backed workspace behavior", () => {
    const tenant = {
      metadata: {
        vertical: "accelerator",
        accelerator: {
          product: {
            presetKey: "immigration_workspace_accelerator_v1",
          },
        },
      },
      settings: null,
    };

    expect(resolveTenantIdentityVerticalPreset(tenant)).toBe("immigration");
    expect(resolveTenantWorkspaceVerticalPreset(tenant)).toBe("accelerator");
  });

  it("returns stable labels for admin display", () => {
    expect(getTenantProvisioningTypeLabel("generic")).toBe("Generic");
    expect(getTenantProvisioningTypeLabel("immigration_workspace")).toBe("Immigration Workspace");
  });
});
