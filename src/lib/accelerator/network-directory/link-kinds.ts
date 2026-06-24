import type {
  AcceleratorNetworkDirectoryLink,
  AcceleratorNetworkDirectoryLinkKind,
} from "./types";

const DIRECT_LINK_KINDS: readonly AcceleratorNetworkDirectoryLinkKind[] = [
  "demo",
  "facebook",
  "founder",
  "github",
  "instagram",
  "link",
  "linkedin",
  "schedule",
  "threads",
  "twitter",
  "website",
  "x",
  "youtube",
];

const DEFAULT_LINK_LABELS: Record<AcceleratorNetworkDirectoryLinkKind, string> = {
  demo: "Demo",
  facebook: "Facebook",
  founder: "Founder profile",
  github: "GitHub",
  instagram: "Instagram",
  link: "Link",
  linkedin: "LinkedIn",
  schedule: "Schedule",
  threads: "Threads",
  twitter: "X",
  website: "Website",
  x: "X",
  youtube: "YouTube",
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeHref(value: string) {
  const href = value.trim();
  if (/^(https?:|mailto:|tel:)/i.test(href) || href.startsWith("/")) {
    return href;
  }

  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(href)) {
    return `https://${href}`;
  }

  return href;
}

function isDirectoryLinkKind(value: string | null): value is AcceleratorNetworkDirectoryLinkKind {
  return DIRECT_LINK_KINDS.includes(value as AcceleratorNetworkDirectoryLinkKind);
}

function inferLinkKind(value: string) {
  const normalized = value.toLowerCase();
  if (normalized.includes("linkedin.com")) return "linkedin";
  if (normalized.includes("instagram.com")) return "instagram";
  if (normalized.includes("github.com")) return "github";
  if (normalized.includes("youtube.com") || normalized.includes("youtu.be")) return "youtube";
  if (normalized.includes("facebook.com") || normalized.includes("fb.com")) return "facebook";
  if (normalized.includes("threads.net")) return "threads";
  if (normalized.includes("twitter.com")) return "twitter";
  if (normalized.includes("x.com")) return "x";
  if (normalized.includes("calendly.com") || normalized.includes("calendar.app.google")) return "schedule";
  return null;
}

export function normalizeAcceleratorDirectoryLink(value: unknown): AcceleratorNetworkDirectoryLink | null {
  if (typeof value === "string") {
    return normalizeAcceleratorDirectoryLink({ href: value });
  }

  const record = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const rawHref = readString(record.href) ?? readString(record.url) ?? readString(record.value);
  if (!rawHref) return null;
  const href = normalizeHref(rawHref);
  if (href.includes("/admin/accelerator")) return null;

  const rawKind = readString(record.kind)?.toLowerCase() ?? null;
  const inferredKind = inferLinkKind(`${rawKind ?? ""} ${readString(record.label) ?? ""} ${href}`);
  const kind = inferredKind
    ?? (isDirectoryLinkKind(rawKind) ? rawKind : null)
    ?? (href.startsWith("mailto:") || href.startsWith("tel:") ? "link" : "website");
  const label = readString(record.label) ?? DEFAULT_LINK_LABELS[kind];
  return { href, kind, label };
}

export function normalizeAcceleratorDirectoryLinks(values: readonly unknown[]) {
  const seen = new Set<string>();
  return values
    .map(normalizeAcceleratorDirectoryLink)
    .filter((link): link is AcceleratorNetworkDirectoryLink => Boolean(link))
    .filter((link) => {
      const key = `${link.kind}:${link.href.trim().toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
