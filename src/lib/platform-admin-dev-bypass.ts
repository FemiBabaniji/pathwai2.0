export function canUseDevelopmentPlatformAdminBypassForHost(host: string | null | undefined) {
  if (process.env.NODE_ENV === "production") return false;
  if (process.env.PLATFORM_ADMIN_DEV_BYPASS === "false") return false;

  const normalizedHost = normalizeHost(host);
  if (!normalizedHost) return false;

  return normalizedHost === "localhost"
    || normalizedHost === "127.0.0.1"
    || normalizedHost === "::1"
    || normalizedHost === "0.0.0.0"
    || normalizedHost === "lvh.me"
    || normalizedHost.endsWith(".localhost")
    || normalizedHost.endsWith(".lvh.me");
}

function normalizeHost(host: string | null | undefined) {
  if (!host) return null;
  const normalized = host.trim().toLowerCase().replace(/^https?:\/\//, "");
  const withoutPath = normalized.split("/")[0] ?? normalized;
  const withoutPort = withoutPath.startsWith("[::1]")
    ? "::1"
    : withoutPath.split(":")[0];
  return withoutPort || null;
}
