export function readArgValue(args: readonly string[], flags: readonly string[]) {
  for (let index = 0; index < args.length; index += 1) {
    const value = args[index];
    if (!value) {
      continue;
    }

    for (const flag of flags) {
      if (value === flag) {
        return args[index + 1] ?? null;
      }

      if (value.startsWith(`${flag}=`)) {
        return value.slice(flag.length + 1) || null;
      }
    }
  }

  return null;
}

export function hasFlag(args: readonly string[], flags: readonly string[]) {
  return flags.some((flag) => args.includes(flag));
}

export function resolvePrewarmHost(hostnameValue: string | null) {
  const normalized = hostnameValue?.trim() ?? "";
  if (!normalized) {
    return "127.0.0.1";
  }

  if (normalized === "0.0.0.0") {
    return "127.0.0.1";
  }

  if (normalized === "::" || normalized === "[::]") {
    return "::1";
  }

  return normalized;
}

export function buildPrewarmUrl(args: {
  host: string;
  pathName: string;
  port: string;
}) {
  const normalizedPath = args.pathName.startsWith("/") ? args.pathName : `/${args.pathName}`;
  return new URL(normalizedPath, `http://${formatHostForUrl(args.host)}:${args.port}`);
}

function formatHostForUrl(host: string) {
  if (host.includes(":") && !host.startsWith("[")) {
    return `[${host}]`;
  }
  return host;
}
