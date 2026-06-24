import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { createSupabaseMock } from "../helpers/supabase";

describe("accelerator tenant preset registry", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("loads a custom accelerator preset from the db-backed registry", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            id: "tenant-custom",
            slug: "custom-network",
            name: "Custom Network",
            metadata: {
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
              brand_logo_src: "https://cdn.example.com/custom-network-mark.svg",
              brand_logo_alt: "Custom Network mark",
              default_ai_highlight_color: "#0F8A5F",
            },
          ],
        };
      }

      return { data: null };
    });

    const config = await loadAcceleratorTenantProductConfig({
      db: db as never,
      tenantId: "tenant-custom",
    });

    expect(config).toMatchObject({
      presetKey: "custom_editorial_network_v2",
      themePresetKey: "accelerator_editorial",
      shellPresetKey: "accelerator_editorial_shell",
      workspaceStructureKey: "founder_portfolio_editorial_v1",
      widgetSetKey: "accelerator_portfolio_editorial_v1",
      intakeMappingProfileKey: "generic_founder_networking_v1",
      sourceMappingProfileKey: "generic_airtable_founder_intake_v1",
      notificationPresetKey: "generic_founder_notifications_v1",
      directoryAccessPolicy: "member_or_portal_holder",
      brandLogoSrc: "https://cdn.example.com/custom-network-mark.svg",
      brandLogoAlt: "Custom Network mark",
      defaultAiHighlightColor: "#0F8A5F",
    });
    expect(config?.enabledPages).toEqual(["directory", "results", "settings"]);
  });

  it("falls back to the built-in preset registry when the db table is unavailable", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    const db = createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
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
          },
        };
      }

      if (state.table === "accelerator_tenant_preset_registry" && state.action === "select") {
        return {
          data: null,
          error: {
            message: "relation \"public.accelerator_tenant_preset_registry\" does not exist",
          },
        };
      }

      return { data: null };
    });

    const config = await loadAcceleratorTenantProductConfig({
      db: db as never,
      tenantId: "tenant-bfn",
    });

    expect(config).toMatchObject({
      presetKey: "bfn_networking",
      themePresetKey: "accelerator_editorial",
      shellPresetKey: "accelerator_editorial_shell",
      directoryAccessPolicy: "member_or_portal_holder",
    });
    expect(warnSpy).toHaveBeenCalled();
  });
});
