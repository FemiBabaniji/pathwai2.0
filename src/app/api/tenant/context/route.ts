import { NextRequest, NextResponse } from "next/server";
import {
  isDefaultHostAcceleratorProductConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { loadPortalRuntimeDescriptorForTenantId } from "@/lib/portal/runtime-family";
import { requireTenantRequestRole, type TenantRole } from "@/lib/tenant/auth";
import { getTenantCrudDb } from "@/lib/tenant/crud";
import { usesAcceleratorProductizationForProvisioningType } from "@/lib/tenant/provisioning-types";
import { resolveTenantFromRequest } from "@/lib/tenant/resolve";

const READ_ROLES: TenantRole[] = ["owner", "admin", "editor", "viewer"];

export async function GET(request: NextRequest) {
  const publicTenant = await resolveTenantFromRequest(request);
  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  if (publicTenant) {
    try {
      const [{ data: descriptor, error: descriptorError }, productConfig] = await Promise.all([
        loadPortalRuntimeDescriptorForTenantId({
          db,
          tenantId: publicTenant.id,
        }),
        loadAcceleratorTenantProductConfig({
          db,
          tenantId: publicTenant.id,
        }),
      ]);

      if (descriptorError || !descriptor) {
        throw new Error(descriptorError?.message || "Failed to load tenant runtime descriptor");
      }

      const usesAcceleratorNavigation = descriptor.tenantProvisioningType
        ? usesAcceleratorProductizationForProvisioningType(descriptor.tenantProvisioningType)
        : false;

      if (usesAcceleratorNavigation && isDefaultHostAcceleratorProductConfig(productConfig)) {
        return NextResponse.json({
          tenant: {
            id: publicTenant.id,
            slug: publicTenant.slug,
            name: publicTenant.name,
            role: "viewer",
            vertical: descriptor.tenantVertical ?? "generic",
            navPreset: "accelerator",
            productPresetKey: productConfig?.presetKey ?? null,
            publicRouteStyle: productConfig?.publicRouteStyle ?? null,
            terminologyProfileKey: productConfig?.terminologyProfileKey ?? null,
          },
        });
      }
    } catch (error) {
      console.error("Tenant context fetch error:", error);
      return NextResponse.json({ error: "Failed to load tenant context" }, { status: 500 });
    }
  }

  const auth = await requireTenantRequestRole(request, READ_ROLES);
  if (!auth.success) return auth.response;

  try {
    const [{ data: descriptor, error: descriptorError }, productConfig] = await Promise.all([
      loadPortalRuntimeDescriptorForTenantId({
        db,
        tenantId: auth.context.tenant.id,
      }),
      loadAcceleratorTenantProductConfig({
        db,
        tenantId: auth.context.tenant.id,
      }),
    ]);

    if (descriptorError || !descriptor) {
      throw new Error(descriptorError?.message || "Failed to load tenant runtime descriptor");
    }

    const usesAcceleratorNavigation = descriptor.tenantProvisioningType
      ? usesAcceleratorProductizationForProvisioningType(descriptor.tenantProvisioningType)
      : false;

    return NextResponse.json({
      tenant: {
        id: auth.context.tenant.id,
        slug: auth.context.tenant.slug,
        name: auth.context.tenant.name,
        role: auth.context.tenantRole,
        vertical: descriptor.tenantVertical ?? "generic",
        navPreset: usesAcceleratorNavigation ? "accelerator" : "default",
        productPresetKey: productConfig?.presetKey ?? null,
        publicRouteStyle: productConfig?.publicRouteStyle ?? null,
        terminologyProfileKey: productConfig?.terminologyProfileKey ?? null,
      },
    });
  } catch (error) {
    console.error("Tenant context fetch error:", error);
    return NextResponse.json({ error: "Failed to load tenant context" }, { status: 500 });
  }
}
