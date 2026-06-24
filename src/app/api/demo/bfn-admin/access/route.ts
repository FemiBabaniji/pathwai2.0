import { NextRequest, NextResponse } from "next/server";
import {
  BFN_DEMO_ADMIN_COOKIE_NAME,
  createBfnDemoAdminCookieValue,
  isBfnDemoAdminGateEnabledForTenant,
  normalizeBfnDemoAdminNextPath,
  verifyBfnDemoAdminPassword,
} from "@/lib/accelerator/bfn/demo-admin-access";
import { TENANT_OVERRIDE_COOKIE, resolveTenantBySlug } from "@/lib/tenant/resolve";

function readFormString(value: FormDataEntryValue | null) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function redirectToGate(request: NextRequest, tenantSlug: string, nextPath: string, error: string) {
  const url = new URL(`/${tenantSlug}/demo-admin`, resolveRequestOrigin(request));
  url.searchParams.set("next", nextPath);
  url.searchParams.set("error", error);
  return NextResponse.redirect(url, { status: 303 });
}

function resolveRequestOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin?.startsWith("http://") || origin?.startsWith("https://")) {
    return origin;
  }

  const forwardedHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (forwardedHost) {
    const forwardedProto = request.headers.get("x-forwarded-proto")
      ?? request.nextUrl.protocol.replace(/:$/, "")
      ?? "http";
    return `${forwardedProto}://${forwardedHost}`;
  }

  return request.nextUrl.origin;
}

function isSecureRequest(request: NextRequest) {
  return request.nextUrl.protocol === "https:" || process.env.NODE_ENV === "production";
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const tenantSlug = readFormString(formData.get("tenantSlug"));
  const password = readFormString(formData.get("password"));

  if (!tenantSlug) {
    return NextResponse.json({ error: "tenantSlug is required" }, { status: 400 });
  }

  const tenant = await resolveTenantBySlug(tenantSlug);
  if (!tenant || !isBfnDemoAdminGateEnabledForTenant(tenant.slug)) {
    return NextResponse.json({ error: "Demo admin access is not configured" }, { status: 404 });
  }

  const nextPath = normalizeBfnDemoAdminNextPath(readFormString(formData.get("next")), tenant.slug);
  if (!password || !verifyBfnDemoAdminPassword(password)) {
    return redirectToGate(request, tenant.slug, nextPath, "invalid");
  }

  const sessionCookie = await createBfnDemoAdminCookieValue(tenant);
  if (!sessionCookie) {
    return redirectToGate(request, tenant.slug, nextPath, "unavailable");
  }

  const response = NextResponse.redirect(new URL(nextPath, resolveRequestOrigin(request)), { status: 303 });
  const secure = isSecureRequest(request);
  response.cookies.set(BFN_DEMO_ADMIN_COOKIE_NAME, sessionCookie.value, {
    httpOnly: true,
    maxAge: sessionCookie.maxAge,
    path: "/",
    sameSite: "lax",
    secure,
  });
  response.cookies.set(TENANT_OVERRIDE_COOKIE, tenant.slug, {
    httpOnly: true,
    maxAge: sessionCookie.maxAge,
    path: "/",
    sameSite: "lax",
    secure,
  });

  return response;
}
