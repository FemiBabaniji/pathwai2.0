import { NextRequest, NextResponse } from "next/server";
import {
  requireAcceleratorCampaignRequestRole,
  requireAcceleratorCampaignSlugRequestRole,
} from "@/lib/accelerator/access";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import { buildFounderNotificationCampaign, isFounderNotificationPurposeAllowedByAdminSettings, isFounderNotificationPurposeEnabled, type FounderNotificationCampaignAudience, type FounderNotificationCampaignChannel, type FounderNotificationCampaignPurpose } from "@/lib/accelerator/notifications/founder-campaigns";
import { loadFounderNotificationCampaignTemplates, upsertFounderNotificationCampaignTemplate } from "@/lib/accelerator/notifications/founder-campaign-templates";
import { normalizeFounderQuestionnaireDefinition } from "@/lib/accelerator/questionnaires";
import { resolveAcceleratorNotificationPresetFromConfig } from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type Params = { params: Promise<{ templateKey: string }> };

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function readPurpose(value: string): FounderNotificationCampaignPurpose | null {
  switch (value) {
    case "portal_ready":
    case "update_request":
    case "context_refresh":
    case "stale_profile_nudge":
      return value;
    default:
      return null;
  }
}

function readAudience(value: unknown): FounderNotificationCampaignAudience | null {
  switch (value) {
    case "all_founders":
    case "segment":
    case "specific_portals":
      return value;
    default:
      return null;
  }
}

function readDeliveryChannel(value: unknown): FounderNotificationCampaignChannel | null {
  switch (value) {
    case "discord":
    case "email":
    case "portal":
      return value;
    default:
      return null;
  }
}

function readTemplateStatus(value: unknown) {
  switch (value) {
    case "active":
    case "inactive":
      return value;
    default:
      return null;
  }
}

function buildDefaultTemplateTitle(purpose: FounderNotificationCampaignPurpose) {
  switch (purpose) {
    case "portal_ready":
      return "Portal-ready notification";
    case "stale_profile_nudge":
      return "Sparse-profile nudge";
    case "context_refresh":
      return "Context refresh request";
    default:
      return "Bulk update request";
  }
}

function buildDefaultTemplateDescription(purpose: FounderNotificationCampaignPurpose) {
  switch (purpose) {
    case "portal_ready":
      return "Reissue the networking portal-ready message for selected founders.";
    case "stale_profile_nudge":
      return "Prompt low-signal founders to refresh the matching signals that matter most.";
    case "context_refresh":
      return "Ask founders to share traction, positioning, and current asks.";
    default:
      return "Send a broader campaign asking founders to refresh their networking profile.";
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  const auth = tenantSlug
    ? await requireAcceleratorCampaignSlugRequestRole(request, tenantSlug)
    : await requireAcceleratorCampaignRequestRole(request);
  if (!auth.success) return auth.response;

  const { templateKey } = await params;
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const productConfig = await loadAcceleratorTenantProductConfig({
    db,
    tenantId: auth.context.tenant.id,
  });
  const notificationPreset = productConfig
    ? resolveAcceleratorNotificationPresetFromConfig(productConfig)
    : null;
  const templates = await loadFounderNotificationCampaignTemplates({
    db,
    tenantId: auth.context.tenant.id,
  });
  const currentTemplate = templates.find((template) => template.templateKey === templateKey) ?? null;
  const purpose = currentTemplate?.purpose ?? readPurpose(templateKey);
  if (!purpose) {
    return NextResponse.json({ error: "Campaign template not found." }, { status: 404 });
  }
  const requestedStatus = readTemplateStatus(body.status);
  const currentStatus = currentTemplate?.status ?? "inactive";
  const canControlActivation = auth.context.tenantRole === "owner"
    || auth.context.tenantRole === "admin";

  if (
    requestedStatus
    && requestedStatus !== currentStatus
    && !canControlActivation
  ) {
    return NextResponse.json({ error: "Only owner or admin operators can activate or deactivate founder campaign templates." }, { status: 403 });
  }

  const audience = readAudience(body.audience)
    ?? currentTemplate?.audience
    ?? "all_founders";
  const questionnaireProvided = Object.prototype.hasOwnProperty.call(body, "questionnaire");
  const questionnaire = questionnaireProvided
    ? normalizeFounderQuestionnaireDefinition(body.questionnaire)
    : currentTemplate?.questionnaire ?? null;
  if (questionnaireProvided && body.questionnaire != null && !questionnaire) {
    return NextResponse.json({ error: "questionnaire is invalid" }, { status: 400 });
  }
  if (questionnaire && purpose !== "update_request") {
    return NextResponse.json({ error: "Questionnaires are only supported for update_request campaigns." }, { status: 400 });
  }

  const deliveryChannel = readDeliveryChannel(body.deliveryChannel)
    ?? currentTemplate?.deliveryChannel
    ?? (purpose === "portal_ready" ? "email" : "discord");
  const questionnaireLinkedTemplate = readString(currentTemplate?.metadata.source) === "questionnaire_automation";
  if (purpose === "portal_ready" && deliveryChannel !== "email") {
    return NextResponse.json({ error: "Portal-ready notifications are only supported over email." }, { status: 400 });
  }
  if (deliveryChannel === "portal" && (purpose !== "update_request" || !questionnaire || !questionnaireLinkedTemplate)) {
    return NextResponse.json({ error: "Portal delivery is only supported for questionnaire-backed update request campaigns." }, { status: 400 });
  }
  if (questionnaireLinkedTemplate && (purpose !== "update_request" || !questionnaire)) {
    return NextResponse.json({ error: "Questionnaire-linked automation cards require a questionnaire-backed update request." }, { status: 400 });
  }
  if (questionnaireLinkedTemplate && deliveryChannel !== "portal" && deliveryChannel !== "email") {
    return NextResponse.json({ error: "Questionnaire-linked automation cards must use portal or email delivery." }, { status: 400 });
  }

  const targetPortalIds = audience === "specific_portals"
    ? (
        readStringArray(body.targetPortalIds).length > 0
          ? readStringArray(body.targetPortalIds)
          : [...(currentTemplate?.targetPortalIds ?? [])]
      )
    : [];

  const adminSettings = requestedStatus === "active"
    ? await loadAcceleratorAdminSettingsForTenant({
        db,
        tenantId: auth.context.tenant.id,
        tenantName: auth.context.tenant.name,
      })
    : null;
  if (requestedStatus === "active" && adminSettings) {
    if (!isFounderNotificationPurposeAllowedByAdminSettings({
      purpose,
      settings: adminSettings,
    })) {
      return NextResponse.json({ error: "Founder reminder campaigns are disabled in accelerator settings" }, { status: 403 });
    }
    if (!isFounderNotificationPurposeEnabled({
      purpose,
      notificationPreset,
    })) {
      return NextResponse.json({ error: "This founder campaign purpose is not enabled for the tenant product preset" }, { status: 403 });
    }
  }

  const draftCampaign = buildFounderNotificationCampaign({
    tenantId: auth.context.tenant.id,
    audience,
    purpose,
    deliveryChannel,
    targetPortalIds,
    subject: readString(body.subject),
    body: readString(body.body),
    questionnaire,
    notificationPreset,
  });
  const template = await upsertFounderNotificationCampaignTemplate({
    db,
    tenantId: auth.context.tenant.id,
    actorUserId: auth.context.user.id,
    templateKey,
    purpose,
    audience,
    status: requestedStatus ?? currentStatus,
    title: readString(body.title) ?? currentTemplate?.title ?? buildDefaultTemplateTitle(purpose),
    description: readString(body.description) ?? currentTemplate?.description ?? buildDefaultTemplateDescription(purpose),
    deliveryChannel,
    targetPortalIds,
    subject: readString(body.subject) ?? currentTemplate?.subject ?? draftCampaign.subject,
    body: readString(body.body) ?? currentTemplate?.body ?? draftCampaign.body,
    questionnaire,
    metadata: {
      ...(currentTemplate?.metadata ?? {}),
      updatedFromRoute: "campaign_template_patch",
    },
  });

  return NextResponse.json({ template });
}
