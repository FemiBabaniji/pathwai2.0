import type { AcceleratorQuestionnaireTemplateRecord } from "./questionnaire-templates-shared";
import { buildBfnCohortIntakeSections } from "./questionnaire-templates-default-intake-sections";

function buildBfnCohortIntakeDistribution(tenantSlug: string) {
  return {
    publicLink: `/${tenantSlug}/founder-intake`,
    reminderCadence: "3, 7, and 14 days",
    submissionDeadline: "June 15, 2026",
    autoCreateProfile: true,
    notifyOperators: true,
    cadence: null,
    triggerType: null,
    readinessThreshold: null,
    goalEventType: null,
  } as const;
}

function buildBfnCohortIntakeIntegration() {
  return {
    airtable: {
      connected: true,
      workspaceName: "BFN Operations",
      baseName: "Founder Pipeline",
      sourceTable: "Cohort 8 Applications",
      sourceRecordCount: 142,
      syncDirection: "read_only",
      cadenceLabel: "Every 15 minutes",
      autoCreateProfiles: true,
      aiEnrichment: true,
      unmappedFields: ["Phone", "LinkedIn URL"],
      fieldMappings: [
        { sourceField: "Full Name", targetField: "founder.name", valueType: "string" },
        { sourceField: "Email", targetField: "founder.email", valueType: "email" },
        { sourceField: "Company", targetField: "venture.name", valueType: "string" },
        { sourceField: "Stage", targetField: "venture.stage", valueType: "enum" },
        { sourceField: "Description", targetField: "venture.summary", valueType: "text" },
        { sourceField: "Cohort", targetField: "founder.cohort", valueType: "link" },
        { sourceField: "Goals (text)", targetField: "founder.goals[]", valueType: "array" },
        { sourceField: "Submitted At", targetField: "founder.joined_at", valueType: "datetime" },
      ],
      recentSyncs: [
        { id: "sync-1", status: "live", summary: "Imported 3 new applicants from Airtable", detail: "Maya Rodriguez, Tope Nwankwo, Kojo Wilson · 0 errors", occurredAtLabel: "4m ago" },
        { id: "sync-2", status: "success", summary: "Synced 142 records · no changes", detail: "Pulled from Cohort 8 Applications", occurredAtLabel: "19m ago" },
        { id: "sync-3", status: "warning", summary: "Sync error · 1 record skipped", detail: "Missing required field \"Stage\" on Eze Onuoha's row", occurredAtLabel: "34m ago" },
        { id: "sync-4", status: "success", summary: "Imported 28 records on initial setup", detail: "First sync · field mapping applied", occurredAtLabel: "2d ago" },
      ],
    },
  } as const;
}

function buildBfnCohortIntakeUi() {
  return {
    eyebrow: "Primary intake · system of record",
    cardDescription: "The application form that opens new founder profiles. Connects to Airtable for legacy intake data and auto-creates founder profiles on submit.",
    featured: true,
    cardScheduleLabel: null,
    cardStatLabel: "28 / 32 responded",
    cardResponseRateLabel: null,
    highlightedResponseCount: 28,
    builderVisibleSectionIds: ["founder", "goals"],
    builderVisibleQuestionCount: 7,
    pipeline: {
      airtableCount: 142,
      airtableLabel: "Legacy applicants imported · last sync 4m ago",
      intakeCount: 28,
      intakeLabel: "New responses this cohort · 4 in review",
      founderProfileCount: 170,
      founderProfileLabel: "Total in directory · 24 created this month",
    },
    latestActivity: {
      summary: "New response from Maya Rodriguez",
      detail: "profile auto-created",
      occurredAtLabel: "8m ago",
    },
  } as const;
}

export function buildBfnCohortIntakeTemplate(args: {
  tenantId: string;
  tenantSlug: string;
  buildId: (slug: string) => string;
}): AcceleratorQuestionnaireTemplateRecord {
  return {
    id: args.buildId("cohort-8-intake"),
    tenantId: args.tenantId,
    questionnaireSlug: "cohort-8-intake",
    kind: "public_intake",
    deliveryMode: "public_link",
    status: "live",
    title: "Cohort 8 intake",
    description: "The application form that opens new founder profiles. Connects to Airtable for legacy data and auto-creates BFN profiles on submit.",
    sections: buildBfnCohortIntakeSections(),
    distribution: buildBfnCohortIntakeDistribution(args.tenantSlug),
    integration: buildBfnCohortIntakeIntegration(),
    ui: buildBfnCohortIntakeUi(),
    metadata: { estimatedMinutes: 10 },
    createdBy: null,
    updatedBy: null,
    createdAt: null,
    updatedAt: null,
  };
}
