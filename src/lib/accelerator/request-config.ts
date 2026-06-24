export {
  buildDefaultAcceleratorRequestConfig,
  normalizeAcceleratorRequestConfig,
  normalizeRequestSchedule,
} from "./request-config-helpers";

export type AcceleratorRequestType = "one_time" | "recurring";
export type AcceleratorRequestLaunchMode =
  | "send_now"
  | "schedule_at"
  | "next_scheduled_cycle";
export type AcceleratorRequestTargetMode =
  | "all_founders"
  | "segment"
  | "specific_portals";
export type AcceleratorRequestCadence =
  | "one_time"
  | "weekly"
  | "monthly"
  | "quarterly";
export type AcceleratorRequestIntervalUnit = "weeks" | "months";

export type AcceleratorRequestSchedule = {
  cadence: AcceleratorRequestCadence;
  intervalValue: number;
  intervalUnit: AcceleratorRequestIntervalUnit;
  dueDay: number | null;
  sendTime: string | null;
  timezone: string | null;
  weekdaysOnly: boolean;
  scheduledAt: string | null;
};

export type AcceleratorRequestReminder = {
  id: string;
  label: string;
  enabled: boolean;
  offsetDays: number | null;
  subject: string | null;
  body: string | null;
};

export type AcceleratorRequestAutomationFlags = {
  operatorPreflightReminder: boolean;
  deliverabilityAlerts: boolean;
  aiResponseSummary: boolean;
};

export type AcceleratorRequestConfig = {
  requestType: AcceleratorRequestType;
  launchMode: AcceleratorRequestLaunchMode;
  targetMode: AcceleratorRequestTargetMode;
  targetPortalIds: readonly string[];
  schedule: AcceleratorRequestSchedule;
  reminders: readonly AcceleratorRequestReminder[];
  automationFlags: AcceleratorRequestAutomationFlags;
};

function atTime(base: Date, hhmm: string | null) {
  const copy = new Date(base);
  const [rawHours, rawMinutes] = (hhmm ?? "09:00").split(":");
  const hours = Number.parseInt(rawHours ?? "9", 10);
  const minutes = Number.parseInt(rawMinutes ?? "0", 10);
  copy.setHours(Number.isFinite(hours) ? hours : 9, Number.isFinite(minutes) ? minutes : 0, 0, 0);
  return copy;
}

function moveToWeekday(date: Date) {
  const copy = new Date(date);
  const day = copy.getDay();
  if (day === 6) {
    copy.setDate(copy.getDate() + 2);
  } else if (day === 0) {
    copy.setDate(copy.getDate() + 1);
  }
  return copy;
}

export function computeAcceleratorRequestNextRunAt(args: {
  config: AcceleratorRequestConfig;
  now?: Date;
}) {
  const now = args.now ?? new Date();
  const { schedule } = args.config;

  if (schedule.cadence === "one_time") {
    return schedule.scheduledAt ? new Date(schedule.scheduledAt) : null;
  }

  if (schedule.cadence === "weekly") {
    const next = atTime(new Date(now), schedule.sendTime);
    const step = Math.max(1, schedule.intervalValue) * 7;
    while (next <= now) {
      next.setDate(next.getDate() + step);
    }
    return schedule.weekdaysOnly ? moveToWeekday(next) : next;
  }

  const monthStep = schedule.cadence === "quarterly"
    ? Math.max(1, schedule.intervalValue || 3)
    : Math.max(1, schedule.intervalValue);
  const dueDay = Math.max(1, Math.min(28, schedule.dueDay ?? 1));
  const next = atTime(new Date(now.getFullYear(), now.getMonth(), dueDay), schedule.sendTime);
  while (next <= now) {
    next.setMonth(next.getMonth() + monthStep);
    next.setDate(dueDay);
  }
  return schedule.weekdaysOnly ? moveToWeekday(next) : next;
}

function isoDatePart(value: Date) {
  return value.toISOString().slice(0, 10);
}

function weekStart(date: Date) {
  const copy = new Date(date);
  const day = copy.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + offset);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function buildAcceleratorRequestCycleKey(args: {
  questionnaireSlug: string;
  config: AcceleratorRequestConfig;
  runAt: Date;
}) {
  const slug = args.questionnaireSlug.trim().toLowerCase();
  if (args.config.schedule.cadence === "weekly") {
    return `${slug}:week:${isoDatePart(weekStart(args.runAt))}`;
  }
  if (args.config.schedule.cadence === "monthly") {
    return `${slug}:month:${args.runAt.getUTCFullYear()}-${String(args.runAt.getUTCMonth() + 1).padStart(2, "0")}`;
  }
  if (args.config.schedule.cadence === "quarterly") {
    const quarter = Math.floor(args.runAt.getUTCMonth() / 3) + 1;
    return `${slug}:quarter:${args.runAt.getUTCFullYear()}-Q${quarter}`;
  }
  return `${slug}:once:${isoDatePart(args.runAt)}`;
}

export function buildAcceleratorRequestCycleLabel(args: {
  config: AcceleratorRequestConfig;
  runAt: Date;
}) {
  if (args.config.schedule.cadence === "weekly") {
    return `Week of ${args.runAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
  }
  if (args.config.schedule.cadence === "monthly") {
    return args.runAt.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }
  if (args.config.schedule.cadence === "quarterly") {
    const quarter = Math.floor(args.runAt.getUTCMonth() / 3) + 1;
    return `Q${quarter} ${args.runAt.getUTCFullYear()}`;
  }
  return args.runAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatAcceleratorRequestCadenceLabel(config: AcceleratorRequestConfig) {
  switch (config.schedule.cadence) {
    case "weekly":
      return "Weekly";
    case "monthly":
      return "Monthly";
    case "quarterly":
      return "Quarterly";
    default:
      return "One-time";
  }
}

export function isRecurringAcceleratorRequest(config: AcceleratorRequestConfig) {
  return config.requestType === "recurring" && config.schedule.cadence !== "one_time";
}
