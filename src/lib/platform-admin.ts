import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import { evaluateEmployeeIdentity } from "@/lib/admin/employee";
import { isBfnDemoAdminUser } from "@/lib/accelerator/bfn/demo-admin-identity";
import type { AuthContext } from "@/lib/auth/requireAuth";
import { requireAuth } from "@/lib/auth/requireAuth";
import { createClient } from "@/lib/supabase/server";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { canUseDevelopmentPlatformAdminBypassForHost } from "@/lib/platform-admin-dev-bypass";

export type PlatformAdminContext = AuthContext & {
  isPlatformAdmin: true;
  employeeEmail: string;
};

const DEV_SUPER_ADMIN_USER_ID = "00000000-0000-4000-8000-000000000099";
const DEV_SUPER_ADMIN_EMAIL = "dev-super-admin@coarray.com";
const DEV_SUPER_ADMIN_PROVIDER = "coarray_dev_super_admin";

async function lookupPlatformAdmin(userId: string) {
  const db = getDemoAdminClient();
  if (!db) return null;

  const { data, error } = await db
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Platform admin lookup error:", error);
    return null;
  }

  return data;
}

// Lightweight boolean check for callers that want to branch behavior rather
// than reject the request. Safe to call on every request — the underlying
// query hits a tiny, indexed table.
export async function isUserPlatformAdmin(userId: string | null | undefined): Promise<boolean> {
  if (!userId) return false;
  const row = await lookupPlatformAdmin(userId);
  return Boolean(row);
}

export async function requirePlatformAdminRequest(args: { request?: NextRequest } = {}):
Promise<
  | { success: true; context: PlatformAdminContext }
  | { success: false; response: NextResponse }
> {
  const developmentContext = await resolveDevelopmentPlatformAdminContext({
    host: readRequestHost(args.request),
  });
  if (developmentContext) {
    return {
      success: true,
      context: developmentContext,
    };
  }

  const auth = await requireAuth();
  if (!auth.success) return auth;

  const employeeIdentity = evaluateEmployeeIdentity(auth.context.user);
  const employeeEmail = auth.context.user.email?.trim().toLowerCase() ?? null;
  if (!employeeIdentity.allowed || !employeeEmail) {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Forbidden", message: "Employee SSO is required for platform admin access" },
        { status: 403 },
      ),
    };
  }

  const platformAdmin = await lookupPlatformAdmin(auth.context.user.id);
  if (!platformAdmin && !canUseDevelopmentPlatformAdminBypass(auth.context.user)) {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Forbidden", message: "Platform admin access required" },
        { status: 403 },
      ),
    };
  }

  return {
    success: true,
    context: {
      ...auth.context,
      isPlatformAdmin: true,
      employeeEmail,
    },
  };
}

export async function requirePlatformAdminPage(nextPath = "/admin/tenants"): Promise<PlatformAdminContext> {
  const developmentContext = await resolveDevelopmentPlatformAdminContext({
    host: await readPageHost(),
  });
  if (developmentContext) {
    return developmentContext;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/auth/login?next=${encodeURIComponent(nextPath)}`);
  }

  const employeeIdentity = evaluateEmployeeIdentity(user);
  const employeeEmail = user.email?.trim().toLowerCase() ?? null;
  if (!employeeIdentity.allowed || !employeeEmail) {
    notFound();
  }

  const platformAdmin = await lookupPlatformAdmin(user.id);
  if (!platformAdmin && !canUseDevelopmentPlatformAdminBypass(user)) {
    notFound();
  }

  return {
    user,
    supabase,
    isPlatformAdmin: true,
    employeeEmail,
  };
}

function canUseDevelopmentPlatformAdminBypass(user: AuthContext["user"]) {
  return process.env.NODE_ENV !== "production" && isBfnDemoAdminUser(user);
}

async function resolveDevelopmentPlatformAdminContext(args: {
  host: string | null;
}): Promise<PlatformAdminContext | null> {
  if (!canUseDevelopmentPlatformAdminBypassForHost(args.host)) {
    return null;
  }

  return buildDevelopmentPlatformAdminContext({
    supabase: await createClient(args.host),
  });
}

function buildDevelopmentPlatformAdminContext(args: {
  supabase: PlatformAdminContext["supabase"];
}): PlatformAdminContext {
  const now = new Date().toISOString();
  const employeeEmail = process.env.PLATFORM_ADMIN_DEV_EMAIL?.trim().toLowerCase() || DEV_SUPER_ADMIN_EMAIL;

  return {
    user: {
      id: process.env.PLATFORM_ADMIN_DEV_USER_ID?.trim() || DEV_SUPER_ADMIN_USER_ID,
      aud: "authenticated",
      role: "authenticated",
      email: employeeEmail,
      email_confirmed_at: now,
      phone: "",
      confirmed_at: now,
      last_sign_in_at: now,
      app_metadata: {
        provider: DEV_SUPER_ADMIN_PROVIDER,
        providers: [DEV_SUPER_ADMIN_PROVIDER],
      },
      user_metadata: {
        full_name: "CoArray Dev Super Admin",
        name: "CoArray Dev Super Admin",
      },
      identities: [],
      created_at: now,
      updated_at: now,
      is_anonymous: false,
    },
    supabase: args.supabase,
    isPlatformAdmin: true,
    employeeEmail,
  } as PlatformAdminContext;
}

async function readPageHost() {
  try {
    const headerStore = await headers();
    return headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  } catch {
    return null;
  }
}

function readRequestHost(request?: NextRequest) {
  return request?.headers.get("x-forwarded-host") ?? request?.headers.get("host") ?? null;
}

export { canUseDevelopmentPlatformAdminBypassForHost };
