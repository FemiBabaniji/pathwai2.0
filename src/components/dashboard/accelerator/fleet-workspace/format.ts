import type { PathwaiTagTone } from "@/lib/design-system/pathwai/style";

export function formatTimestamp(value: string | null) {
  if (!value) return "No recent updates";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatActivityTimestamp(value: string | null) {
  if (!value) return "recently";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "recently";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function buildReadinessTagTone(label: string): PathwaiTagTone {
  if (label === "Investor-ready") {
    return "success";
  }
  if (label === "Developing") {
    return "accent";
  }
  return "warning";
}

export function buildFleetStatusTagTone(status: string): PathwaiTagTone {
  const normalized = status.trim().toLowerCase();

  if (normalized === "active") {
    return "success";
  }
  if (normalized.includes("draft") || normalized.includes("planning")) {
    return "accent";
  }
  if (normalized.includes("archiv") || normalized.includes("paused")) {
    return "warning";
  }
  return "neutral";
}

export function formatTemplatePinCount(count: number) {
  const visibleCount = count || 1;
  return `${visibleCount} template version pin${visibleCount === 1 ? "" : "s"}`;
}

export function humanizeStatus(value: string) {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (match) => match.toUpperCase());
}
