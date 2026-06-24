import { getPreferredAuthOrigin } from "@/lib/tenant/url";

export const AUTH_NEXT_COOKIE_NAME = "coarray-auth-next";
export const DEFAULT_AUTH_NEXT_PATH = "/dashboard";

export function normalizeAuthNextPath(value?: string | null) {
  const candidate = decodeAuthNextPath(value);
  if (
    !candidate
    || !candidate.startsWith("/")
    || candidate.startsWith("//")
    || candidate.startsWith("/\\")
    || /[\u0000-\u001F\u007F]/.test(candidate)
  ) {
    return DEFAULT_AUTH_NEXT_PATH;
  }

  const pathPart = candidate.split(/[?#]/, 1)[0] ?? candidate;
  if (pathPart.includes("\\") || /%(?:2f|5c)/i.test(pathPart)) {
    return DEFAULT_AUTH_NEXT_PATH;
  }

  try {
    const parsed = new URL(candidate, "https://coarray.local");
    if (parsed.origin !== "https://coarray.local") {
      return DEFAULT_AUTH_NEXT_PATH;
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return DEFAULT_AUTH_NEXT_PATH;
  }
}

export function buildAuthCallbackUrl(nextPath?: string | null, origin?: string | null) {
  const callbackUrl = new URL("/auth/callback", getPreferredAuthOrigin(resolveBrowserOrigin(origin)));
  callbackUrl.searchParams.set("next", normalizeAuthNextPath(nextPath));
  return callbackUrl.toString();
}

export function getCurrentAuthNextPath() {
  if (typeof window === "undefined") {
    return DEFAULT_AUTH_NEXT_PATH;
  }

  return normalizeAuthNextPath(`${window.location.pathname}${window.location.search}`);
}

export function persistAuthNextPath(nextPath?: string | null) {
  if (typeof document === "undefined") {
    return;
  }

  const secureAttribute = typeof window !== "undefined" && window.location.protocol === "https:"
    ? "; Secure"
    : "";
  document.cookie = `${AUTH_NEXT_COOKIE_NAME}=${encodeURIComponent(normalizeAuthNextPath(nextPath))}; Path=/; Max-Age=600; SameSite=Lax${secureAttribute}`;
}

function decodeAuthNextPath(value?: string | null) {
  if (!value) {
    return "";
  }

  if (value.startsWith("/")) {
    return value;
  }

  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
}

function resolveBrowserOrigin(origin?: string | null) {
  if (origin) {
    return origin;
  }

  if (typeof window !== "undefined") {
    return window.location.origin;
  }

  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}
