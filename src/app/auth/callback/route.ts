import { NextRequest, NextResponse } from "next/server";
import { AUTH_NEXT_COOKIE_NAME, normalizeAuthNextPath } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";
import { getPreferredAuthOrigin } from "@/lib/tenant/url";

type SupportedOtpType =
  | "signup"
  | "invite"
  | "magiclink"
  | "recovery"
  | "email_change"
  | "email";

const VALID_OTP_TYPES = new Set<SupportedOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function isInternalDevOrigin(origin: string) {
  try {
    const hostname = new URL(origin).hostname;
    return hostname === "0.0.0.0" || hostname === "::" || hostname === "[::]";
  } catch {
    return false;
  }
}

function resolveAuthRedirectOrigin(request: NextRequest, origin: string) {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = request.headers.get("host");

  if (forwardedHost) {
    return getPreferredAuthOrigin(forwardedHost) || origin;
  }

  if (isInternalDevOrigin(origin) && host) {
    return getPreferredAuthOrigin(host) || origin;
  }

  return origin;
}

// GET /auth/callback
// Handles magic link and OAuth redirects from Supabase
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const redirectOrigin = resolveAuthRedirectOrigin(request, origin);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type");
  const next = normalizeAuthNextPath(searchParams.get("next") ?? request.cookies.get(AUTH_NEXT_COOKIE_NAME)?.value);
  const authError = searchParams.get("error");
  const authErrorCode = searchParams.get("error_code");
  const authErrorDescription = searchParams.get("error_description");

  if (authError || authErrorCode || authErrorDescription) {
    return redirectToAuthError(
      redirectOrigin,
      authErrorDescription || authError || "Authentication provider returned an error.",
      authErrorCode || authError || undefined,
    );
  }

  if (code) {
    const supabase = await createClient(request.headers.get("host"));
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      // Successful auth - redirect to intended destination
      return clearAuthNextCookie(NextResponse.redirect(`${redirectOrigin}${next}`));
    }

    console.error("Auth code exchange failed:", error);
    return redirectToAuthError(
      redirectOrigin,
      error?.message || "We could not complete sign-in on this host.",
      error?.code,
    );
  }

  if (tokenHash && isSupportedOtpType(otpType)) {
    const supabase = await createClient(request.headers.get("host"));
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType,
    });

    if (!error && data.user) {
      return clearAuthNextCookie(NextResponse.redirect(`${redirectOrigin}${next}`));
    }

    console.error("Auth token verification failed:", error);
    return redirectToAuthError(
      redirectOrigin,
      error?.message || "We could not verify this sign-in link.",
      error?.code,
    );
  }

  // Auth failed - redirect to error page or login
  return clearAuthNextCookie(redirectToAuthError(redirectOrigin, "Missing authentication token."));
}
function redirectToAuthError(origin: string, message: string, code?: string) {
  const errorUrl = new URL("/auth/error", origin);
  errorUrl.searchParams.set("message", message);

  if (code) {
    errorUrl.searchParams.set("error_code", code);
  }

  return NextResponse.redirect(errorUrl);
}

function isSupportedOtpType(value: string | null): value is SupportedOtpType {
  return value !== null && VALID_OTP_TYPES.has(value as SupportedOtpType);
}

function clearAuthNextCookie(response: NextResponse) {
  response.cookies.set(AUTH_NEXT_COOKIE_NAME, "", {
    path: "/",
    maxAge: 0,
  });
  return response;
}
