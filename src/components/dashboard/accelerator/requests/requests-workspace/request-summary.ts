import type { AcceleratorRequestWorkspaceItem } from "@/lib/accelerator/request-workspace";
import { formatDate } from "./utils";

export function buildCadenceDetail(request: AcceleratorRequestWorkspaceItem) {
  const schedule = request.template.distribution.schedule ?? {
    cadence: request.requestType === "one_time" ? "one_time" : "quarterly",
    intervalValue: request.requestType === "one_time" ? 1 : 3,
    intervalUnit: "months",
    dueDay: 1,
    sendTime: "09:00",
    timezone: "America/Toronto",
    weekdaysOnly: true,
    scheduledAt: null,
  };
  const dueDay = Math.max(1, Math.min(31, schedule.dueDay ?? 1));
  if (request.requestType === "one_time" || schedule.cadence === "one_time") {
    return schedule.scheduledAt ? `One-time · ${formatDate(schedule.scheduledAt)}` : "One-time send";
  }
  if (schedule.cadence === "weekly") {
    return `Every ${Math.max(1, schedule.intervalValue)} week${Math.max(1, schedule.intervalValue) === 1 ? "" : "s"}`;
  }
  if (schedule.cadence === "monthly") {
    return `Every month · due ${dueDay}${ordinalSuffix(dueDay).replace(String(dueDay), "")}`;
  }
  return `Every 3 months · due ${dueDay}${ordinalSuffix(dueDay).replace(String(dueDay), "")}`;
}

export function buildRequestIcon(request: AcceleratorRequestWorkspaceItem): "note" | "pulse" | "match" {
  const cadence = request.template.distribution.schedule?.cadence ?? (request.requestType === "one_time" ? "one_time" : "quarterly");
  if (cadence === "weekly" || cadence === "monthly") return "pulse";
  if (request.template.distribution.targetMode === "segment" && request.requestType === "one_time") return "match";
  return "note";
}

function ordinalSuffix(value: number) {
  const suffixes = ["th", "st", "nd", "rd"];
  const remainder = value % 100;
  return `${value}${suffixes[(remainder - 20) % 10] || suffixes[remainder] || suffixes[0]}`;
}
