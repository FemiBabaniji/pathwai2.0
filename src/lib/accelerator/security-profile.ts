import type {
  AcceleratorTenantSecurityProfile,
  ResolvedAcceleratorTenantProductConfig,
} from "@/lib/accelerator/productization";

export const DEFAULT_ACCELERATOR_SECURITY_PROFILE: AcceleratorTenantSecurityProfile = "standard";

export function resolveAcceleratorSecurityProfile(
  config: Pick<ResolvedAcceleratorTenantProductConfig, "securityProfile"> | null | undefined,
): AcceleratorTenantSecurityProfile {
  return config?.securityProfile ?? DEFAULT_ACCELERATOR_SECURITY_PROFILE;
}

export function isSensitiveDocumentSecurityProfile(
  profile: AcceleratorTenantSecurityProfile | null | undefined,
) {
  return profile === "sensitive_documents";
}
