import type { IrccFieldKind, IrccFieldOption } from "./types";

export const IRCC_ALLOWED_HOSTNAMES = [
  "onlineservices-servicesenligne.cic.gc.ca",
  "ircc.canada.ca",
  "www.canada.ca",
] as const;

export const LOCAL_BROWSER_EXTENSION_TEST_HOSTNAMES = [
  "localhost",
  "127.0.0.1",
  "[::1]",
  "lvh.me",
] as const;

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function normalizeExtensionText(value: string | null | undefined) {
  if (!value) {
    return "";
  }

  return normalizeWhitespace(value)
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function hashStableString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return `h${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

export function buildNearbyTextHash(nearby: readonly string[]) {
  return hashStableString(
    nearby
      .map((entry) => normalizeExtensionText(entry))
      .filter(Boolean)
      .join(" | "),
  );
}

export function buildOptionSignature(options: readonly IrccFieldOption[]) {
  return hashStableString(
    options
      .map((option) => `${normalizeExtensionText(option.text)}=${normalizeExtensionText(option.value)}`)
      .join("|"),
  );
}

export function buildFieldContextFingerprint(args: {
  kind: IrccFieldKind;
  nearbyTextHash: string;
  optionSignature: string;
}) {
  return `${args.kind}::${args.nearbyTextHash}::${args.optionSignature}`;
}

export function isAllowedIrccPageUrl(pageUrl: string) {
  try {
    const parsed = new URL(pageUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();
    if (
      LOCAL_BROWSER_EXTENSION_TEST_HOSTNAMES.includes(hostname as (typeof LOCAL_BROWSER_EXTENSION_TEST_HOSTNAMES)[number])
      || hostname.endsWith(".lvh.me")
    ) {
      return true;
    }

    return IRCC_ALLOWED_HOSTNAMES.some((entry) => hostname === entry || hostname.endsWith(`.${entry}`));
  } catch {
    return false;
  }
}

export function buildIrccPageSignature(args: {
  pageUrl: string;
  pageTitle?: string | null;
  headings?: readonly string[];
}) {
  try {
    const parsed = new URL(args.pageUrl);
    const headingKey = hashStableString(
      (args.headings ?? [])
        .slice(0, 4)
        .map((entry) => normalizeExtensionText(entry))
        .filter(Boolean)
        .join(" | "),
    );
    const titleKey = hashStableString(normalizeExtensionText(args.pageTitle));
    const normalizedPath = normalizeWhitespace(`${parsed.hostname}${parsed.pathname}`.toLowerCase());
    return `${normalizedPath}::${titleKey}::${headingKey}`;
  } catch {
    return hashStableString(`${normalizeExtensionText(args.pageTitle)}::${(args.headings ?? []).join("|")}`);
  }
}
