import type { SettingsStatusTone as MentorStatusTone } from "@/components/dashboard/accelerator/settings/SettingsUiPrimitives";
import type {
  SettingsMentor,
  SettingsMentorAccess,
} from "./settings-page-types";

export function downloadJsonFile(filename: string, payload: Record<string, unknown>) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 0);
}

export function buildInitials(value: string) {
  const words = value.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (words.length === 0) return "OP";
  return words.map((word) => word[0]?.toUpperCase() ?? "").join("");
}

export function formatDateLabel(value: string | null) {
  if (!value) return "Just now";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Just now";
  return parsed.toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function mentorStatusMeta(mentor: SettingsMentor) {
  if (mentor.availability === "paused") {
    return { label: "Paused", tone: "paused" as MentorStatusTone };
  }

  if (mentor.availability === "limited") {
    return { label: "Pending", tone: "pending" as MentorStatusTone };
  }

  return { label: "Active", tone: "active" as MentorStatusTone };
}

export function mentorWorkspaceAccessMeta(args: {
  access: SettingsMentorAccess | null | undefined;
  assignmentCount: number;
}) {
  if (args.assignmentCount === 0) {
    return { label: "Registry only", tone: "neutral" as const };
  }

  switch (args.access?.status) {
    case "active":
      return { label: "Portal access active", tone: "success" as const };
    case "invite_pending":
      return { label: "Invite pending", tone: "warning" as const };
    case "email_required":
      return { label: "Email required", tone: "warning" as const };
    case "invite_required":
      return { label: "Invite needed", tone: "warning" as const };
    default:
      return { label: "Registry only", tone: "neutral" as const };
  }
}

export function humanizeEmailName(email: string) {
  const localPart = email.split("@")[0] ?? email;
  return localPart
    .split(/[._-]+/g)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join(" ");
}

export function splitEmails(value: string) {
  return [...new Set(value
    .split(/[\n,;]/g)
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0))];
}
