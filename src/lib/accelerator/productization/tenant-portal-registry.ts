import type {
  FounderPortalSurfaceConfigInput,
  FounderPortalShellRendererCompatibilityKey,
} from "./founder-surface-contract";
import {
  normalizeFounderPortalShellRendererKey,
  resolveFounderPortalSurfaceContract,
} from "./founder-surface-contract";
import type { ResolvedAcceleratorTenantProductConfig } from "./schema";

export type AcceleratorTenantPortalModuleLibraryKey =
  | "accelerator_founder_portal_module_library_v1"
  | "immigration_workspace_module_library_v1";

export type AcceleratorTenantPortalShellVariantKey =
  | "accelerator_editorial"
  | "accelerator_shared"
  | "immigration_workspace";

export type AcceleratorTenantPortalRegistration = ReturnType<
  typeof resolveFounderPortalSurfaceContract
> & {
  brandName: string | null;
  compatibilityShellRendererKey: FounderPortalShellRendererCompatibilityKey;
  moduleLibraryKey: AcceleratorTenantPortalModuleLibraryKey;
  shellVariantKey: AcceleratorTenantPortalShellVariantKey;
};

function readBrandName(
  config: (FounderPortalSurfaceConfigInput & { brandName?: string | null })
    | ResolvedAcceleratorTenantProductConfig
    | null
    | undefined,
) {
  if (!config || !("brandName" in config)) {
    return null;
  }

  return typeof config.brandName === "string" && config.brandName.trim().length > 0
    ? config.brandName.trim()
    : null;
}

export function resolveAcceleratorTenantPortalShellVariantKey(
  shellRendererKey: FounderPortalShellRendererCompatibilityKey,
): AcceleratorTenantPortalShellVariantKey {
  switch (normalizeFounderPortalShellRendererKey(shellRendererKey)) {
    case "accelerator_editorial_portfolio":
      return "accelerator_editorial";
    case "immigration_workspace":
      return "immigration_workspace";
    case "accelerator_shared_portfolio":
    default:
      return "accelerator_shared";
  }
}

export function resolveAcceleratorTenantPortalModuleLibraryKey(
  shellVariantKey: AcceleratorTenantPortalShellVariantKey,
): AcceleratorTenantPortalModuleLibraryKey {
  return shellVariantKey === "immigration_workspace"
    ? "immigration_workspace_module_library_v1"
    : "accelerator_founder_portal_module_library_v1";
}

export function resolveAcceleratorTenantPortalRegistration(
  config: (FounderPortalSurfaceConfigInput & { brandName?: string | null })
    | ResolvedAcceleratorTenantProductConfig
    | null
    | undefined,
): AcceleratorTenantPortalRegistration {
  const surface = resolveFounderPortalSurfaceContract(config);
  const shellVariantKey = resolveAcceleratorTenantPortalShellVariantKey(
    surface.shellRendererKey,
  );

  return {
    ...surface,
    brandName: readBrandName(config),
    compatibilityShellRendererKey: surface.shellRendererKey,
    moduleLibraryKey: resolveAcceleratorTenantPortalModuleLibraryKey(
      shellVariantKey,
    ),
    shellVariantKey,
  };
}
