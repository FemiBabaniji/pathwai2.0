export function splitHostAndPort(value?: string | null) {
  if (!value) {
    return { hostname: "", port: "" };
  }

  const normalized = value.trim().replace(/^https?:\/\//, "");
  const withoutPath = normalized.split("/")[0] ?? normalized;

  if (withoutPath.startsWith("[")) {
    const closingIndex = withoutPath.indexOf("]");
    const hostname = closingIndex >= 0 ? withoutPath.slice(0, closingIndex + 1) : withoutPath;
    const port = closingIndex >= 0 && withoutPath[closingIndex + 1] === ":"
      ? withoutPath.slice(closingIndex + 2)
      : "";
    return { hostname, port };
  }

  const separatorIndex = withoutPath.lastIndexOf(":");
  if (separatorIndex > -1 && withoutPath.indexOf(":") === separatorIndex) {
    return {
      hostname: withoutPath.slice(0, separatorIndex),
      port: withoutPath.slice(separatorIndex + 1),
    };
  }

  return { hostname: withoutPath, port: "" };
}

export function isLocalHost(value?: string | null) {
  if (!value) return false;
  const { hostname } = splitHostAndPort(value);
  const host = hostname.toLowerCase();
  return (
    host === "localhost"
    || host.endsWith(".localhost")
    || host === "lvh.me"
    || host.endsWith(".lvh.me")
    || host === "127.0.0.1"
    || host === "[::1]"
  );
}

function stripIpv6Brackets(hostname: string) {
  return hostname.startsWith("[") && hostname.endsWith("]")
    ? hostname.slice(1, -1)
    : hostname;
}

function isPrivateIpv4Host(hostname: string) {
  const octets = hostname.split(".").map((segment) => Number.parseInt(segment, 10));
  if (octets.length !== 4 || octets.some((segment) => Number.isNaN(segment) || segment < 0 || segment > 255)) {
    return false;
  }

  const [first, second] = octets;
  return first === 10
    || (first === 172 && second >= 16 && second <= 31)
    || (first === 192 && second === 168)
    || (first === 169 && second === 254);
}

function isPrivateIpv6Host(hostname: string) {
  const normalized = stripIpv6Brackets(hostname).toLowerCase();
  return normalized.startsWith("fc")
    || normalized.startsWith("fd")
    || normalized.startsWith("fe80:");
}

export function isLocalNetworkHost(value?: string | null) {
  if (!value) return false;
  const { hostname } = splitHostAndPort(value);
  const normalized = hostname.toLowerCase();

  if (!normalized || isLocalHost(normalized)) {
    return false;
  }

  return normalized.endsWith(".local")
    || isPrivateIpv4Host(normalized)
    || isPrivateIpv6Host(normalized);
}

export function getSuggestedTenantHostname(slug: string, _currentHost?: string | null) {
  void _currentHost;
  const normalizedSlug = slug.trim().toLowerCase();
  if (!normalizedSlug) return "";

  return `${normalizedSlug}.coarray.com`;
}

export function resolveRuntimeTenantHost(hostname: string, currentHost?: string | null) {
  const target = hostname.trim().toLowerCase();
  const current = splitHostAndPort(currentHost);

  if (!isLocalHost(current.hostname)) {
    return target;
  }

  const portSuffix = current.port ? `:${current.port}` : "";

  if (target.endsWith(".coarray.com")) {
    const subdomain = target.slice(0, -".coarray.com".length);
    return `${subdomain}.lvh.me${portSuffix}`;
  }

  if (target.endsWith(".lvh.me")) {
    return `${target}${portSuffix}`;
  }

  if (target.endsWith(".localhost")) {
    const subdomain = target.slice(0, -".localhost".length);
    return `${subdomain}.lvh.me${portSuffix}`;
  }

  if (target === "localhost" || target === "lvh.me") {
    return `lvh.me${portSuffix}`;
  }

  return target;
}

export function buildTenantHostUrl(hostname: string, pathname = "/dashboard", currentHost?: string | null) {
  const runtimeHost = resolveRuntimeTenantHost(hostname, currentHost);
  const protocol = isLocalHost(runtimeHost) ? "http" : "https";
  return `${protocol}://${runtimeHost}${pathname}`;
}

export function getCanonicalAppOrigin(originOrHost?: string | null) {
  if (!originOrHost) {
    return "";
  }

  const hasProtocol = /^https?:\/\//i.test(originOrHost);
  const parsed = new URL(hasProtocol ? originOrHost : `http://${originOrHost}`);
  const runtimeHost = resolveRuntimeTenantHost(parsed.host, parsed.host);
  const protocol = isLocalHost(runtimeHost) ? "http:" : parsed.protocol;

  return `${protocol}//${runtimeHost}`;
}

export function getPreferredAuthOrigin(originOrHost?: string | null) {
  const currentOrigin = getCanonicalAppOrigin(originOrHost);
  const configuredOrigin = getCanonicalAppOrigin(process.env.NEXT_PUBLIC_APP_URL);

  if (!configuredOrigin) {
    return currentOrigin;
  }

  if (!currentOrigin) {
    return configuredOrigin;
  }

  if (isLocalHost(originOrHost) || isLocalNetworkHost(originOrHost)) {
    if (configuredOrigin && !isLocalHost(configuredOrigin) && !isLocalNetworkHost(configuredOrigin)) {
      return configuredOrigin;
    }

    return currentOrigin;
  }

  if (!isLocalHost(currentOrigin) && isLocalHost(configuredOrigin)) {
    return configuredOrigin;
  }

  return isLocalHost(currentOrigin) && !isLocalHost(configuredOrigin)
    ? configuredOrigin
    : currentOrigin;
}
