import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isImmigrationWorkspaceAcceleratorPresetKey,
  readAcceleratorTenantProductConfigRecord,
  resolveAcceleratorTenantProductConfig,
  type AcceleratorPublicRouteStyle,
  type AcceleratorTenantPresetKey,
  type AcceleratorTenantSecurityProfile,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import {
  type TenantVerticalPreset,
} from "@/lib/portal-vertical/types";
import {
  resolveTenantIdentityVerticalPreset,
  resolveTenantProvisioningTypeFromTenant,
  type TenantProvisioningType,
  usesAcceleratorProductizationForProvisioningType,
} from "@/lib/tenant/provisioning-types";

export type PortalRuntimeFamily = "hospitality" | "accelerator" | "immigration";

export type PortalCanonicalPageBase = "/portal" | "/t/portal" | "/i/portal";
export type PortalCanonicalApiBase = "/api/portal" | "/api/t/portal" | "/api/i/portal";
export type PortalRouteSearchParams = Record<string, string | number | boolean | null | undefined>;

export type PortalRuntimeDescriptor = {
  runtimeFamily: PortalRuntimeFamily;
  tenantProvisioningType: TenantProvisioningType | null;
  tenantVertical: TenantVerticalPreset | null;
  productPresetKey: AcceleratorTenantPresetKey | null;
  publicRouteStyle: AcceleratorPublicRouteStyle | "shared_portal" | null;
  securityProfile: AcceleratorTenantSecurityProfile | null;
  canonicalPageBase: PortalCanonicalPageBase;
  canonicalApiBase: PortalCanonicalApiBase;
};

type PortalRuntimeTenantRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  metadata?: unknown;
  settings?: unknown;
};

type PortalRouteArgs = {
  slug: string;
  token?: string | null;
  invite?: string | null;
  suffix?: string;
  searchParams?: PortalRouteSearchParams;
};

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function normalizeSuffix(value?: string) {
  if (!value) return "";
  return value.startsWith("/") ? value : `/${value}`;
}

function buildPortalQuery(args: Pick<PortalRouteArgs, "token" | "invite" | "searchParams">) {
  const search = new URLSearchParams();
  if (args.token) search.set("token", args.token);
  if (args.invite) search.set("invite", args.invite);
  for (const [key, value] of Object.entries(args.searchParams ?? {})) {
    if (value === null || value === undefined) continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export function resolveCanonicalPageBase(runtimeFamily: PortalRuntimeFamily): PortalCanonicalPageBase {
  switch (runtimeFamily) {
    case "accelerator":
      return "/t/portal";
    case "immigration":
      return "/i/portal";
    case "hospitality":
    default:
      return "/portal";
  }
}

export function resolveCanonicalApiBase(runtimeFamily: PortalRuntimeFamily): PortalCanonicalApiBase {
  switch (runtimeFamily) {
    case "accelerator":
      return "/api/t/portal";
    case "immigration":
      return "/api/i/portal";
    case "hospitality":
    default:
      return "/api/portal";
  }
}

export function resolvePortalRuntimeFamilyForAcceleratorPresetKey(
  presetKey: string | null | undefined,
): Extract<PortalRuntimeFamily, "accelerator" | "immigration"> {
  return isImmigrationWorkspaceAcceleratorPresetKey(presetKey) ? "immigration" : "accelerator";
}

export function resolvePortalRuntimeDescriptorFromTenant(
  tenant: PortalRuntimeTenantRow | null,
): PortalRuntimeDescriptor {
  if (!tenant) {
    return {
      runtimeFamily: "hospitality",
      tenantProvisioningType: null,
      tenantVertical: null,
      productPresetKey: null,
      publicRouteStyle: "shared_portal",
      securityProfile: null,
      canonicalPageBase: resolveCanonicalPageBase("hospitality"),
      canonicalApiBase: resolveCanonicalApiBase("hospitality"),
    };
  }

  const tenantProvisioningType = resolveTenantProvisioningTypeFromTenant({
    metadata: tenant.metadata,
    settings: tenant.settings,
  });
  const tenantVertical = resolveTenantIdentityVerticalPreset({
    metadata: tenant.metadata,
    settings: tenant.settings,
  });
  const acceleratorConfigRecord = readAcceleratorTenantProductConfigRecord({
    metadata: asRecord(tenant.metadata),
    settings: asRecord(tenant.settings),
  });
  const shouldResolveAcceleratorProductConfig = usesAcceleratorProductizationForProvisioningType(tenantProvisioningType)
    || tenantVertical === "accelerator"
    || acceleratorConfigRecord !== null;
  const acceleratorProductConfig = shouldResolveAcceleratorProductConfig
    ? resolveAcceleratorTenantProductConfig({
        id: tenant.id,
        slug: tenant.slug ?? null,
        name: tenant.name ?? null,
        metadata: asRecord(tenant.metadata),
        settings: asRecord(tenant.settings),
      })
    : null;
  const productPresetKey = acceleratorProductConfig?.presetKey ?? null;
  const runtimeFamily: PortalRuntimeFamily = tenantProvisioningType === "immigration_workspace"
    || isImmigrationWorkspaceAcceleratorPresetKey(productPresetKey)
    ? "immigration"
    : tenantProvisioningType === "accelerator" || tenantVertical === "accelerator"
      ? "accelerator"
      : "hospitality";

  return {
    runtimeFamily,
    tenantProvisioningType,
    tenantVertical,
    productPresetKey,
    publicRouteStyle: runtimeFamily === "hospitality"
      ? "shared_portal"
      : acceleratorProductConfig?.publicRouteStyle ?? null,
    securityProfile: runtimeFamily === "hospitality"
      ? null
      : acceleratorProductConfig?.securityProfile ?? null,
    canonicalPageBase: resolveCanonicalPageBase(runtimeFamily),
    canonicalApiBase: resolveCanonicalApiBase(runtimeFamily),
  };
}

export async function loadPortalRuntimeDescriptorForTenantId(args: {
  db: SupabaseClient;
  tenantId: string | null | undefined;
}): Promise<{ data: PortalRuntimeDescriptor | null; error: { message: string } | null }> {
  if (!args.tenantId) {
    return {
      data: resolvePortalRuntimeDescriptorFromTenant(null),
      error: null,
    };
  }

  const { data: tenantRow, error } = await args.db
    .from("tenants")
    .select("id, slug, name, metadata, settings")
    .eq("id", args.tenantId)
    .maybeSingle();

  if (error) {
    return {
      data: null,
      error: { message: error.message || "Failed to load tenant runtime descriptor" },
    };
  }

  const tenant = (tenantRow ?? null) as PortalRuntimeTenantRow | null;
  if (!tenant) {
    return {
      data: resolvePortalRuntimeDescriptorFromTenant(null),
      error: null,
    };
  }

  const tenantProvisioningType = resolveTenantProvisioningTypeFromTenant({
    metadata: tenant.metadata,
    settings: tenant.settings,
  });
  const tenantVertical = resolveTenantIdentityVerticalPreset({
    metadata: tenant.metadata,
    settings: tenant.settings,
  });
  const acceleratorConfigRecord = readAcceleratorTenantProductConfigRecord({
    metadata: asRecord(tenant.metadata),
    settings: asRecord(tenant.settings),
  });
  const shouldResolveAcceleratorProductConfig = usesAcceleratorProductizationForProvisioningType(tenantProvisioningType)
    || tenantVertical === "accelerator"
    || acceleratorConfigRecord !== null;

  if (!shouldResolveAcceleratorProductConfig) {
    return {
      data: resolvePortalRuntimeDescriptorFromTenant(tenant),
      error: null,
    };
  }

  const acceleratorProductConfig = await loadAcceleratorTenantProductConfig({
    db: args.db,
    tenantId: tenant.id,
  });

  if (!acceleratorProductConfig) {
    return {
      data: resolvePortalRuntimeDescriptorFromTenant(tenant),
      error: null,
    };
  }

  const productPresetKey = acceleratorProductConfig.presetKey ?? null;
  const runtimeFamily: PortalRuntimeFamily = tenantProvisioningType === "immigration_workspace"
    || isImmigrationWorkspaceAcceleratorPresetKey(productPresetKey)
    ? "immigration"
    : tenantProvisioningType === "accelerator" || tenantVertical === "accelerator"
      ? "accelerator"
      : "hospitality";

  return {
    data: {
      runtimeFamily,
      tenantProvisioningType,
      tenantVertical,
      productPresetKey,
      publicRouteStyle: runtimeFamily === "hospitality"
        ? "shared_portal"
        : acceleratorProductConfig.publicRouteStyle,
      securityProfile: runtimeFamily === "hospitality"
        ? null
        : acceleratorProductConfig.securityProfile,
      canonicalPageBase: resolveCanonicalPageBase(runtimeFamily),
      canonicalApiBase: resolveCanonicalApiBase(runtimeFamily),
    },
    error: null,
  };
}

export async function loadPortalRuntimeDescriptorForEngagementId(args: {
  db: SupabaseClient;
  engagementId: string;
}): Promise<{ data: PortalRuntimeDescriptor | null; error: { message: string } | null }> {
  const { data: engagementRow, error } = await args.db
    .from("engagements")
    .select("tenant_id")
    .eq("id", args.engagementId)
    .maybeSingle();

  if (error) {
    return {
      data: null,
      error: { message: error.message || "Failed to load engagement runtime descriptor" },
    };
  }

  return loadPortalRuntimeDescriptorForTenantId({
    db: args.db,
    tenantId: typeof engagementRow?.tenant_id === "string" ? engagementRow.tenant_id : null,
  });
}

export function buildPortalPagePath(args: PortalRouteArgs & { runtimeFamily: PortalRuntimeFamily }) {
  return `${resolveCanonicalPageBase(args.runtimeFamily)}/${encodeURIComponent(args.slug)}${normalizeSuffix(args.suffix)}${buildPortalQuery(args)}`;
}

export function buildPortalApiPath(args: PortalRouteArgs & { runtimeFamily: PortalRuntimeFamily }) {
  return `${resolveCanonicalApiBase(args.runtimeFamily)}/${encodeURIComponent(args.slug)}${normalizeSuffix(args.suffix)}${buildPortalQuery(args)}`;
}
