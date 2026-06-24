import { describe, expect, it } from "vitest";
import {
  resolveAcceleratorTenantProductConfig,
  resolveFounderPortalSurfaceContract,
} from "@/lib/accelerator/productization";

function resolveProductConfig(args: {
  presetKey: "bfn_networking" | "generic_accelerator" | "immigration_workspace_accelerator_v1";
  overrides?: Record<string, unknown> | null;
}) {
  return resolveAcceleratorTenantProductConfig({
    id: "tenant-1",
    slug: "tenant-1",
    name: "Tenant 1",
    metadata: {
      accelerator: {
        product: {
          presetKey: args.presetKey,
        },
      },
    },
    settings: args.overrides ? {
      accelerator: {
        product: {
          overrides: args.overrides,
        },
      },
    } : null,
  });
}

describe("founder portal surface contract", () => {
  it("resolves the BFN founder surface contract", () => {
    const contract = resolveFounderPortalSurfaceContract(resolveProductConfig({
      presetKey: "bfn_networking",
    }));

    expect(contract).toMatchObject({
      runtimeFamily: "accelerator",
      shellRendererKey: "accelerator_editorial_portfolio",
      workspaceStructureKey: "founder_portfolio_editorial_v1",
      widgetSetKey: "accelerator_portfolio_editorial_v1",
      documentsFilterCapabilityPresetKey: "founder_portfolio_default_v1",
      directoryAccessPolicy: "member_or_portal_holder",
      supportsSharedPortalHolderAccess: true,
      editingProviderRequired: true,
    });
  });

  it("resolves the generic accelerator founder surface contract", () => {
    const contract = resolveFounderPortalSurfaceContract(resolveProductConfig({
      presetKey: "generic_accelerator",
    }));

    expect(contract).toMatchObject({
      runtimeFamily: "accelerator",
      shellRendererKey: "accelerator_shared_portfolio",
      workspaceStructureKey: "generic_founder_portfolio_v1",
      widgetSetKey: "accelerator_portfolio_v1",
      documentsFilterCapabilityPresetKey: "founder_portfolio_default_v1",
      directoryAccessPolicy: "tenant_members_only",
      supportsSharedPortalHolderAccess: false,
      editingProviderRequired: true,
    });
  });

  it("resolves the immigration workspace founder surface contract", () => {
    const contract = resolveFounderPortalSurfaceContract(resolveProductConfig({
      presetKey: "immigration_workspace_accelerator_v1",
    }));

    expect(contract).toMatchObject({
      runtimeFamily: "immigration",
      shellRendererKey: "immigration_workspace",
      workspaceStructureKey: "immigration_reference_stack_v1",
      widgetSetKey: "immigration_workspace_matter_v2",
      documentsFilterCapabilityPresetKey: "immigration_workspace_default_v1",
      directoryAccessPolicy: "member_or_portal_holder",
      supportsSharedPortalHolderAccess: true,
      editingProviderRequired: true,
    });
  });

  it("respects founder surface overrides without a schema change", () => {
    const contract = resolveFounderPortalSurfaceContract(resolveProductConfig({
      presetKey: "generic_accelerator",
      overrides: {
        shellPresetKey: "bfn_networking_shell",
        workspaceStructureKey: "founder_portfolio_editorial_v1",
        widgetSetKey: "bfn_founder_portfolio_v2",
        directoryAccessPolicy: "member_or_portal_holder",
      },
    }));

    expect(contract).toMatchObject({
      runtimeFamily: "accelerator",
      shellRendererKey: "accelerator_editorial_portfolio",
      workspaceStructureKey: "founder_portfolio_editorial_v1",
      widgetSetKey: "accelerator_portfolio_editorial_v1",
      directoryAccessPolicy: "member_or_portal_holder",
      supportsSharedPortalHolderAccess: true,
    });
  });
});
