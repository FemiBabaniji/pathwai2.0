function compact<T>(values: Array<T | null | undefined | false>) {
  return values.filter(Boolean) as T[];
}

export function cleanText(value: string | null | undefined) {
  return (value ?? "").trim().replace(/^[,\s-]+/, "");
}

export function compactValues<T>(values: Array<T | null | undefined | false>) {
  return compact(values);
}

export function readListText(value: string | null | undefined, fallback: readonly string[] = []) {
  const primary = cleanText(value);
  if (primary) {
    return primary;
  }

  return compact(fallback.map((item) => cleanText(item))).join("\n");
}

export function readSummaryText(value: string | null | undefined, fallback: readonly string[] = []) {
  const primary = cleanText(value);
  if (primary) {
    return primary;
  }

  return compact(fallback.map((item) => cleanText(item))).join(", ");
}

function formatRelativeTime(value: string) {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) {
    return "recently";
  }

  const diffSeconds = Math.round((timestamp - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const units = [
    { unit: "year" as const, seconds: 60 * 60 * 24 * 365 },
    { unit: "month" as const, seconds: 60 * 60 * 24 * 30 },
    { unit: "week" as const, seconds: 60 * 60 * 24 * 7 },
    { unit: "day" as const, seconds: 60 * 60 * 24 },
    { unit: "hour" as const, seconds: 60 * 60 },
    { unit: "minute" as const, seconds: 60 },
  ];

  for (const entry of units) {
    if (Math.abs(diffSeconds) >= entry.seconds) {
      return formatter.format(Math.round(diffSeconds / entry.seconds), entry.unit);
    }
  }

  return formatter.format(diffSeconds, "second");
}

export function formatSavedLabel(value: string | null | undefined) {
  const cleaned = cleanText(value);
  return cleaned ? `Saved ${formatRelativeTime(cleaned)}` : "Saved just now";
}

export function formatLinkDisplayValue(value: string) {
  try {
    const url = new URL(value);
    if (url.hostname.includes("linkedin.com")) {
      return url.pathname.replace(/\/+$/, "") || url.hostname;
    }

    return `${url.hostname}${url.pathname === "/" ? "" : url.pathname}`.replace(/\/+$/, "");
  } catch {
    return value.replace(/^mailto:/, "").replace(/^https?:\/\//, "");
  }
}

export function labelForProfileLink(value: string) {
  try {
    const url = new URL(value);
    if (url.hostname.includes("linkedin.com")) return "LinkedIn";
    if (url.hostname.includes("x.com") || url.hostname.includes("twitter.com")) return "X";
    return "Profile";
  } catch {
    return "Profile";
  }
}
