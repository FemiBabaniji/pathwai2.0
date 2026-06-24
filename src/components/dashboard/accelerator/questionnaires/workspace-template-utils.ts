import type {
  AcceleratorFormFieldTemplate,
  AcceleratorQuestionnaireBlockMetadata,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireQuestionBlock,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireSection,
  AcceleratorQuestionnaireUploadBlock,
} from "@/lib/accelerator/questionnaire-templates-shared";
import { cloneAcceleratorQuestionnaireBlock } from "@/lib/accelerator/questionnaire-block-primitives";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import { BLANK_DELIVERY_MODE, BLANK_TEMPLATE_KIND } from "./workspace-constants";

export function countQuestions(sections: readonly AcceleratorQuestionnaireSection[]) {
  return sections.reduce((count, section) => count + section.blocks.length, 0);
}

export function normalizeWorkspaceEntry(entry: AcceleratorQuestionnaireWorkspaceTemplate) {
  return {
    ...entry,
    questionCount: countQuestions(entry.template.sections),
  } satisfies AcceleratorQuestionnaireWorkspaceTemplate;
}

export function createClientId(prefix: string) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function slugifyQuestionnaire(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function buildUniqueQuestionnaireSlug(base: string, existingSlugs: readonly string[]) {
  const normalizedBase = slugifyQuestionnaire(base) || "questionnaire";
  const existing = new Set(existingSlugs.map((slug) => slug.trim().toLowerCase()));
  if (!existing.has(normalizedBase)) {
    return normalizedBase;
  }

  let suffix = 2;
  while (existing.has(`${normalizedBase}-${suffix}`)) {
    suffix += 1;
  }
  return `${normalizedBase}-${suffix}`;
}

export function buildDraftQuestion(
  label = "New question",
  type: AcceleratorQuestionnaireQuestion["type"] = "text",
): AcceleratorQuestionnaireQuestion {
  return {
    id: createClientId("question"),
    label,
    helpText: null,
    type,
    required: false,
    options: type === "single_select" || type === "multi_select"
      ? [
          { id: createClientId("option"), label: "Option 1" },
          { id: createClientId("option"), label: "Option 2" },
        ]
      : [],
    saveTarget: {
      kind: "custom_questionnaire_field",
      fieldKey: slugifyQuestionnaire(label) || createClientId("field"),
    },
    validation: null,
  };
}

export function buildDraftQuestionBlock(
  question: AcceleratorQuestionnaireQuestion = buildDraftQuestion(),
  metadata?: AcceleratorQuestionnaireBlockMetadata | null,
): AcceleratorQuestionnaireQuestionBlock {
  return {
    id: question.id,
    kind: "question",
    field: question,
    metadata: metadata ?? null,
  };
}

function buildDraftRequestField(label = "Support detail"): AcceleratorFormFieldTemplate {
  const id = createClientId("request-field");
  return {
    id,
    label,
    helpText: null,
    type: "text",
    required: false,
    options: [],
    validation: null,
  };
}

export function buildDraftUploadBlock(label = "New document request"): AcceleratorQuestionnaireUploadBlock {
  return {
    id: createClientId("upload"),
    kind: "upload",
    label,
    helpText: "Ask the founder to upload a supporting document in the portal.",
    required: false,
    acceptedFileTypes: ["pdf", "png", "jpg", "jpeg", "webp"],
    maxFiles: 1,
  };
}

export function buildDraftRequestBlock(title = "New help request"): AcceleratorQuestionnaireRequestBlock {
  return {
    id: createClientId("request"),
    kind: "request",
    title,
    description: "Collect the details needed before the team reviews this request.",
    requestPurpose: "founder_help_request",
    required: false,
    fields: [buildDraftRequestField()],
  };
}

export function buildDraftSection(title = "New section"): AcceleratorQuestionnaireSection {
  return {
    id: createClientId("section"),
    title,
    description: null,
    blocks: [buildDraftQuestionBlock()],
  };
}

export function buildDraftTemplateEntry(args: {
  existingSlugs: readonly string[];
  tenantSlug: string;
}): AcceleratorQuestionnaireWorkspaceTemplate {
  const title = "New questionnaire";
  const slug = buildUniqueQuestionnaireSlug(title, args.existingSlugs);
  const section = buildDraftSection("Section 1");

  return normalizeWorkspaceEntry({
    template: {
      id: createClientId("questionnaire"),
      tenantId: args.tenantSlug,
      questionnaireSlug: slug,
      kind: BLANK_TEMPLATE_KIND,
      deliveryMode: BLANK_DELIVERY_MODE,
      status: "draft",
      title,
      description: "Describe what founders should answer and what you want this questionnaire to capture.",
      sections: [section],
      distribution: {
        publicLink: `/${args.tenantSlug}/founder-intake`,
        reminderCadence: "Weekly",
        submissionDeadline: null,
        autoCreateProfile: true,
        notifyOperators: true,
        cadence: "weekly",
        triggerType: null,
        readinessThreshold: null,
        goalEventType: null,
      },
      integration: {
        airtable: null,
      },
      ui: {
        eyebrow: "Questionnaire",
        cardDescription: null,
        featured: false,
        cardScheduleLabel: "Draft",
        cardStatLabel: null,
        cardResponseRateLabel: null,
        highlightedResponseCount: null,
        builderVisibleSectionIds: [],
        builderVisibleQuestionCount: null,
        pipeline: null,
        latestActivity: null,
      },
      metadata: {
        estimatedMinutes: 5,
      },
      createdBy: null,
      updatedBy: null,
      createdAt: null,
      updatedAt: null,
    },
    questionCount: countQuestions([section]),
    responseSummary: {
      responded: 0,
      total: 0,
      pending: 0,
      inReview: 0,
      responseRate: null,
    },
    responseRows: [],
  });
}

export function cloneTemplate(template: AcceleratorQuestionnaireWorkspaceTemplate) {
  return {
    ...template,
    template: {
      ...template.template,
      sections: template.template.sections.map((section) => ({
        ...section,
        blocks: section.blocks.map((block) => cloneAcceleratorQuestionnaireBlock(block)),
      })),
      distribution: { ...template.template.distribution },
      integration: {
        airtable: template.template.integration.airtable
          ? {
              ...template.template.integration.airtable,
              fieldMappings: [...template.template.integration.airtable.fieldMappings],
              unmappedFields: [...template.template.integration.airtable.unmappedFields],
              recentSyncs: [...template.template.integration.airtable.recentSyncs],
            }
          : null,
      },
      ui: {
        ...template.template.ui,
        builderVisibleSectionIds: [...template.template.ui.builderVisibleSectionIds],
        pipeline: template.template.ui.pipeline ? { ...template.template.ui.pipeline } : null,
        latestActivity: template.template.ui.latestActivity ? { ...template.template.ui.latestActivity } : null,
      },
      metadata: { ...template.template.metadata },
    },
    responseRows: [...template.responseRows],
  } satisfies AcceleratorQuestionnaireWorkspaceTemplate;
}
