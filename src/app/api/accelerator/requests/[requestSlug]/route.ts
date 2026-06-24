import { NextRequest, NextResponse } from "next/server";
import {
  requireAcceleratorWriteRequestRole,
  requireAcceleratorWriteSlugRequestRole,
} from "@/lib/accelerator/access";
import { normalizeAcceleratorRequestConfig } from "@/lib/accelerator/request-config";
import { syncAcceleratorRequestCampaignTemplate } from "@/lib/accelerator/requests";
import {
  loadAcceleratorQuestionnaireTemplateBySlug,
  upsertAcceleratorQuestionnaireTemplate,
  type AcceleratorQuestionnaireSection,
  type AcceleratorQuestionnaireTemplateKind,
  type AcceleratorQuestionnaireTemplateStatus,
} from "@/lib/accelerator/questionnaire-templates";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type Params = {
  params: Promise<{ requestSlug: string }>;
};

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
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
  if (tenantSlug) {
    return requireAcceleratorWriteSlugRequestRole(request, tenantSlug);
  }

  return requireAcceleratorWriteRequestRole(request);
}

function buildTemplateKind(requestType: "one_time" | "recurring"): AcceleratorQuestionnaireTemplateKind {
  return requestType === "recurring" ? "recurring_check_in" : "triggered_survey";
}

export async function GET(request: NextRequest, { params }: Params) {
  const auth = await authorizeRequest(request, request.nextUrl.searchParams.get("tenantSlug"));
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const { requestSlug } = await params;
  const template = await loadAcceleratorQuestionnaireTemplateBySlug({
    db,
    tenantId: auth.context.tenant.id,
    questionnaireSlug: requestSlug,
  });
  if (!template) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  return NextResponse.json({ request: { slug: requestSlug, template } });
}

export async function PUT(request: NextRequest, { params }: Params) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const auth = await authorizeRequest(request, readString(body.tenantSlug));
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const { requestSlug } = await params;
  const currentTemplate = await loadAcceleratorQuestionnaireTemplateBySlug({
    db,
    tenantId: auth.context.tenant.id,
    questionnaireSlug: requestSlug,
  });
  if (!currentTemplate) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  const requestConfig = normalizeAcceleratorRequestConfig({
    distribution: {
      requestType: body.requestType ?? currentTemplate.distribution.requestType,
      launchMode: body.launchMode ?? currentTemplate.distribution.launchMode,
      targetMode: body.audience ?? currentTemplate.distribution.targetMode,
      targetPortalIds: body.targetPortalIds ?? currentTemplate.distribution.targetPortalIds,
      schedule: body.schedule ?? currentTemplate.distribution.schedule,
      reminders: body.reminders ?? currentTemplate.distribution.reminders,
      automationFlags: body.automationFlags ?? currentTemplate.distribution.automationFlags,
    },
    defaultRequestType: currentTemplate.distribution.requestType ?? (currentTemplate.kind === "recurring_check_in" ? "recurring" : "one_time"),
  });

  if (!requestConfig) {
    return NextResponse.json({ error: "requestType is required" }, { status: 400 });
  }

  try {
    const template = await upsertAcceleratorQuestionnaireTemplate({
      db,
      tenantId: auth.context.tenant.id,
      actorUserId: auth.context.user.id,
      questionnaireSlug: requestSlug,
      kind: buildTemplateKind(requestConfig.requestType),
      deliveryMode: "portal_request",
      status: readStatus(body.status) ?? currentTemplate.status,
      title: readString(body.title) ?? currentTemplate.title,
      description: readString(body.description) ?? currentTemplate.description,
      sections: (Array.isArray(body.sections) ? body.sections : currentTemplate.sections) as AcceleratorQuestionnaireSection[],
      distribution: {
        ...currentTemplate.distribution,
        cadence: requestConfig.requestType === "recurring" && requestConfig.schedule.cadence !== "one_time"
          ? requestConfig.schedule.cadence
          : "manual",
        requestType: requestConfig.requestType,
        launchMode: requestConfig.launchMode,
        targetMode: requestConfig.targetMode,
        targetPortalIds: [...requestConfig.targetPortalIds],
        schedule: requestConfig.schedule,
        reminders: requestConfig.reminders,
        automationFlags: requestConfig.automationFlags,
      },
      integration: currentTemplate.integration,
      ui: asRecord(body.ui),
      metadata: {
        ...currentTemplate.metadata,
        source: "request_builder",
      },
    });

    await syncAcceleratorRequestCampaignTemplate({
      db,
      tenantId: auth.context.tenant.id,
      actorUserId: auth.context.user.id,
      template,
    });

    return NextResponse.json({ request: { slug: requestSlug, template } });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update request." },
      { status: 400 },
    );
  }
}
