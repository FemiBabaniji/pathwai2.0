import { isLocalHost, isLocalNetworkHost, splitHostAndPort } from "@/lib/tenant/url";

type SupabaseCookieOptions = {
  domain?: string;
  path: "/";
  sameSite: "lax";
  secure?: boolean;
};

export function getSupabaseCookieOptions(hostOrUrl?: string | null): SupabaseCookieOptions {
  const { hostname } = splitHostAndPort(hostOrUrl);
  const normalizedHost = hostname.toLowerCase();

  const options: SupabaseCookieOptions = {
    path: "/",
    sameSite: "lax",
  };

  if (!normalizedHost) {
    return options;
  }

  if (normalizedHost === "lvh.me" || normalizedHost.endsWith(".lvh.me")) {
    return {
      ...options,
      domain: ".lvh.me",
    };
  }

  if (normalizedHost === "coarray.com" || normalizedHost.endsWith(".coarray.com")) {
    return {
      ...options,
      domain: ".coarray.com",
      secure: true,
    };
  }

  if (isLocalHost(normalizedHost) || isLocalNetworkHost(normalizedHost)) {
    return options;
  }

  return {
    ...options,
    secure: true,
  };
}
