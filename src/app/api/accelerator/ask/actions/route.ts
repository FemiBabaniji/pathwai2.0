import { NextRequest, NextResponse } from "next/server";
import {
  ACCELERATOR_WRITE_ROLES,
  requireAcceleratorRequestRole,
} from "@/lib/accelerator/access";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import { requestAnalyticsHealthRefresh } from "@/lib/accelerator/background-jobs/request-analytics-health-refresh";
import {
  ASK_DIRECT_REQUEST_TARGET_LIMIT,
  buildAskProfileRefreshQuestionnaire,
} from "@/lib/accelerator/ask/action-native";
import type { AskActionInvoke } from "@/lib/accelerator/ask/types";
import {
  loadTenantMentorRegistry,
  upsertAcceleratorMentorAssignment,
} from "@/lib/accelerator/mentors";
import { sendAcceleratorMentorAssignmentEmail } from "@/lib/accelerator/mentors/notifications";
import { queueFounderNotificationCampaignDeliveries } from "@/lib/accelerator/notifications/founder-campaign-deliveries";
import {
  buildFounderNotificationCampaign,
  isFounderNotificationPurposeAllowedByAdminSettings,
  isFounderNotificationPurposeEnabled,
  recordFounderNotificationCampaign,
  resolveFounderNotificationCampaignTargets,
} from "@/lib/accelerator/notifications/founder-campaigns";
import {
  loadFounderNotificationCampaignRecord,
  persistFounderNotificationCampaignRecord,
} from "@/lib/accelerator/notifications/founder-campaign-records";
import {
  resolveAcceleratorNotificationPresetFromConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { buildTenantPortalPath } from "@/lib/accelerator/portal-routes";
import {
  assertFounderCampaignActionAllowed,
  buildFounderCampaignTrustPolicyAuditContext,
} from "@/lib/accelerator/trust-policy";
import type {
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import { getDemoAdminClient } from "@/lib/supabase/admin";

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry)))];
}

function readCampaignPurpose(value: unknown) {
  switch (value) {
    case "portal_ready":
    case "context_refresh":
    case "update_request":
    case "stale_profile_nudge":
      return value;
    default:
      return null;
  }
}

type AcceleratorAskActionAuth = Extract<
  Awaited<ReturnType<typeof requireAcceleratorRequestRole>>,
  { success: true }
>;

function uniqueStrings(values: readonly string[]) {
  return [...new Set(values.filter((value) => value.trim().length > 0))];
}

function truncateText(value: string, maxLength: number) {
  const trimmed = value.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength - 1).trimEnd()}…`;
}

function joinLabels(values: readonly string[], fallback: string) {
  const filtered = uniqueStrings(values);
  if (filtered.length === 0) return fallback;
  if (filtered.length === 1) return filtered[0];
  if (filtered.length === 2) return `${filtered[0]} and ${filtered[1]}`;
  return `${filtered.slice(0, -1).join(", ")}, and ${filtered[filtered.length - 1]}`;
}

function readInviteName(record: TenantPortfolioIndexRecord) {
  return readString(record.founderName) ?? `${record.startupName} team`;
}

function buildIntroReason(args: {
  source: TenantPortfolioIndexRecord;
  target: TenantPortfolioIndexRecord;
  rationale?: string | null;
}) {
  if (args.rationale) {
    const normalized = args.rationale.replace(/\s+/g, " ").trim();
    return normalized.endsWith(".") ? normalized : `${normalized}.`;
  }

  const sharedThemes = uniqueStrings([
    ...args.source.supportAreas,
    ...args.target.expertiseOffered,
    ...args.target.strengths,
  ]).slice(0, 3);

  return `there looks like useful overlap around ${joinLabels(sharedThemes, "their current priorities")}.`;
}

function buildIntroDraftCopy(args: {
  source: TenantPortfolioIndexRecord;
  target: TenantPortfolioIndexRecord;
  rationale?: string | null;
  questionText?: string | null;
  tenantName: string;
}) {
  const sourceName = readInviteName(args.source);
  const targetName = readInviteName(args.target);
  const sourceHeadline = readString(args.source.headline) ?? "their current founder focus";
  const targetHeadline = readString(args.target.headline) ?? "their current founder focus";
  const sourceNeeds = joinLabels(args.source.supportAreas.slice(0, 3), "current support priorities");
  const targetStrengths = joinLabels(
    uniqueStrings([...args.target.expertiseOffered, ...args.target.strengths]).slice(0, 3),
    "relevant operator experience",
  );
  const recipientLine = uniqueStrings([
    readString(args.source.founderEmail) ?? "",
    readString(args.target.founderEmail) ?? "",
  ]);
  const questionContext = args.questionText
    ? `Source question: ${truncateText(args.questionText, 140)}`
    : null;

  return [
    `Subject: Intro: ${args.source.startupName} <> ${args.target.startupName}`,
    ...(recipientLine.length > 0 ? [`Suggested recipients: ${recipientLine.join(", ")}`] : []),
    ...(questionContext ? ["", questionContext] : []),
    "",
    `Hi ${sourceName} and ${targetName},`,
    "",
    `I wanted to connect you because ${buildIntroReason(args)}`,
    "",
    `${sourceName} is building ${args.source.startupName} with a current focus on ${sourceHeadline}. Right now the team is looking for help with ${sourceNeeds}.`,
    `${targetName} is building ${args.target.startupName} with a current focus on ${targetHeadline}. They bring useful context around ${targetStrengths}.`,
    "",
    "Thought this looked like a strong reciprocal conversation, so I’ll let you take it from here.",
    "",
    `Best,`,
    args.tenantName,
  ].join("\n");
}

function buildAskMentorAssignmentNote(questionText?: string | null) {
  if (!questionText) {
    return "Assigned from Ask AI.";
  }

  return `Assigned from Ask AI. Source question: ${truncateText(questionText, 180)}`;
}

function findFounderRecord(index: TenantPortfolioIndex, portalId: string) {
  return index.records.find((record) => record.portalId === portalId) ?? null;
}

function readInvoke(value: unknown): AskActionInvoke | null {
  const record = asRecord(value);

  if (record.kind === "send_request_loop") {
    const requestTemplate = record.requestTemplate === "request_follow_up"
      ? "request_follow_up"
      : record.requestTemplate === "profile_refresh"
        ? "profile_refresh"
        : null;
    const channel = record.channel === "portal" ? "portal" : record.channel === "email" ? "email" : null;
    const targetPortalIds = readStringArray(record.targetPortalIds);
    if (!requestTemplate || !channel || targetPortalIds.length === 0) {
      return null;
    }

    return {
      kind: "send_request_loop",
      requestTemplate,
      channel,
      targetPortalIds,
      questionText: readString(record.questionText),
      scopeLabel: readString(record.scopeLabel),
      requestPurpose: readCampaignPurpose(record.requestPurpose),
      sourceCampaignId: readString(record.sourceCampaignId),
      sourceRequestId: readString(record.sourceRequestId),
      sourceQuestionnaireId: readString(record.sourceQuestionnaireId),
      sourceRequestLabel: readString(record.sourceRequestLabel),
      sourceActionUrl: readString(record.sourceActionUrl),
    } satisfies AskActionInvoke;
  }

  if (record.kind === "assign_mentor") {
    const portalId = readString(record.portalId);
    const mentorId = readString(record.mentorId);
    if (!portalId || !mentorId) {
      return null;
    }

    return {
      kind: "assign_mentor",
      portalId,
      mentorId,
      mentorName: readString(record.mentorName),
      founderLabel: readString(record.founderLabel),
      questionText: readString(record.questionText),
    } satisfies AskActionInvoke;
  }

  if (record.kind === "draft_intro") {
    const sourcePortalId = readString(record.sourcePortalId);
    const targetPortalId = readString(record.targetPortalId);
    if (!sourcePortalId || !targetPortalId || sourcePortalId === targetPortalId) {
      return null;
    }

    return {
      kind: "draft_intro",
      sourcePortalId,
      targetPortalId,
      sourceLabel: readString(record.sourceLabel),
      targetLabel: readString(record.targetLabel),
      rationale: readString(record.rationale),
      questionText: readString(record.questionText),
    } satisfies AskActionInvoke;
  }

  return null;
}

function buildRequestCopy(invoke: Extract<AskActionInvoke, { kind: "send_request_loop" }>) {
  if (invoke.requestTemplate === "profile_refresh") {
    return {
      subject: "Please refresh your founder profile",
      body: "A short founder profile refresh request is waiting in your portal. Update your latest company context, current asks, and introduction priorities so matching and operator support stay current.",
    };
  }

  const requestLabel = invoke.sourceRequestLabel ?? "the founder request";
  return {
    subject: `Reminder: ${requestLabel}`,
    body: [
      `Quick reminder to complete ${requestLabel}.`,
      invoke.sourceActionUrl ? `You can return to the original request here: ${invoke.sourceActionUrl}` : "The original request is waiting in your portal request inbox.",
    ].join("\n\n"),
  };
}

function buildRequestLoopSuccessMessage(args: {
  channel: "email" | "portal";
  queuedCount: number;
  requestTemplate: Extract<AskActionInvoke, { kind: "send_request_loop" }>["requestTemplate"];
  skippedCount: number;
}) {
  const requestedLabel = args.queuedCount === 1 ? "founder" : "founders";
  const deliveryLabel = args.requestTemplate === "profile_refresh"
    ? args.channel === "email"
      ? "email + portal profile refresh request"
      : "in-portal profile refresh request"
    : args.channel === "email"
      ? "email + portal request follow-up"
      : "in-portal request follow-up";
  const base = `Queued ${deliveryLabel} for ${args.queuedCount} ${requestedLabel}.`;

  if (args.skippedCount > 0) {
    return `${base} ${args.skippedCount} ${args.skippedCount === 1 ? "delivery was" : "deliveries were"} skipped because the founder email is missing.`;
  }

  return base;
}

async function handleSendRequestLoop(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  request: NextRequest;
  auth: AcceleratorAskActionAuth;
  index: TenantPortfolioIndex;
  invoke: Extract<AskActionInvoke, { kind: "send_request_loop" }>;
}) {
  if (args.invoke.targetPortalIds.length > ASK_DIRECT_REQUEST_TARGET_LIMIT) {
    return NextResponse.json(
      { error: `Direct Ask actions are limited to ${ASK_DIRECT_REQUEST_TARGET_LIMIT} founders at a time. Use Campaigns for larger sends.` },
      { status: 400 },
    );
  }

  const sourceCampaign = args.invoke.requestTemplate === "request_follow_up" && args.invoke.sourceCampaignId
    ? await loadFounderNotificationCampaignRecord({
        db: args.db,
        tenantId: args.auth.context.tenant.id,
        campaignId: args.invoke.sourceCampaignId,
      }).catch(() => null)
    : null;
  const requestPurpose = args.invoke.requestPurpose ?? sourceCampaign?.purpose ?? "update_request";

  try {
    assertFounderCampaignActionAllowed({
      tenantRole: args.auth.context.tenantRole,
      action: "send",
      purpose: requestPurpose,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "This Ask action is not allowed." },
      { status: 403 },
    );
  }

  const productConfig = await loadAcceleratorTenantProductConfig({
    db: args.db,
    tenantId: args.auth.context.tenant.id,
  });
  const notificationPreset = productConfig
    ? resolveAcceleratorNotificationPresetFromConfig(productConfig)
    : null;
  const adminSettings = await loadAcceleratorAdminSettingsForTenant({
    db: args.db,
    tenantId: args.auth.context.tenant.id,
    tenantName: args.index.tenant.name,
  });

  if (!isFounderNotificationPurposeAllowedByAdminSettings({
    purpose: requestPurpose,
    settings: adminSettings,
  })) {
    return NextResponse.json(
      { error: "Founder reminder campaigns are disabled in accelerator settings." },
      { status: 403 },
    );
  }
  if (!isFounderNotificationPurposeEnabled({
    purpose: requestPurpose,
    notificationPreset,
  })) {
    return NextResponse.json(
      { error: "Founder update requests are not enabled for this tenant product preset." },
      { status: 403 },
    );
  }

  const targets = resolveFounderNotificationCampaignTargets({
    index: args.index,
    audience: "specific_portals",
    purpose: requestPurpose,
    targetPortalIds: args.invoke.targetPortalIds,
    settings: adminSettings,
  });
  if (targets.length === 0) {
    return NextResponse.json({ error: "No founder portals matched this Ask action." }, { status: 400 });
  }

  if (args.invoke.channel === "email" && !targets.some((target) => Boolean(readString(target.founderEmail)))) {
    return NextResponse.json(
      { error: "None of the selected founders have a deliverable email address." },
      { status: 400 },
    );
  }

  const now = new Date().toISOString();
  const copy = buildRequestCopy(args.invoke);
  const questionnaire = args.invoke.requestTemplate === "profile_refresh"
    ? buildAskProfileRefreshQuestionnaire()
    : sourceCampaign?.questionnaire ?? null;
  const campaign = buildFounderNotificationCampaign({
    tenantId: args.auth.context.tenant.id,
    audience: "specific_portals",
    purpose: requestPurpose,
    deliveryChannel: args.invoke.channel,
    status: "sent",
    targetPortalIds: targets.map((target) => target.portalId),
    subject: copy.subject,
    body: copy.body,
    questionnaire,
    sentAt: now,
    notificationPreset,
  });
  const trustPolicy = buildFounderCampaignTrustPolicyAuditContext({
    campaign,
    action: "send",
    tenantRole: args.auth.context.tenantRole,
  });

  const dispatchResult = await recordFounderNotificationCampaign({
    db: args.db,
    campaign,
    targets,
    actorId: args.auth.context.user.id,
    actorType: "user",
    policyContext: trustPolicy,
  });

  const deliverySummary = await queueFounderNotificationCampaignDeliveries({
    db: args.db,
    campaign,
    targets,
    tenantName: readString(args.auth.context.tenant.name) ?? args.index.tenant.name,
    tenantSlug: readString(args.auth.context.tenant.slug) ?? args.index.tenant.slug,
    tenantHostname: readString(args.auth.context.tenant.hostname) ?? args.index.tenant.hostname,
    actorUserId: args.auth.context.user.id,
    currentHost: args.request.headers.get("host"),
    notificationPreset,
  });

  await persistFounderNotificationCampaignRecord({
    db: args.db,
    campaign: dispatchResult.campaign,
    targets,
    actorUserId: args.auth.context.user.id,
    deliverySummary,
    metadata: {
      action: "send",
      deliveryChannel: args.invoke.channel,
      source: "ask_action",
      askActionKind: args.invoke.kind,
      askQuestionText: args.invoke.questionText ?? null,
      askScopeLabel: args.invoke.scopeLabel ?? null,
      requestTemplate: args.invoke.requestTemplate,
      followUpSource: args.invoke.requestTemplate === "request_follow_up"
        ? {
            campaignId: args.invoke.sourceCampaignId ?? null,
            requestId: args.invoke.sourceRequestId ?? null,
            questionnaireId: args.invoke.sourceQuestionnaireId ?? null,
            requestLabel: args.invoke.sourceRequestLabel ?? null,
            actionUrl: args.invoke.sourceActionUrl ?? null,
          }
        : null,
      trustPolicy,
    },
  });

  await requestAnalyticsHealthRefresh({
    db: args.db,
    tenantId: args.auth.context.tenant.id,
    reason: "ask_action_request_loop",
    triggerEventType: dispatchResult.eventTypes[dispatchResult.eventTypes.length - 1] ?? "founder_bulk_update_requested",
    idempotencyKey: `accelerator.analytics-health.refresh:${args.auth.context.tenant.id}:ask-action:${campaign.id}`,
  });

  return NextResponse.json({
    ok: true,
    campaignId: campaign.id,
    targetCount: targets.length,
    deliverySummary,
    message: buildRequestLoopSuccessMessage({
      channel: args.invoke.channel,
      queuedCount: targets.length - (deliverySummary.skippedDeliveries ?? 0),
      requestTemplate: args.invoke.requestTemplate,
      skippedCount: deliverySummary.skippedDeliveries ?? 0,
    }),
  });
}

async function handleAssignMentor(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  auth: AcceleratorAskActionAuth;
  index: TenantPortfolioIndex;
  invoke: Extract<AskActionInvoke, { kind: "assign_mentor" }>;
}) {
  const founder = findFounderRecord(args.index, args.invoke.portalId);
  if (!founder) {
    return NextResponse.json({ error: "The selected founder portal could not be found." }, { status: 400 });
  }

  const adminSettings = await loadAcceleratorAdminSettingsForTenant({
    db: args.db,
    tenantId: args.auth.context.tenant.id,
    tenantName: args.index.tenant.name,
  });
  const registry = await loadTenantMentorRegistry({
    db: args.db,
    tenantId: args.auth.context.tenant.id,
  });
  const mentor = registry.mentors.find((entry) => entry.id === args.invoke.mentorId) ?? null;
  if (!mentor) {
    return NextResponse.json({ error: "The selected mentor could not be found." }, { status: 400 });
  }

  const wasAlreadyAssigned = registry.assignments.some((assignment) => (
    assignment.mentorId === args.invoke.mentorId
    && assignment.portalId === args.invoke.portalId
  ));

  const assignment = await upsertAcceleratorMentorAssignment({
    db: args.db,
    tenantId: args.auth.context.tenant.id,
    mentorId: args.invoke.mentorId,
    portalId: args.invoke.portalId,
    actorUserId: args.auth.context.user.id,
    notes: buildAskMentorAssignmentNote(args.invoke.questionText),
  });

  if (adminSettings.notifications.assignmentNotifications && !wasAlreadyAssigned && mentor.email) {
    try {
      const result = await sendAcceleratorMentorAssignmentEmail({
        tenantId: args.auth.context.tenant.id,
        programName: adminSettings.programName,
        cohortLabel: adminSettings.cohortLabel,
        mentorName: mentor.name,
        mentorEmail: mentor.email,
        founderName: founder.founderName,
        startupName: founder.startupName,
      });

      if (!result.success) {
        console.error("[accelerator-ask-actions] mentor assignment notification failed:", {
          mentorId: mentor.id,
          portalId: founder.portalId,
          error: result.error,
        });
      }
    } catch (error) {
      console.error("[accelerator-ask-actions] mentor assignment notification dispatch failed:", error);
    }
  }

  await requestAnalyticsHealthRefresh({
    db: args.db,
    tenantId: args.auth.context.tenant.id,
    reason: "ask_action_assign_mentor",
    triggerEventType: "ask_action_assign_mentor",
    idempotencyKey: `accelerator.analytics-health.refresh:${args.auth.context.tenant.id}:ask-action:assign-mentor:${founder.portalId}:${mentor.id}`,
  });

  return NextResponse.json({
    ok: true,
    assignment,
    message: wasAlreadyAssigned
      ? `${mentor.name} was already assigned to ${founder.startupName}.`
      : `Assigned ${mentor.name} to ${founder.startupName}.`,
  });
}

async function handleDraftIntro(args: {
  auth: AcceleratorAskActionAuth;
  index: TenantPortfolioIndex;
  invoke: Extract<AskActionInvoke, { kind: "draft_intro" }>;
}) {
  const source = findFounderRecord(args.index, args.invoke.sourcePortalId);
  const target = findFounderRecord(args.index, args.invoke.targetPortalId);
  if (!source || !target) {
    return NextResponse.json({ error: "Both founders must be present in the current tenant snapshot." }, { status: 400 });
  }

  const copyText = buildIntroDraftCopy({
    source,
    target,
    rationale: args.invoke.rationale,
    questionText: args.invoke.questionText,
    tenantName: readString(args.auth.context.tenant.name) ?? args.index.tenant.name,
  });

  return NextResponse.json({
    ok: true,
    message: `Copied intro draft for ${source.startupName} and ${target.startupName}.`,
    copyText,
    portalLinks: [
      buildTenantPortalPath({ slug: source.portalSlug }),
      buildTenantPortalPath({ slug: target.portalSlug }),
    ],
  });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const tenantSlug = readString(body.tenantSlug);
  const invoke = readInvoke(body.invoke);
  if (!tenantSlug || !invoke) {
    return NextResponse.json({ error: "tenantSlug and a valid invoke payload are required." }, { status: 400 });
  }

  const auth = await requireAcceleratorRequestRole({
    request,
    tenantSlug,
    allowedRoles: ACCELERATOR_WRITE_ROLES,
    ...(invoke.kind === "send_request_loop" ? { bfnCapability: "canManageCampaigns" as const } : {}),
  });
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  const index = await loadTenantPortfolioIndex({
    db,
    tenantId: auth.context.tenant.id,
  });
  if (!index) {
    return NextResponse.json({ error: "Failed to load tenant founder index." }, { status: 500 });
  }

  if (invoke.kind === "send_request_loop") {
    return handleSendRequestLoop({
      db,
      request,
      auth,
      index,
      invoke,
    });
  }

  if (invoke.kind === "assign_mentor") {
    return handleAssignMentor({
      db,
      auth,
      index,
      invoke,
    });
  }

  return handleDraftIntro({
    auth,
    index,
    invoke,
  });
}
