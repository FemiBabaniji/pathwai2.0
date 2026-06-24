import type {
  AcceleratorRequestAutomationFlags,
  AcceleratorRequestReminder,
  AcceleratorRequestSchedule,
} from "@/lib/accelerator/request-config";
import type {
  AcceleratorQuestionnaireAirtableConfig,
  AcceleratorQuestionnaireDistributionConfig,
  AcceleratorQuestionnaireUiConfig,
} from "./questionnaire-templates-shared";
import {
  asRecord,
  asRecordArray,
  readBoolean,
  readNumber,
  readString,
  readStringArray,
} from "./questionnaire-templates-normalize-shared";

export function normalizeAirtableConfig(value: unknown): AcceleratorQuestionnaireAirtableConfig | null {
  const record = asRecord(value);
  if (Object.keys(record).length === 0) return null;
  return {
    connected: readBoolean(record.connected, false),
    workspaceName: readString(record.workspaceName),
    baseName: readString(record.baseName),
    sourceTable: readString(record.sourceTable),
    sourceRecordCount: readNumber(record.sourceRecordCount),
    syncDirection: record.syncDirection === "write_back" || record.syncDirection === "two_way" ? record.syncDirection : "read_only",
    cadenceLabel: readString(record.cadenceLabel),
    autoCreateProfiles: readBoolean(record.autoCreateProfiles, false),
    aiEnrichment: readBoolean(record.aiEnrichment, false),
    unmappedFields: readStringArray(record.unmappedFields),
    fieldMappings: asRecordArray(record.fieldMappings).map((mapping) => ({
      sourceField: readString(mapping.sourceField) ?? "Source",
      targetField: readString(mapping.targetField) ?? "target.field",
      valueType: readString(mapping.valueType) ?? "string",
    })),
    recentSyncs: asRecordArray(record.recentSyncs).map((entry, index) => ({
      id: readString(entry.id) ?? `sync-${index + 1}`,
      status: entry.status === "warning" || entry.status === "live" ? entry.status : "success",
      summary: readString(entry.summary) ?? "Synced questionnaire data",
      detail: readString(entry.detail),
      occurredAtLabel: readString(entry.occurredAtLabel) ?? "Just now",
    })),
  };
}

export function normalizeDistributionConfig(value: unknown): AcceleratorQuestionnaireDistributionConfig {
  const record = asRecord(value);
  const requestSchedule = asRecord(record.schedule);
  const automationFlags = asRecord(record.automationFlags);
  return {
    publicLink: readString(record.publicLink),
    reminderCadence: readString(record.reminderCadence),
    submissionDeadline: readString(record.submissionDeadline),
    autoCreateProfile: readBoolean(record.autoCreateProfile, false),
    notifyOperators: readBoolean(record.notifyOperators, false),
    cadence: record.cadence === "weekly" || record.cadence === "monthly" || record.cadence === "quarterly" || record.cadence === "manual" ? record.cadence : null,
    triggerType: record.triggerType === "readiness_threshold" || record.triggerType === "goal_completion" ? record.triggerType : null,
    readinessThreshold: readNumber(record.readinessThreshold),
    goalEventType: readString(record.goalEventType),
    requestType: record.requestType === "one_time" || record.requestType === "recurring" ? record.requestType : null,
    launchMode: record.launchMode === "send_now" || record.launchMode === "schedule_at" || record.launchMode === "next_scheduled_cycle" ? record.launchMode : null,
    targetMode: record.targetMode === "all_founders" || record.targetMode === "segment" || record.targetMode === "specific_portals" ? record.targetMode : null,
    targetPortalIds: readStringArray(record.targetPortalIds),
    schedule: Object.keys(requestSchedule).length > 0
      ? {
          cadence: requestSchedule.cadence === "one_time" || requestSchedule.cadence === "weekly" || requestSchedule.cadence === "monthly" || requestSchedule.cadence === "quarterly" ? requestSchedule.cadence : "quarterly",
          intervalValue: readNumber(requestSchedule.intervalValue) ?? 1,
          intervalUnit: requestSchedule.intervalUnit === "weeks" ? "weeks" : "months",
          dueDay: readNumber(requestSchedule.dueDay),
          sendTime: readString(requestSchedule.sendTime),
          timezone: readString(requestSchedule.timezone),
          weekdaysOnly: readBoolean(requestSchedule.weekdaysOnly, true),
          scheduledAt: readString(requestSchedule.scheduledAt),
        } satisfies AcceleratorRequestSchedule
      : null,
    reminders: Array.isArray(record.reminders)
      ? asRecordArray(record.reminders).map((entry, index) => ({
          id: readString(entry.id) ?? `reminder-${index + 1}`,
          label: readString(entry.label) ?? `Reminder ${index + 1}`,
          enabled: readBoolean(entry.enabled, true),
          offsetDays: readNumber(entry.offsetDays),
          subject: readString(entry.subject),
          body: readString(entry.body),
        })) satisfies readonly AcceleratorRequestReminder[]
      : [],
    automationFlags: Object.keys(automationFlags).length > 0
      ? {
          operatorPreflightReminder: readBoolean(automationFlags.operatorPreflightReminder, true),
          deliverabilityAlerts: readBoolean(automationFlags.deliverabilityAlerts, true),
          aiResponseSummary: readBoolean(automationFlags.aiResponseSummary, true),
        } satisfies AcceleratorRequestAutomationFlags
      : null,
  };
}

export function normalizeUiConfig(value: unknown): AcceleratorQuestionnaireUiConfig {
  const record = asRecord(value);
  const pipeline = asRecord(record.pipeline);
  const latestActivity = asRecord(record.latestActivity);
  return {
    eyebrow: readString(record.eyebrow),
    cardDescription: readString(record.cardDescription),
    featured: readBoolean(record.featured, false),
    cardScheduleLabel: readString(record.cardScheduleLabel),
    cardStatLabel: readString(record.cardStatLabel),
    cardResponseRateLabel: readString(record.cardResponseRateLabel),
    highlightedResponseCount: readNumber(record.highlightedResponseCount),
    builderVisibleSectionIds: readStringArray(record.builderVisibleSectionIds),
    builderVisibleQuestionCount: readNumber(record.builderVisibleQuestionCount),
    pipeline: Object.keys(pipeline).length > 0
      ? {
          airtableCount: readNumber(pipeline.airtableCount),
          airtableLabel: readString(pipeline.airtableLabel),
          intakeCount: readNumber(pipeline.intakeCount),
          intakeLabel: readString(pipeline.intakeLabel),
          founderProfileCount: readNumber(pipeline.founderProfileCount),
          founderProfileLabel: readString(pipeline.founderProfileLabel),
        }
      : null,
    latestActivity: Object.keys(latestActivity).length > 0
      ? {
          summary: readString(latestActivity.summary) ?? "New questionnaire response received",
          detail: readString(latestActivity.detail),
          occurredAtLabel: readString(latestActivity.occurredAtLabel),
        }
      : null,
  };
}
