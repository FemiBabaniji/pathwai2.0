import {
  Check,
  FileText,
  Mail,
  Sparkles,
  TriangleAlert,
  Workflow,
} from "lucide-react";
import type { OperatorFeedItemCategory } from "@/lib/accelerator/results-workspace";
import type { ResultRowTone } from "./results-workspace-model-types";

const RESULTS_TIMEZONE = "UTC";

export function parseTimeMs(value: string | null | undefined) {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

export function buildInitials(value: string | null | undefined, fallback = "AC") {
  const words = (value ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return fallback.slice(0, 2).toUpperCase();
  return words.slice(0, 2).map((word) => word[0]?.toUpperCase() ?? "").join("");
}

export function formatShortDate(value: string | null, timeZone = RESULTS_TIMEZONE) {
  const timeMs = parseTimeMs(value);
  if (timeMs == null) return "Undated";
  return new Date(timeMs).toLocaleString("en-US", {
    day: "numeric",
    hour: "2-digit",
    hour12: false,
    minute: "2-digit",
    month: "short",
    timeZone,
  });
}

export function formatRelativeTime(value: string | null, nowMs: number) {
  const timeMs = parseTimeMs(value);
  if (timeMs == null) return "recently";
  const diffMs = nowMs - timeMs;
  const minuteMs = 60 * 1000;
  const hourMs = 60 * minuteMs;
  const dayMs = 24 * hourMs;

  if (diffMs < hourMs) return `${Math.max(1, Math.round(diffMs / minuteMs))} min ago`;
  if (diffMs < dayMs) return `${Math.max(1, Math.round(diffMs / hourMs))}h ago`;
  if (diffMs < 7 * dayMs) return `${Math.max(1, Math.round(diffMs / dayMs))}d ago`;
  return formatShortDate(value);
}

export function readResultStatusLabel(status: ResultRowTone) {
  switch (status) {
    case "review":
      return "AI reviewing";
    case "complete":
      return "Complete";
    case "failed":
      return "Delivery failed";
    case "partial":
      return "Incomplete";
    default:
      return "Draft";
  }
}

export function readResultToneColors(status: ResultRowTone) {
  switch (status) {
    case "review":
      return { dot: "#5B3FCC", text: "#4A30B0" };
    case "complete":
      return { dot: "#1F7A4D", text: "#1B1B18" };
    case "failed":
      return { dot: "#B43A3A", text: "#B43A3A" };
    case "partial":
      return { dot: "#B07300", text: "#8A5A00" };
    default:
      return { dot: "#B6B3A8", text: "#87857C" };
  }
}

export function readActivityPresentation(category: OperatorFeedItemCategory) {
  switch (category) {
    case "profile_updated_from_submission":
      return {
        icon: Sparkles,
        markBackground: "#F0EDFB",
        markBorder: "rgba(91,63,204,0.16)",
        markColor: "#5B3FCC",
        rowBackground: "rgba(91,63,204,0.05)",
      };
    case "submission_received":
    case "cycle_closed":
      return {
        icon: Check,
        markBackground: "#E8F2EC",
        markBorder: "rgba(31,122,77,0.16)",
        markColor: "#155F3B",
        rowBackground: "transparent",
      };
    case "delivery_failed":
      return {
        icon: TriangleAlert,
        markBackground: "#FBEAEA",
        markBorder: "rgba(180,58,58,0.16)",
        markColor: "#B43A3A",
        rowBackground: "transparent",
      };
    case "campaign_sent":
    case "campaign_scheduled":
      return {
        icon: Mail,
        markBackground: "#F6F5F2",
        markBorder: "rgba(27,27,24,0.08)",
        markColor: "#46443E",
        rowBackground: "transparent",
      };
    case "cycle_progress":
      return {
        icon: Workflow,
        markBackground: "#E8F2EC",
        markBorder: "rgba(31,122,77,0.16)",
        markColor: "#155F3B",
        rowBackground: "transparent",
      };
    default:
      return {
        icon: FileText,
        markBackground: "#F6F5F2",
        markBorder: "rgba(27,27,24,0.08)",
        markColor: "#46443E",
        rowBackground: "transparent",
      };
  }
}
