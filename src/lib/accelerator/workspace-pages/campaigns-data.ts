import { loadAcceleratorCampaignStudioSeed } from "@/lib/accelerator/campaign-studio";
import type {
  FounderCampaignConsoleData,
  FounderCampaignConsolePreset,
} from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import {
  buildDefaultAcceleratorQuestionnaireTemplates,
  buildFounderQuestionnaireDefinitionFromTemplate,
  buildQuestionnaireAutomationCampaignCopy,
  buildQuestionnaireCampaignTemplateKey,
  loadAcceleratorQuestionnaireTemplateBySlug,
  loadAcceleratorQuestionnaireTemplates,
  mergeAcceleratorQuestionnaireTemplatesWithDefaults,
  type AcceleratorQuestionnaireAutomationPreset,
  type AcceleratorQuestionnaireTemplateRecord,
} from "@/lib/accelerator/questionnaire-templates";
import { loadAcceleratorQuestionnaireWorkspace } from "@/lib/accelerator/questionnaire-workspace";
import type {
  AcceleratorWorkspaceRouteSearchParams,
  EnabledAcceleratorWorkspaceContext,
} from "@/lib/accelerator/workspace-page";
import { readFirstStringParam } from "./search-params";

type CampaignPurpose = "portal_ready" | "stale_profile_nudge" | "context_refresh" | "update_request";

function readPurpose(value: string | string[] | undefined): CampaignPurpose | null {
  const normalized = readFirstStringParam(value);
  switch (normalized) {
    case "portal_ready":
    case "stale_profile_nudge":
    case "context_refresh":
    case "update_request":
      return normalized;
    default:
      return null;
  }
}

function readAutomationPreset(
  value: string | string[] | undefined,
): AcceleratorQuestionnaireAutomationPreset | null {
  const normalized = readFirstStringParam(value);
  switch (normalized) {
    case "weekly":
    case "quarterly":
    case "readiness_threshold":
    case "goal_completion":
      return normalized;
    default:
      return null;
  }
}

function buildQuestionnaireAutomationAudience(
  automationPreset: AcceleratorQuestionnaireAutomationPreset,
): FounderCampaignConsolePreset["audience"] {
  return automationPreset === "readiness_threshold" || automationPreset === "goal_completion"
    ? "segment"
    : "all_founders";
}

function buildInitialQuestionnaireAutomationPreset(args: {
  seed: FounderCampaignConsoleData;
  questionnaire: NonNullable<FounderCampaignConsolePreset["questionnaire"]>;
  questionnaireTemplate: AcceleratorQuestionnaireTemplateRecord;
  automationPreset: AcceleratorQuestionnaireAutomationPreset;
  templateKey: string;
}): FounderCampaignConsolePreset {
  const portalOptions = args.seed.portalOptions ?? [];
  const manualUpdatePreset = args.seed.presets.find((preset) => (
    preset.purpose === "update_request" && preset.source === "manual"
  )) ?? args.seed.presets[0] ?? null;
  const copy = buildQuestionnaireAutomationCampaignCopy({
    automationPreset: args.automationPreset,
    title: args.questionnaireTemplate.title,
    description: args.questionnaireTemplate.description,
  });

  return {
    templateId: null,
    templateKey: args.templateKey,
    purpose: "update_request",
    audience: buildQuestionnaireAutomationAudience(args.automationPreset),
    source: "questionnaire_automation",
    isActive: args.questionnaireTemplate.status === "live",
    title: args.questionnaireTemplate.title,
    description: args.questionnaireTemplate.description,
    subject: copy.subject,
    body: copy.body,
    deliveryChannel: "portal",
    questionnaire: args.questionnaire,
    questionnaireTemplateId: args.questionnaireTemplate.id,
    questionnaireTemplateSlug: args.questionnaireTemplate.questionnaireSlug,
    questionnaireTemplateTitle: args.questionnaireTemplate.title,
    automationPreset: args.automationPreset,
    targetCount: manualUpdatePreset?.targetCount ?? portalOptions.length,
    discordEligibleTargetCount: 0,
    targetPortalIds: manualUpdatePreset?.targetPortalIds ?? portalOptions.map((option) => option.portalId),
    supportedDeliveryChannels: ["portal", "email"],
    previewTargets: (manualUpdatePreset?.previewTargets ?? []).map((target) => ({
      ...target,
      discordDeliverable: false,
      discordValidationReason: null,
      discordUserId: null,
      discordChannelId: null,
      discordGuildId: null,
    })),
    recentRuns: [],
  };
}

async function loadMergedQuestionnaireTemplateBySlug(args: {
  db: EnabledAcceleratorWorkspaceContext["db"];
  tenantId: string;
  tenantSlug: string;
  questionnaireSlug: string;
}) {
  const persisted = await loadAcceleratorQuestionnaireTemplateBySlug({
    db: args.db,
    tenantId: args.tenantId,
    questionnaireSlug: args.questionnaireSlug,
  });
  if (persisted) {
    return persisted;
  }

  const defaults = buildDefaultAcceleratorQuestionnaireTemplates({
    tenantSlug: args.tenantSlug,
  });
  const persistedTemplates = await loadAcceleratorQuestionnaireTemplates({
    db: args.db,
    tenantId: args.tenantId,
  });

  return mergeAcceleratorQuestionnaireTemplatesWithDefaults({
    defaults,
    persisted: persistedTemplates,
  }).find((template) => template.questionnaireSlug === args.questionnaireSlug) ?? null;
}

export function loadAcceleratorCampaignsWorkspacePageData(args: {
  searchParams: AcceleratorWorkspaceRouteSearchParams | undefined;
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  const { searchParams, workspace } = args;
  const seedPromise = loadAcceleratorCampaignStudioSeed({
    db: workspace.db,
    tenantId: workspace.tenant.id,
    tenantName: workspace.tenant.name,
  });
  const questionnaireTemplatesPromise = loadAcceleratorQuestionnaireWorkspace({
    db: workspace.db,
    tenantId: workspace.tenant.id,
    tenantSlug: workspace.tenant.slug,
  }).then((questionnaireWorkspace) => questionnaireWorkspace.templates);
  const initialQuestionnaireSlug = readFirstStringParam(searchParams?.questionnaire);
  const initialPurpose = readPurpose(searchParams?.purpose)
    ?? (initialQuestionnaireSlug ? "update_request" : null);
  const initialAutomationPreset = readAutomationPreset(searchParams?.automation);
  const initialTargetPortalIds = (readFirstStringParam(searchParams?.portals) ?? "")
    .split(",")
    .map((portalId) => portalId.trim())
    .filter((portalId) => portalId.length > 0);
  const initialQuestionnaireTemplatePromise = initialPurpose === "update_request" && initialQuestionnaireSlug
    ? loadMergedQuestionnaireTemplateBySlug({
        db: workspace.db,
        tenantId: workspace.tenant.id,
        tenantSlug: workspace.tenant.slug,
        questionnaireSlug: initialQuestionnaireSlug,
      })
    : Promise.resolve(null);

  return {
    initialStatePromise: Promise.all([
      seedPromise,
      initialQuestionnaireTemplatePromise,
    ]).then(([seed, initialQuestionnaireTemplate]) => {
      const initialQuestionnaire = initialQuestionnaireTemplate
        ? buildFounderQuestionnaireDefinitionFromTemplate(initialQuestionnaireTemplate)
        : null;
      const initialQuestionnaireCampaignTemplateKey = initialQuestionnaireSlug
        ? buildQuestionnaireCampaignTemplateKey(initialQuestionnaireSlug)
        : null;
      const hasLinkedQuestionnairePreset = initialQuestionnaireCampaignTemplateKey
        ? seed.presets.some((preset) => preset.templateKey === initialQuestionnaireCampaignTemplateKey)
        : false;
      const syntheticQuestionnairePreset = (
        initialPurpose === "update_request"
        && initialQuestionnaireTemplate
        && initialQuestionnaire
        && initialAutomationPreset
        && initialQuestionnaireCampaignTemplateKey
        && !hasLinkedQuestionnairePreset
      )
        ? buildInitialQuestionnaireAutomationPreset({
            seed,
            questionnaire: initialQuestionnaire,
            questionnaireTemplate: initialQuestionnaireTemplate,
            automationPreset: initialAutomationPreset,
            templateKey: initialQuestionnaireCampaignTemplateKey,
          })
        : null;
      const campaignStudioSeed = syntheticQuestionnairePreset
        ? {
            ...seed,
            presets: [...seed.presets, syntheticQuestionnairePreset],
          }
        : seed;
      const initialDraft = initialPurpose
        ? {
            initialNode: initialQuestionnaireSlug ? "outcome" as const : null,
            openWorkflow: readFirstStringParam(searchParams?.open) === "1",
            purpose: initialPurpose,
            templateKey: hasLinkedQuestionnairePreset || syntheticQuestionnairePreset
              ? initialQuestionnaireCampaignTemplateKey
              : null,
            targetPortalIds: initialTargetPortalIds,
            questionnaire: initialQuestionnaire,
            questionnaireTemplateId: initialQuestionnaireTemplate?.id ?? null,
            questionnaireTemplateSlug: initialQuestionnaireTemplate?.questionnaireSlug ?? initialQuestionnaireSlug,
            questionnaireTemplateTitle: initialQuestionnaireTemplate?.title ?? initialQuestionnaire?.title ?? null,
            automationPreset: initialAutomationPreset,
          }
        : null;

      return {
        initialDraft,
        seed: campaignStudioSeed,
      };
    }),
    questionnaireTemplatesPromise,
  };
}

export type AcceleratorCampaignsWorkspacePageData = ReturnType<typeof loadAcceleratorCampaignsWorkspacePageData>;
