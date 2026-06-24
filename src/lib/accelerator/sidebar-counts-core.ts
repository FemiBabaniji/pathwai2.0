import {
  buildDefaultAcceleratorQuestionnaireTemplates,
  type AcceleratorQuestionnaireDeliveryMode,
  type AcceleratorQuestionnaireTemplateKind,
} from "@/lib/accelerator/questionnaire-templates";

export type AcceleratorSidebarCountMetric =
  | "ask"
  | "campaigns"
  | "directory"
  | "gated"
  | "questionnaires"
  | "requests";

export type AcceleratorSidebarQuestionnaireTemplateInput = {
  deliveryMode: AcceleratorQuestionnaireDeliveryMode;
  kind: AcceleratorQuestionnaireTemplateKind;
  questionnaireSlug: string;
};

export type AcceleratorSidebarCountInputs = {
  askCount: number;
  directoryCount: number;
  gatedCount: number;
  questionnaireAutomationCampaignCount: number;
  questionnaireTemplates: readonly AcceleratorSidebarQuestionnaireTemplateInput[];
};

export type TenantIndexProjectionCountRow = {
  record_count?: number | null;
};

export const SIDEBAR_COUNTS_TTL_MS = 15 * 1000;
export const SIDEBAR_COUNTS_REVALIDATE_SECONDS = 30;
export const SIDEBAR_COUNTS_RPC = "accelerator_sidebar_count_inputs";

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function isAcceleratorQuestionnaireTemplateKind(
  value: unknown,
): value is AcceleratorQuestionnaireTemplateKind {
  return (
    value === "public_intake"
    || value === "recurring_check_in"
    || value === "triggered_survey"
    || value === "goal_completion"
  );
}

function isAcceleratorQuestionnaireDeliveryMode(
  value: unknown,
): value is AcceleratorQuestionnaireDeliveryMode {
  return value === "public_link" || value === "portal_request";
}

function normalizeSidebarQuestionnaireTemplateInput(
  value: unknown,
): AcceleratorSidebarQuestionnaireTemplateInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const questionnaireSlug = readString(record.questionnaireSlug);
  const kind = record.kind;
  const deliveryMode = record.deliveryMode;

  if (
    !questionnaireSlug
    || !isAcceleratorQuestionnaireTemplateKind(kind)
    || !isAcceleratorQuestionnaireDeliveryMode(deliveryMode)
  ) {
    return null;
  }

  return {
    deliveryMode,
    kind,
    questionnaireSlug,
  };
}

export function normalizeSidebarCountInputs(value: unknown): AcceleratorSidebarCountInputs | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const questionnaireTemplates = Array.isArray(record.questionnaireTemplates)
    ? record.questionnaireTemplates
        .map((entry) => normalizeSidebarQuestionnaireTemplateInput(entry))
        .filter((entry): entry is AcceleratorSidebarQuestionnaireTemplateInput => Boolean(entry))
    : [];

  return {
    askCount: readNumber(record.askCount) ?? 0,
    directoryCount: readNumber(record.directoryCount) ?? 0,
    gatedCount: readNumber(record.gatedCount) ?? 0,
    questionnaireAutomationCampaignCount: readNumber(record.questionnaireAutomationCampaignCount) ?? 0,
    questionnaireTemplates,
  };
}

function isSidebarRequestTemplate(template: AcceleratorSidebarQuestionnaireTemplateInput) {
  return template.deliveryMode === "portal_request" && template.kind !== "public_intake";
}

export function buildMergedQuestionnaireCounts(args: {
  persisted: readonly AcceleratorSidebarQuestionnaireTemplateInput[];
  tenantSlug: string;
}) {
  const defaults = buildDefaultAcceleratorQuestionnaireTemplates({
    tenantSlug: args.tenantSlug,
  });
  const defaultRequestStateBySlug = new Map(
    defaults.map((template) => [
      template.questionnaireSlug,
      template.deliveryMode === "portal_request" && template.kind !== "public_intake",
    ] as const),
  );
  const persistedBySlug = new Map(
    args.persisted.map((template) => [template.questionnaireSlug, template] as const),
  );

  let totalCount = defaults.length;
  let requestCount = defaults.reduce((count, template) => (
    template.deliveryMode === "portal_request" && template.kind !== "public_intake"
      ? count + 1
      : count
  ), 0);

  for (const [questionnaireSlug, template] of persistedBySlug.entries()) {
    const persistedIsRequest = isSidebarRequestTemplate(template);
    const defaultIsRequest = defaultRequestStateBySlug.get(questionnaireSlug);

    if (typeof defaultIsRequest === "boolean") {
      if (defaultIsRequest !== persistedIsRequest) {
        requestCount += persistedIsRequest ? 1 : -1;
      }
      continue;
    }

    totalCount += 1;
    if (persistedIsRequest) {
      requestCount += 1;
    }
  }

  return {
    questionnaires: totalCount,
    requests: requestCount,
  };
}
