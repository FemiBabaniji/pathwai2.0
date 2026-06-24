import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import { requirePlatformAdminRequest, type PlatformAdminContext } from "@/lib/platform-admin";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import type { TenantMembershipContext } from "@/lib/tenant/auth";
import { resolveTenantBySlug, type TenantHostContext } from "@/lib/tenant/resolve";

export type AdminSolutionsRouteContext = {
  platformAdmin: PlatformAdminContext;
  tenant: TenantHostContext;
  tenantContext: TenantMembershipContext;
  db: SupabaseClient;
};

export async function requireAdminSolutionsRouteContext(args: {
  request: NextRequest;
  tenantSlug?: string | null;
}): Promise<
  | { success: true; context: AdminSolutionsRouteContext }
  | { success: false; response: NextResponse }
> {
  const auth = await requirePlatformAdminRequest({ request: args.request });
  if (!auth.success) return auth;

  const tenantSlug = args.tenantSlug?.trim();
  if (!tenantSlug) {
    return {
      success: false,
      response: NextResponse.json({ error: "tenantSlug is required." }, { status: 400 }),
    };
  }

  const tenant = await resolveTenantBySlug(tenantSlug);
  if (!tenant) {
    return {
      success: false,
      response: NextResponse.json({ error: "Tenant not found." }, { status: 404 }),
    };
  }

  const db = getDemoAdminClient();
  if (!db) {
    return {
      success: false,
      response: NextResponse.json({ error: "Database not configured." }, { status: 500 }),
    };
  }

  return {
    success: true,
    context: {
      platformAdmin: auth.context,
      tenant,
      tenantContext: {
        ...auth.context,
        tenant,
        tenantRole: "owner",
        isPlatformAdmin: true,
      },
      db,
    },
  };
}

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : null;
}

export function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export function readArray(value: unknown) {
  return Array.isArray(value) ? value : null;
}

export function resolvePlatformAdminWriteUserId(context: AdminSolutionsRouteContext) {
  const provider = context.platformAdmin.user.app_metadata?.provider;
  return provider === "coarray_dev_super_admin" ? null : context.platformAdmin.user.id;
}

export function assertProductionTenantForSignedPublish(context: AdminSolutionsRouteContext) {
  const metadata = readRecord(context.tenant.metadata);
  if (metadata?.demo === true || metadata?.tenantEnvironment === "demo" || metadata?.provisioningType === "demo") {
    throw new Error("Demo tenants cannot prepare or execute a signed production publish. Create a production tenant before publishing generated app runtime state.");
  }
}

export function buildAdminRequestSessionFingerprint(request: NextRequest) {
  const sessionCookies = request.cookies.getAll()
    .filter((cookie) => isAuthSessionCookieName(cookie.name))
    .map((cookie) => ({
      name: cookie.name,
      valueHash: hashAcceleratorPrimitiveValue(cookie.value),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const userAgentHash = readHeader(request, "user-agent")
    ? hashAcceleratorPrimitiveValue(readHeader(request, "user-agent"))
    : null;
  const source = sessionCookies.length > 0
    ? {
        sessionCookies,
        userAgentHash,
      }
    : {
        developmentBypass: true,
        host: readHeader(request, "x-forwarded-host") ?? readHeader(request, "host"),
        userAgentHash,
      };
  return `sha256:${hashAcceleratorPrimitiveValue(source)}`;
}

function isAuthSessionCookieName(name: string) {
  const lower = name.toLowerCase();
  return lower.startsWith("sb-")
    || lower.includes("auth-token")
    || lower.includes("supabase")
    || lower.includes("session");
}

function readHeader(request: NextRequest, name: string) {
  const value = request.headers.get(name);
  return value && value.trim().length > 0 ? value.trim() : null;
}
