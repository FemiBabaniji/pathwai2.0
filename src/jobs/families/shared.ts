import { automationEventsRuntimeJob } from "../automation-events-runtime";
import { billingDailyUsageRollupJob } from "../billing-daily-usage-rollup";
import { billingDunningReminderJob } from "../billing-dunning-reminder";
import { emailReputationCheckJob } from "../email-reputation-check";
import { engagementCreateBlockJob } from "../engagement-create-block";
import { ingestionSummarizeAndIngestJob } from "../ingestion-summarize-and-ingest";
import { ingestionSummarizeJob } from "../ingestion-summarize";
import { immigrationFormsRenderJob } from "../immigration-forms-render";
import { immigrationQuestionnaireNormalizeJob } from "../immigration-questionnaire-normalize";
import { tenantInvitationExpiryJob } from "../tenant-invitation-expiry";
import type { KnownQueueJobName, QueueCronDefinition, QueueJobDefinition } from "@/lib/queue/types";

type AnyQueueJobDefinition = {
  [Name in KnownQueueJobName]: QueueJobDefinition<Name>;
}[KnownQueueJobName];

function defineQueueJobFamily<const T extends readonly AnyQueueJobDefinition[]>(definitions: T) {
  return definitions;
}

export const sharedQueueJobDefinitions = defineQueueJobFamily([
  ingestionSummarizeJob,
  ingestionSummarizeAndIngestJob,
  engagementCreateBlockJob,
  automationEventsRuntimeJob,
  emailReputationCheckJob,
  billingDailyUsageRollupJob,
  billingDunningReminderJob,
  tenantInvitationExpiryJob,
  immigrationQuestionnaireNormalizeJob,
  immigrationFormsRenderJob,
] as const);

export const sharedQueueCronDefinitions: QueueCronDefinition[] = [
  {
    jobName: "automation-events.runtime",
    cadenceMinutes: 1,
    buildPayload: () => ({
      maxEvents: 250,
      maxDeliveries: 25,
      sinceHours: 24,
    }),
  },
  {
    jobName: "email.reputation-check",
    cadenceMinutes: 24 * 60,
    buildPayload: () => ({
      lookbackHours: 24,
    }),
  },
  {
    jobName: "billing.dunning-reminder",
    cadenceMinutes: 60,
    buildPayload: () => ({}),
  },
  {
    jobName: "billing.daily-usage-rollup",
    cadenceMinutes: 24 * 60,
    buildPayload: ({ now }) => {
      const targetDate = new Date(now);
      targetDate.setUTCDate(targetDate.getUTCDate() - 1);
      targetDate.setUTCHours(0, 0, 0, 0);
      return {
        usageDate: targetDate.toISOString().slice(0, 10),
      };
    },
  },
  {
    jobName: "tenant.invitation-expiry",
    cadenceMinutes: 60,
    buildPayload: () => ({}),
  },
];
