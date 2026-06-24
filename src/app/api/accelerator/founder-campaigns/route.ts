import { NextRequest, NextResponse } from "next/server";
import {
  requireAcceleratorCampaignRequestRole,
  requireAcceleratorCampaignSlugRequestRole,
} from "@/lib/accelerator/access";
import { loadPersistedStaleProfileSignals } from "@/lib/accelerator/background-jobs/stale-profile-signals";
import { requestAnalyticsHealthRefresh } from "@/lib/accelerator/background-jobs/request-analytics-health-refresh";
import { loadPersistedTenantCapabilityProjection } from "@/lib/accelerator/background-jobs/tenant-capability-projections";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import { supportsFounderCampaignDiscordDelivery } from "@/lib/accelerator/discord-agent/campaigns";
import { queueFounderNotificationCampaignDeliveries } from "@/lib/accelerator/notifications/founder-campaign-deliveries";
import {
  queueFounderNotificationCampaignDiscordDeliveries,
  resolveFounderNotificationCampaignDiscordTargets,
} from "@/lib/accelerator/notifications/founder-campaign-discord-deliveries";
import { persistFounderNotificationCampaignRecord } from "@/lib/accelerator/notifications/founder-campaign-records";
import {
  loadFounderNotificationCampaignTemplates,
  upsertFounderNotificationCampaignTemplate,
} from "@/lib/accelerator/notifications/founder-campaign-templates";
import { normalizeFounderQuestionnaireDefinition } from "@/lib/accelerator/questionnaires";
import {
  buildFounderNotificationCampaign,
  isFounderNotificationPurposeAllowedByAdminSettings,
  isFounderNotificationPurposeEnabled,
  recordFounderNotificationCampaign,
  resolveFounderNotificationCampaignTargets,
  type FounderNotificationCampaignAudience,
  type FounderNotificationCampaignChannel,
  type FounderNotificationCampaignPurpose,
} from "@/lib/accelerator/notifications/founder-campaigns";
import {
  resolveAcceleratorNotificationPresetFromConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import {
  assertFounderCampaignActionAllowed,
  buildFounderCampaignTrustPolicyAuditContext,
} from "@/lib/accelerator/trust-policy";
import { buildTenantControllerRecommendations } from "@/lib/accelerator/tenant-controller/build-controller-recommendations";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import { getDemoAdminClient } from "@/lib/supabase/admin";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readPurpose(value: unknown): FounderNotificationCampaignPurpose | null {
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

function readAction(value: unknown) {
  switch (value) {
    case "create":
    case "schedule":
    case "send":
      return value;
    default:
      return null;
  }
}

function readDeliveryChannel(value: unknown): FounderNotificationCampaignChannel {
  if (value === "discord") return "discord";
  if (value === "portal") return "portal";
  return "email";
}

function readTemplateKey(value: unknown) {
  return readString(value);
}

function readAutomationPreset(value: unknown) {
  switch (value) {
    case "weekly":
    case "quarterly":
    case "readiness_threshold":
    case "goal_completion":
      return value;
    default:
      return null;
  }
}

function isQuestionnaireAutomationTemplateKey(value: string | null) {
  return Boolean(value?.startsWith("questionnaire:"));
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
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

export async function POST(request: NextRequest) {
  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  const auth = tenantSlug
    ? await requireAcceleratorCampaignSlugRequestRole(request, tenantSlug)
    : await requireAcceleratorCampaignRequestRole(request);
  if (!auth.success) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const action = readAction(body.action);
  const purpose = readPurpose(body.purpose);
  const audience = readAudience(body.audience);
  const deliveryChannel = readDeliveryChannel(body.deliveryChannel);
  const requestedTemplateKey = readTemplateKey(body.templateKey);
  const templateEnabled = body.templateEnabled === false ? false : true;
  if (!action || !purpose || !audience) {
    return NextResponse.json({ error: "action, purpose, and audience are required" }, { status: 400 });
  }

  try {
    assertFounderCampaignActionAllowed({
      tenantRole: auth.context.tenantRole,
      action,
      purpose,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "This founder campaign action is not allowed" },
      { status: 403 },
    );
  }

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const index = await loadTenantPortfolioIndex({
    db,
    tenantId: auth.context.tenant.id,
  });

  if (!index) {
    return NextResponse.json({ error: "Failed to load tenant founder index" }, { status: 500 });
  }

  const productConfig = await loadAcceleratorTenantProductConfig({
    db,
    tenantId: auth.context.tenant.id,
  });
  const currentTemplates = await loadFounderNotificationCampaignTemplates({
    db,
    tenantId: auth.context.tenant.id,
  });
  const adminSettings = await loadAcceleratorAdminSettingsForTenant({
    db,
    tenantId: auth.context.tenant.id,
    tenantName: index.tenant.name,
  });
  const notificationPreset = productConfig
    ? resolveAcceleratorNotificationPresetFromConfig(productConfig)
    : null;
  if (!isFounderNotificationPurposeAllowedByAdminSettings({
    purpose,
    settings: adminSettings,
  })) {
    return NextResponse.json(
      { error: "Founder reminder campaigns are disabled in accelerator settings" },
      { status: 403 },
    );
  }
  if (!isFounderNotificationPurposeEnabled({
    purpose,
    notificationPreset,
  })) {
    return NextResponse.json(
      { error: "This founder campaign purpose is not enabled for the tenant product preset" },
      { status: 403 },
    );
  }
  const templateKey = requestedTemplateKey ?? purpose;
  const currentTemplate = currentTemplates.find((template) => (
    template.templateKey === templateKey
    || (
      templateKey === purpose
      && template.purpose === purpose
      && template.templateKey === template.purpose
    )
  )) ?? null;
  const questionnaire = normalizeFounderQuestionnaireDefinition(body.questionnaire)
    ?? currentTemplate?.questionnaire
    ?? null;
  if (body.questionnaire != null && !questionnaire) {
    return NextResponse.json({ error: "questionnaire is invalid" }, { status: 400 });
  }

  if (questionnaire && purpose !== "update_request") {
    return NextResponse.json(
      { error: "Questionnaires are only supported for update_request campaigns." },
      { status: 400 },
    );
  }

  const questionnaireTemplateId = readString(body.questionnaireTemplateId)
    ?? readString(currentTemplate?.metadata.questionnaireTemplateId);
  const questionnaireTemplateSlug = readString(body.questionnaireTemplateSlug)
    ?? readString(currentTemplate?.metadata.questionnaireTemplateSlug);
  const questionnaireTemplateTitle = readString(body.questionnaireTemplateTitle)
    ?? readString(currentTemplate?.metadata.questionnaireTemplateTitle);
  const automationPreset = readAutomationPreset(body.automationPreset)
    ?? readAutomationPreset(currentTemplate?.metadata.automationPreset);
  const requestedTemplateSource = readString(body.templateSource);
  const templateSource = requestedTemplateSource
    ?? readString(currentTemplate?.metadata.source);
  const questionnaireLinkedTemplate = templateSource === "questionnaire_automation"
    || isQuestionnaireAutomationTemplateKey(templateKey)
    || Boolean(questionnaireTemplateSlug);
  const canControlTemplateActivation = auth.context.tenantRole === "owner"
    || auth.context.tenantRole === "admin";
  const resolvedTemplateEnabled = canControlTemplateActivation
    ? templateEnabled
    : currentTemplate
      ? currentTemplate.status !== "inactive"
      : false;

  const capabilityProjection = await loadPersistedTenantCapabilityProjection({
    db,
    tenantId: auth.context.tenant.id,
  });
  const recommendations = capabilityProjection?.recommendations ?? buildTenantControllerRecommendations({
    index,
    settings: adminSettings,
  });
  const staleSignals = await loadPersistedStaleProfileSignals({
    db,
    tenantId: auth.context.tenant.id,
  });
  const targets = resolveFounderNotificationCampaignTargets({
    index,
    audience,
    purpose,
    targetPortalIds: readStringArray(body.targetPortalIds),
    recommendations,
    staleSignals,
    settings: adminSettings,
  });

  if (targets.length === 0) {
    return NextResponse.json({ error: "No founder campaign targets were resolved" }, { status: 400 });
  }

  if (deliveryChannel === "portal") {
    if (purpose !== "update_request" || !questionnaire || !questionnaireLinkedTemplate) {
      return NextResponse.json(
        { error: "Portal delivery is only supported for questionnaire-backed update request campaigns." },
        { status: 400 },
      );
    }
  }

  if (questionnaireLinkedTemplate && (purpose !== "update_request" || !questionnaire)) {
    return NextResponse.json(
      { error: "Questionnaire-linked automation cards require a questionnaire-backed update request." },
      { status: 400 },
    );
  }

  if (questionnaireLinkedTemplate && deliveryChannel !== "portal" && deliveryChannel !== "email") {
    return NextResponse.json(
      { error: "Questionnaire-linked automation cards must use portal or email delivery." },
      { status: 400 },
    );
  }

  if (deliveryChannel === "discord" && !supportsFounderCampaignDiscordDelivery(purpose)) {
    return NextResponse.json(
      { error: "Discord delivery is only supported for update-driven founder campaigns." },
      { status: 400 },
    );
  }

  const discordTargets = deliveryChannel === "discord"
    ? await resolveFounderNotificationCampaignDiscordTargets({
        db,
        campaign: buildFounderNotificationCampaign({
          tenantId: auth.context.tenant.id,
          audience,
          purpose,
          deliveryChannel,
          targetPortalIds: targets.map((target) => target.portalId),
          subject: readString(body.subject),
          body: readString(body.body),
          questionnaire,
          notificationPreset,
        }),
        targets,
      })
    : null;

  const resolvedTargets = deliveryChannel === "discord"
    ? discordTargets ?? []
    : targets;

  if (deliveryChannel === "email" && action !== "create" && !targets.some((target) => Boolean(readString(target.founderEmail)))) {
    return NextResponse.json(
      { error: "No founder campaign recipients had a deliverable email address" },
      { status: 400 },
    );
  }

  if (deliveryChannel === "discord" && !resolvedTargets.some((target) => target.discordDeliverable === true)) {
    return NextResponse.json(
      { error: "No founder campaign recipients had a valid Discord delivery path" },
      { status: 400 },
    );
  }
  if ((action === "schedule" || action === "send") && !resolvedTemplateEnabled) {
    return NextResponse.json(
      { error: "Set the campaign template to active before scheduling or sending it." },
      { status: 400 },
    );
  }

  const now = new Date().toISOString();
  const campaign = buildFounderNotificationCampaign({
    tenantId: auth.context.tenant.id,
    audience,
    purpose,
    deliveryChannel,
    status: action === "create" ? "draft" : action === "schedule" ? "scheduled" : "sent",
    targetPortalIds: targets.map((target) => target.portalId),
    subject: readString(body.subject),
    body: readString(body.body),
    questionnaire,
    scheduledAt: action === "schedule" ? readString(body.scheduledAt) ?? now : null,
    sentAt: action === "send" ? now : null,
    notificationPreset,
  });
  const templateTitle = readString(body.templateTitle)
    ?? (
      questionnaireLinkedTemplate
        ? questionnaireTemplateTitle
        : null
    )
    ?? currentTemplate?.title
    ?? buildDefaultTemplateTitle(purpose);
  const templateDescription = readString(body.templateDescription)
    ?? currentTemplate?.description
    ?? buildDefaultTemplateDescription(purpose);
  const template = await upsertFounderNotificationCampaignTemplate({
    db,
    tenantId: auth.context.tenant.id,
    actorUserId: auth.context.user.id,
    templateKey,
    purpose,
    audience,
    status: resolvedTemplateEnabled ? "active" : "inactive",
    title: templateTitle,
    description: templateDescription,
    deliveryChannel,
    targetPortalIds: audience === "specific_portals" ? targets.map((target) => target.portalId) : [],
    subject: campaign.subject,
    body: campaign.body,
    questionnaire,
    metadata: {
      ...(currentTemplate?.metadata ?? {}),
      updatedFromAction: action,
      questionnaireTemplateId,
      questionnaireTemplateSlug,
      questionnaireTemplateTitle,
      automationPreset,
      source: questionnaireLinkedTemplate
        ? (templateSource ?? "questionnaire_automation")
        : readString(currentTemplate?.metadata.source),
    },
  });
  const trustPolicy = buildFounderCampaignTrustPolicyAuditContext({
    campaign,
    action,
    tenantRole: auth.context.tenantRole,
  });

  const dispatchResult = await recordFounderNotificationCampaign({
    db,
    campaign,
    targets: resolvedTargets,
    actorId: auth.context.user.id,
    actorType: "user",
    policyContext: trustPolicy,
  });

  const deliverySummary = action === "create"
    ? {
        deliveryCount: 0,
        queuedDeliveries: 0,
        skippedDeliveries: 0,
        jobId: null,
        scheduledFor: null,
        deliveryIds: [],
      }
    : deliveryChannel === "discord"
      ? await queueFounderNotificationCampaignDiscordDeliveries({
          db,
          campaign,
          targets: discordTargets ?? [],
          tenantName: readString(auth.context.tenant.name) ?? index.tenant.name,
          tenantSlug: readString(auth.context.tenant.slug) ?? index.tenant.slug,
          tenantHostname: readString(auth.context.tenant.hostname) ?? index.tenant.hostname,
          actorUserId: auth.context.user.id,
          currentHost: request.headers.get("host"),
          policyContext: trustPolicy,
        })
      : await queueFounderNotificationCampaignDeliveries({
          db,
          campaign,
          targets,
          tenantName: readString(auth.context.tenant.name) ?? index.tenant.name,
          tenantSlug: readString(auth.context.tenant.slug) ?? index.tenant.slug,
          tenantHostname: readString(auth.context.tenant.hostname) ?? index.tenant.hostname,
          actorUserId: auth.context.user.id,
          currentHost: request.headers.get("host"),
          notificationPreset,
        });

  await persistFounderNotificationCampaignRecord({
    db,
    campaign: dispatchResult.campaign,
    targets: resolvedTargets,
    actorUserId: auth.context.user.id,
    deliverySummary,
    metadata: {
      action,
      templateId: template.id,
      templateKey: template.templateKey,
      tenantName: readString(auth.context.tenant.name) ?? index.tenant.name,
      trustPolicy,
      deliveryChannel,
      questionnaireTemplateId,
      questionnaireTemplateSlug,
      source: templateSource ?? (questionnaireLinkedTemplate ? "questionnaire_automation" : null),
    },
  });
  await requestAnalyticsHealthRefresh({
    db,
    tenantId: auth.context.tenant.id,
    reason: `founder_campaign_${action}`,
    triggerEventType: dispatchResult.eventTypes[dispatchResult.eventTypes.length - 1] ?? "founder_notification_campaign_created",
    idempotencyKey: `accelerator.analytics-health.refresh:${auth.context.tenant.id}:campaign:${campaign.id}:${action}`,
  });

  return NextResponse.json({
    campaign: dispatchResult.campaign,
    template,
    targets: resolvedTargets,
    eventTypes: dispatchResult.eventTypes,
    deliverySummary,
    recipientStates: questionnaire
      ? resolvedTargets.map((target) => ({
          portalId: target.portalId,
          founderName: target.founderName ?? null,
          founderEmail: target.founderEmail ?? null,
          startupName: target.startupName,
          status: "requested" as const,
          submissionChannel: null,
          submittedAt: null,
        }))
      : [],
  });
}
