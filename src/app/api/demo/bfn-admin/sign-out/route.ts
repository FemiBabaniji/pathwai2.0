import { NextRequest, NextResponse } from "next/server";
import { BFN_DEMO_ADMIN_COOKIE_NAME } from "@/lib/accelerator/bfn/demo-admin-access";
import { TENANT_OVERRIDE_COOKIE } from "@/lib/tenant/resolve";

function isSecureRequest(request: NextRequest) {
  return request.nextUrl.protocol === "https:" || process.env.NODE_ENV === "production";
}

export async function POST(request: NextRequest) {
  const response = NextResponse.json({ ok: true });
  const secure = isSecureRequest(request);
  const cookieOptions = {
    httpOnly: true,
    maxAge: 0,
    path: "/",
    sameSite: "lax" as const,
    secure,
  };

  response.cookies.set(BFN_DEMO_ADMIN_COOKIE_NAME, "", cookieOptions);
  response.cookies.set(TENANT_OVERRIDE_COOKIE, "", cookieOptions);
  return response;
}
