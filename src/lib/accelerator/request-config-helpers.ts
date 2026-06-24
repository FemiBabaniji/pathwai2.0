import type {
  AcceleratorRequestAutomationFlags,
  AcceleratorRequestCadence,
  AcceleratorRequestConfig,
  AcceleratorRequestIntervalUnit,
  AcceleratorRequestLaunchMode,
  AcceleratorRequestReminder,
  AcceleratorRequestSchedule,
  AcceleratorRequestTargetMode,
  AcceleratorRequestType,
} from "./request-config";

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readBoolean(value: unknown, fallback = false) {
  return typeof value === "boolean" ? value : fallback;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [] as string[];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function normalizeCadence(value: unknown): AcceleratorRequestCadence | null {
  switch (value) {
    case "one_time":
    case "weekly":
    case "monthly":
    case "quarterly":
      return value;
    default:
      return null;
  }
}

function normalizeTargetMode(value: unknown): AcceleratorRequestTargetMode | null {
  switch (value) {
    case "all_founders":
    case "segment":
    case "specific_portals":
      return value;
    default:
      return null;
  }
}

function normalizeLaunchMode(value: unknown): AcceleratorRequestLaunchMode | null {
  switch (value) {
    case "send_now":
    case "schedule_at":
    case "next_scheduled_cycle":
      return value;
    default:
      return null;
  }
}

function normalizeIntervalUnit(value: unknown): AcceleratorRequestIntervalUnit | null {
  switch (value) {
    case "weeks":
    case "months":
      return value;
    default:
      return null;
  }
}

function sanitizePositiveInteger(value: number | null, fallback: number) {
  return value && Number.isInteger(value) && value > 0 ? value : fallback;
}

export function normalizeRequestSchedule(
  value: unknown,
  fallbackRequestType: AcceleratorRequestType,
): AcceleratorRequestSchedule {
  const record = asRecord(value);
  const cadence = normalizeCadence(record.cadence) ?? (fallbackRequestType === "one_time" ? "one_time" : "quarterly");
  const defaultIntervalValue = cadence === "quarterly" ? 3 : 1;
  return {
    cadence,
    intervalValue: sanitizePositiveInteger(readNumber(record.intervalValue), defaultIntervalValue),
    intervalUnit: normalizeIntervalUnit(record.intervalUnit) ?? (cadence === "weekly" ? "weeks" : "months"),
    dueDay: sanitizePositiveInteger(readNumber(record.dueDay), 1),
    sendTime: readString(record.sendTime) ?? "09:00",
    timezone: readString(record.timezone) ?? "America/Toronto",
    weekdaysOnly: readBoolean(record.weekdaysOnly, true),
    scheduledAt: readString(record.scheduledAt),
  };
}

function normalizeRequestReminders(value: unknown) {
  if (!Array.isArray(value)) return [] as AcceleratorRequestReminder[];
  return value
    .map((entry, index) => {
      const record = asRecord(entry);
      const label = readString(record.label);
      if (!label) return null;
      return {
        id: readString(record.id) ?? `reminder-${index + 1}`,
        label,
        enabled: readBoolean(record.enabled, true),
        offsetDays: readNumber(record.offsetDays),
        subject: readString(record.subject),
        body: readString(record.body),
      } satisfies AcceleratorRequestReminder;
    })
    .filter((entry): entry is AcceleratorRequestReminder => Boolean(entry));
}

function normalizeAutomationFlags(value: unknown): AcceleratorRequestAutomationFlags {
  const record = asRecord(value);
  return {
    operatorPreflightReminder: readBoolean(record.operatorPreflightReminder, true),
    deliverabilityAlerts: readBoolean(record.deliverabilityAlerts, true),
    aiResponseSummary: readBoolean(record.aiResponseSummary, true),
  };
}

export function buildDefaultAcceleratorRequestConfig(
  requestType: AcceleratorRequestType = "recurring",
): AcceleratorRequestConfig {
  return {
    requestType,
    launchMode: requestType === "one_time" ? "send_now" : "next_scheduled_cycle",
    targetMode: "specific_portals",
    targetPortalIds: [],
    schedule: normalizeRequestSchedule({}, requestType),
    reminders: [],
    automationFlags: normalizeAutomationFlags({}),
  };
}

export function normalizeAcceleratorRequestConfig(args: {
  distribution: unknown;
  defaultRequestType?: AcceleratorRequestType | null;
}) {
  const record = asRecord(args.distribution);
  const requestType = (() => {
    switch (record.requestType) {
      case "one_time":
      case "recurring":
        return record.requestType;
      default:
        return args.defaultRequestType ?? null;
    }
  })();
  if (!requestType) {
    return null;
  }

  return {
    requestType,
    launchMode: normalizeLaunchMode(record.launchMode)
      ?? (requestType === "one_time" ? "send_now" : "next_scheduled_cycle"),
    targetMode: normalizeTargetMode(record.targetMode) ?? "specific_portals",
    targetPortalIds: readStringArray(record.targetPortalIds),
    schedule: normalizeRequestSchedule(record.schedule, requestType),
    reminders: normalizeRequestReminders(record.reminders),
    automationFlags: normalizeAutomationFlags(record.automationFlags),
  } satisfies AcceleratorRequestConfig;
}
