import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import type {
  AcceleratorDirectoryAccessPolicy,
  AcceleratorPublicRouteStyle,
  AcceleratorTenantSecurityProfile,
} from "./schema";

export function resolveDefaultPresetKey() {
  return "generic_accelerator";
}

export function resolveDefaultRouteStyle(): AcceleratorPublicRouteStyle {
  return "tenant_slug";
}

export function resolveDefaultSecurityProfile(): AcceleratorTenantSecurityProfile {
  return "standard";
}

export function resolveDefaultDirectoryAccessPolicy(): AcceleratorDirectoryAccessPolicy {
  return "tenant_members_only";
}

export function buildProductPaths(args: {
  tenantSlug: string;
  publicRouteStyle: AcceleratorPublicRouteStyle;
}) {
  const workspacePaths = buildAcceleratorWorkspacePaths(args.tenantSlug);

  if (args.publicRouteStyle === "default_host") {
    return {
      founderIntake: "/founder-intake",
      directory: "/directory",
      dashboard: workspacePaths.dashboard,
      campaigns: workspacePaths.campaigns,
    };
  }

  return {
    founderIntake: `/${args.tenantSlug}/founder-intake`,
    directory: `/${args.tenantSlug}/directory`,
    dashboard: workspacePaths.dashboard,
    campaigns: workspacePaths.campaigns,
  };
}
