import {
  applyAcceleratorTerminologyText,
  getAcceleratorTerminologyProfile,
} from "@/lib/accelerator/productization";

export function buildAcceleratorWorkspaceSubtitle(args: {
  tenantSlug: string;
  terminologyProfileKey?: string | null;
}) {
  const normalizedTenantSlug = args.tenantSlug.trim().toLowerCase();
  const terminologyProfile = getAcceleratorTerminologyProfile(
    args.terminologyProfileKey ?? "default_founder_networking_v1",
  ) ?? getAcceleratorTerminologyProfile("default_founder_networking_v1");
  const subtitle = normalizedTenantSlug.includes("uoft")
    ? "U of T · Founder ops"
    : "Accelerator · Founder ops";

  if (!terminologyProfile) {
    return subtitle;
  }

  return normalizedTenantSlug.includes("uoft")
    ? subtitle
    : applyAcceleratorTerminologyText({
      profile: terminologyProfile,
      text: subtitle,
    });
}
