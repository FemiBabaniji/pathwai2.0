import { describe, expect, it } from "vitest";
import { loadPortalRuntimeDescriptorForTenantId, resolvePortalRuntimeDescriptorFromTenant } from "@/lib/portal/runtime-family";
import { createSupabaseMock } from "../helpers/supabase";

describe("resolvePortalRuntimeDescriptorFromTenant", () => {
  it("keeps hospitality immigration-case tenants on the hospitality runtime", () => {
    const descriptor = resolvePortalRuntimeDescriptorFromTenant({
      id: "tenant-hospitality",
      slug: "harbor-advisory",
      metadata: {
        provisioningType: "immigration",
        vertical: "immigration",
      },
      settings: {},
    });

    expect(descriptor.runtimeFamily).toBe("hospitality");
    expect(descriptor.canonicalPageBase).toBe("/portal");
    expect(descriptor.productPresetKey).toBeNull();
  });

  it("maps accelerator tenants to the accelerator runtime family", () => {
    const descriptor = resolvePortalRuntimeDescriptorFromTenant({
      id: "tenant-accelerator",
      slug: "bfn-uoft",
      metadata: {
        provisioningType: "accelerator",
        vertical: "accelerator",
      },
      settings: {},
    });

    expect(descriptor.runtimeFamily).toBe("accelerator");
    expect(descriptor.canonicalPageBase).toBe("/t/portal");
  });

  it("maps immigration workspaces to the immigration runtime family", () => {
    const descriptor = resolvePortalRuntimeDescriptorFromTenant({
      id: "tenant-immigration",
      slug: "global-bridge",
      metadata: {
        provisioningType: "immigration_workspace",
        vertical: "accelerator",
      },
      settings: {},
    });

    expect(descriptor.runtimeFamily).toBe("immigration");
    expect(descriptor.tenantVertical).toBe("immigration");
    expect(descriptor.canonicalPageBase).toBe("/i/portal");
    expect(descriptor.canonicalApiBase).toBe("/api/i/portal");
  });

  it("keeps the async runtime descriptor loader aligned with db-backed custom presets", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            id: "tenant-custom",
            slug: "custom-network",
            name: "Custom Network",
            metadata: {
              provisioningType: "accelerator",
              vertical: "accelerator",
              accelerator: {
                product: {
                  presetKey: "custom_editorial_network_v2",
                },
              },
            },
            settings: null,
          },
        };
      }

      if (state.table === "accelerator_tenant_preset_registry" && state.action === "select") {
        return {
          data: [
            {
              key: "custom_editorial_network_v2",
              name: "Custom Editorial Network",
              enabled_pages: ["directory", "results", "settings"],
              theme_preset_key: "accelerator_editorial",
              shell_preset_key: "accelerator_editorial_shell",
              workspace_structure_key: "founder_portfolio_editorial_v1",
              widget_set_key: "accelerator_portfolio_editorial_v1",
              documents_filter_capability_preset_key: "founder_portfolio_default_v1",
              documents_filter_system: null,
              terminology_profile_key: "default_founder_networking_v1",
              intake_mapping_profile_key: "generic_founder_networking_v1",
              source_mapping_profile_key: "generic_airtable_founder_intake_v1",
              notification_preset_key: "generic_founder_notifications_v1",
              capability_preset_key: "networking_default",
              security_profile: "standard",
              directory_access_policy: "member_or_portal_holder",
              description: "Custom editorial accelerator preset.",
            },
          ],
        };
      }

      return { data: null };
    });

    const { data, error } = await loadPortalRuntimeDescriptorForTenantId({
      db: db as never,
      tenantId: "tenant-custom",
    });

    expect(error).toBeNull();
    expect(data).toEqual({
      runtimeFamily: "accelerator",
      tenantProvisioningType: "accelerator",
      tenantVertical: "accelerator",
      productPresetKey: "custom_editorial_network_v2",
      publicRouteStyle: "tenant_slug",
      securityProfile: "standard",
      canonicalPageBase: "/t/portal",
      canonicalApiBase: "/api/t/portal",
    });
  });
});
