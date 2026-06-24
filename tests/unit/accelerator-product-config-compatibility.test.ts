import { describe, expect, it } from "vitest";
import {
  canonicalizeAcceleratorTenantProductContainer,
  normalizeResolvedAcceleratorTenantProductConfig,
} from "@/lib/accelerator/productization";

describe("accelerator product config compatibility keys", () => {
  it("rewrites legacy tenant product override keys to canonical values", () => {
    const result = canonicalizeAcceleratorTenantProductContainer({
      accelerator: {
        product: {
          presetKey: "bfn_networking",
          overrides: {
            shellPresetKey: "bfn_networking_shell",
            themePresetKey: "bfn_editorial",
            widgetSetKey: "bfn_founder_portfolio_v2",
          },
        },
      },
    });

    expect(result.changed).toBe(true);
    expect(result.value).toMatchObject({
      accelerator: {
        product: {
          presetKey: "bfn_networking",
          overrides: {
            shellPresetKey: "accelerator_editorial_shell",
            themePresetKey: "accelerator_editorial",
            widgetSetKey: "accelerator_portfolio_editorial_v1",
          },
        },
      },
    });
  });

  it("normalizes legacy resolved product config keys without changing tenant metadata", () => {
    const normalized = normalizeResolvedAcceleratorTenantProductConfig({
      tenantId: "tenant-1",
      tenantSlug: "tenant-1",
      tenantName: "Tenant 1",
      brandName: "Tenant 1",
      preset: {
        key: "bfn_networking",
        name: "BFN Networking",
        enabledPages: ["directory", "campaigns", "settings"],
        themePresetKey: "accelerator_editorial",
        shellPresetKey: "accelerator_editorial_shell",
        workspaceStructureKey: "founder_portfolio_editorial_v1",
        widgetSetKey: "accelerator_portfolio_editorial_v1",
        documentsFilterCapabilityPresetKey: "founder_portfolio_default_v1",
        terminologyProfileKey: "default_founder_networking_v1",
        intakeMappingProfileKey: "bfn_founder_intake_v1",
        sourceMappingProfileKey: "bfn_airtable_founder_intake_v1",
        notificationPresetKey: "bfn_founder_notifications_v1",
        capabilityPresetKey: "networking_default",
        securityProfile: "standard",
        directoryAccessPolicy: "member_or_portal_holder",
        description: "Editorial founder product",
      },
      presetKey: "bfn_networking",
      enabledPages: ["directory", "campaigns", "settings"],
      shellPresetKey: "bfn_networking_shell" as never,
      themePresetKey: "bfn_editorial" as never,
      workspaceStructureKey: "founder_portfolio_editorial_v1",
      widgetSetKey: "bfn_founder_portfolio_v2" as never,
      documentsFilterCapabilityPresetKey: "founder_portfolio_default_v1",
      documentsFilterSystem: null,
      terminologyProfileKey: "default_founder_networking_v1",
      intakeMappingProfileKey: "bfn_founder_intake_v1",
      sourceMappingProfileKey: "bfn_airtable_founder_intake_v1",
      notificationPresetKey: "bfn_founder_notifications_v1",
      publicRouteStyle: "default_host",
      securityProfile: "standard",
      directoryAccessPolicy: "member_or_portal_holder",
      rbac: null,
      paths: {
        founderIntake: "/founder-intake",
        directory: "/directory",
        dashboard: "/tenant-1/dashboard",
        campaigns: "/tenant-1/dashboard/campaigns",
      },
    });

    expect(normalized).toMatchObject({
      shellPresetKey: "accelerator_editorial_shell",
      themePresetKey: "accelerator_editorial",
      widgetSetKey: "accelerator_portfolio_editorial_v1",
      brandName: "Tenant 1",
      publicRouteStyle: "default_host",
    });
  });
});
