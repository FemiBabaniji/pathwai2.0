import type { AcceleratorDiscordAgentConfig, TenantDiscordConnectionSummary } from "@/lib/accelerator/discord-agent/types";
import type { DiscordSetupPortalEntry } from "./discord-settings-types";

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function buildInitials(value: string | null) {
  if (!value) return "BF";
  const parts = value.trim().split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "BF";
}

export function readCapabilityLabels(config: AcceleratorDiscordAgentConfig) {
  const labels: string[] = [];
  if (config.capabilities.networkingSearch) labels.push("directory search");
  if (config.capabilities.founderMatching) labels.push("founder matching");
  if (config.capabilities.startupHelp) labels.push("startup help");
  if (config.capabilities.updateRequestHandling) labels.push("update requests");
  if (config.capabilities.profileSummary) labels.push("founder summaries");
  if (config.capabilities.mentorMatching) labels.push("mentor matching");
  if (config.capabilities.introRecommendations) labels.push("intro recommendations");
  return labels;
}

function humanizeCapabilityLabel(value: string) {
  return value.replace(/_/g, " ");
}

export function summarizeCapabilities(values: readonly string[]) {
  if (values.length === 0) return "No live capabilities";
  const visible = values.slice(0, 2).map(humanizeCapabilityLabel);
  return values.length <= 2 ? visible.join(", ") : `${visible.join(", ")} +${values.length - 2}`;
}

export function formatPortalStatus(entry: DiscordSetupPortalEntry | null) {
  if (!entry) return { label: "Not connected", tone: "neutral" as const };
  if (entry.config.liveReadiness.liveReady) return { label: "Live", tone: "success" as const };
  if (entry.config.enabled || entry.config.guildId || entry.config.channelIds.length > 0) return { label: "Needs attention", tone: "warning" as const };
  return { label: "Not connected", tone: "neutral" as const };
}

export function formatConnectionBadge(status: TenantDiscordConnectionSummary["status"] | null | undefined) {
  if (status === "connected") return { label: "Connected", tone: "success" as const };
  if (status === "reconnect_required") return { label: "Reconnect required", tone: "warning" as const };
  return { label: "Not connected", tone: "neutral" as const };
}

export function formatTimestamp(value: string | null | undefined) {
  if (!value) return "Not recorded";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function parseCsvList(value: string) {
  return [...new Set(value.split(",").map((entry) => entry.trim()).filter(Boolean))];
}

export function badgeToneFromInspectorTone(
  tone: "critical" | "neutral" | "success" | "warning",
): "neutral" | "success" | "warning" {
  if (tone === "success") return "success";
  if (tone === "warning" || tone === "critical") return "warning";
  return "neutral";
}
