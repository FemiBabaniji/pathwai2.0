import { NextRequest, NextResponse } from "next/server";
import {
  requireAcceleratorQuestionnaireRequestRole,
  requireAcceleratorWriteSlugRequestRole,
} from "@/lib/accelerator/access";
import { buildQuestionnaireAutomationCampaignCopy, buildFounderQuestionnaireDefinitionFromTemplate, buildQuestionnaireCampaignTemplateKey, buildDefaultAcceleratorQuestionnaireTemplates, loadAcceleratorQuestionnaireTemplateBySlug, mergeAcceleratorQuestionnaireTemplatesWithDefaults, loadAcceleratorQuestionnaireTemplates, readAcceleratorQuestionnaireAutomationPreset, upsertAcceleratorQuestionnaireTemplate, type AcceleratorQuestionnaireAutomationPreset, type AcceleratorQuestionnaireAirtableConfig, type AcceleratorQuestionnaireDeliveryMode, type AcceleratorQuestionnaireDistributionConfig, type AcceleratorQuestionnaireSection, type AcceleratorQuestionnaireTemplateKind, type AcceleratorQuestionnaireTemplateStatus, type AcceleratorQuestionnaireUiConfig } from "@/lib/accelerator/questionnaire-templates";
import { deleteFounderNotificationCampaignTemplate, upsertFounderNotificationCampaignTemplate } from "@/lib/accelerator/notifications/founder-campaign-templates";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type Params = { params: Promise<{ questionnaireSlug: string }> };

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readKind(value: unknown): AcceleratorQuestionnaireTemplateKind | null {
  switch (value) {
    case "public_intake":
    case "recurring_check_in":
    case "triggered_survey":
    case "goal_completion":
      return value;
    default:
      return null;
  }
}

function readDeliveryMode(value: unknown): AcceleratorQuestionnaireDeliveryMode | null {
  switch (value) {
    case "public_link":
    case "portal_request":
      return value;
    default:
      return null;
  }
}

function readStatus(value: unknown): AcceleratorQuestionnaireTemplateStatus | null {
  switch (value) {
    case "draft":
    case "live":
    case "archived":
      return value;
    default:
      return null;
  }
}

async function authorizeRequest(request: NextRequest, tenantSlug?: string | null) {
  const normalizedTenantSlug = readString(tenantSlug);
  if (normalizedTenantSlug) {
    return requireAcceleratorWriteSlugRequestRole(request, normalizedTenantSlug);
  }

  return requireAcceleratorQuestionnaireRequestRole(request);
}

async function loadMergedTemplate(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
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

function buildQuestionnaireAutomationAudience(preset: AcceleratorQuestionnaireAutomationPreset) {
  return preset === "readiness_threshold" || preset === "goal_completion"
    ? "segment"
    : "all_founders";
}

async function syncQuestionnaireCampaignTemplate(args: {
  actorUserId: string;
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  template: Awaited<ReturnType<typeof upsertAcceleratorQuestionnaireTemplate>>;
  tenantId: string;
}) {
  const automationPreset = readAcceleratorQuestionnaireAutomationPreset(args.template.distribution);
  const templateKey = buildQuestionnaireCampaignTemplateKey(args.template.questionnaireSlug);
  const questionnaire = buildFounderQuestionnaireDefinitionFromTemplate(args.template);
  const eligible = args.template.deliveryMode === "portal_request"
    && args.template.status !== "archived"
    && Boolean(automationPreset)
    && Boolean(questionnaire);

  if (!eligible || !automationPreset || !questionnaire) {
    await deleteFounderNotificationCampaignTemplate({
      db: args.db,
      tenantId: args.tenantId,
      templateKey,
    });
    return;
  }

  const copy = buildQuestionnaireAutomationCampaignCopy({
    automationPreset,
    title: args.template.title,
    description: args.template.description,
  });

  await upsertFounderNotificationCampaignTemplate({
    db: args.db,
    tenantId: args.tenantId,
    actorUserId: args.actorUserId,
    templateKey,
    purpose: "update_request",
    audience: buildQuestionnaireAutomationAudience(automationPreset),
    status: args.template.status === "live" ? "active" : "inactive",
    title: args.template.title,
    description: args.template.description,
    deliveryChannel: "portal",
    targetPortalIds: [],
    subject: copy.subject,
    body: copy.body,
    questionnaire,
    metadata: {
      questionnaireTemplateId: args.template.id,
      questionnaireTemplateSlug: args.template.questionnaireSlug,
      questionnaireTemplateTitle: args.template.title,
      automationPreset,
      source: "questionnaire_automation",
    },
  });
}

export async function GET(request: NextRequest, { params }: Params) {
  const auth = await authorizeRequest(request, request.nextUrl.searchParams.get("tenantSlug"));
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const { questionnaireSlug } = await params;
  const template = await loadMergedTemplate({
    db,
    tenantId: auth.context.tenant.id,
    tenantSlug: auth.context.tenant.slug,
    questionnaireSlug,
  });

  if (!template) {
    return NextResponse.json({ error: "Questionnaire not found." }, { status: 404 });
  }

  return NextResponse.json({ template });
}

export async function PUT(request: NextRequest, { params }: Params) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const auth = await authorizeRequest(request, readString(body.tenantSlug) ?? request.nextUrl.searchParams.get("tenantSlug"));
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const { questionnaireSlug } = await params;
  const currentTemplate = await loadMergedTemplate({
    db,
    tenantId: auth.context.tenant.id,
    tenantSlug: auth.context.tenant.slug,
    questionnaireSlug,
  });

  if (!Array.isArray(body.sections)) {
    return NextResponse.json({ error: "sections must be an array" }, { status: 400 });
  }

  const kind = readKind(body.kind) ?? currentTemplate?.kind ?? "recurring_check_in";
  const deliveryMode = readDeliveryMode(body.deliveryMode) ?? currentTemplate?.deliveryMode ?? "portal_request";
  const status = readStatus(body.status) ?? currentTemplate?.status ?? "draft";
  const title = readString(body.title) ?? currentTemplate?.title ?? "";
  const description = readString(body.description) ?? currentTemplate?.description ?? "";
  const integrationRecord = asRecord(body.integration);
  const airtableRecord = asRecord(integrationRecord.airtable);

  if (title.trim().length === 0) {
    return NextResponse.json({ error: "title is required" }, { status: 400 });
  }

  if (kind === "public_intake" && deliveryMode !== "public_link") {
    return NextResponse.json({ error: "Public intake questionnaires must use public_link delivery." }, { status: 400 });
  }

  if (kind !== "public_intake" && deliveryMode === "public_link") {
    return NextResponse.json({ error: "Only public intake questionnaires can use public_link delivery." }, { status: 400 });
  }

  try {
    const template = await upsertAcceleratorQuestionnaireTemplate({
      db,
      tenantId: auth.context.tenant.id,
      actorUserId: auth.context.user.id,
      questionnaireSlug,
      kind,
      deliveryMode,
      status,
      title,
      description,
      sections: body.sections as AcceleratorQuestionnaireSection[],
      distribution: asRecord(body.distribution) as Partial<AcceleratorQuestionnaireDistributionConfig>,
      integration: {
        airtable: Object.keys(airtableRecord).length > 0
          ? airtableRecord as AcceleratorQuestionnaireAirtableConfig
          : null,
      },
      ui: asRecord(body.ui) as Partial<AcceleratorQuestionnaireUiConfig>,
      metadata: asRecord(body.metadata),
    });

    await syncQuestionnaireCampaignTemplate({
      actorUserId: auth.context.user.id,
      db,
      template,
      tenantId: auth.context.tenant.id,
    });

    return NextResponse.json({ template });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to save questionnaire template." }, { status: 400 });
  }
}
