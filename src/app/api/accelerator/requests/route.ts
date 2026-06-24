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
} from "@/lib/accelerator/questionnaire-templates";
import { getDemoAdminClient } from "@/lib/supabase/admin";

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

async function authorizeRequest(request: NextRequest, tenantSlug?: string | null) {
  if (tenantSlug) {
    return requireAcceleratorWriteSlugRequestRole(request, tenantSlug);
  }

  return requireAcceleratorWriteRequestRole(request);
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

async function resolveUniqueQuestionnaireSlug(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  tenantId: string;
  title: string;
}) {
  const base = slugify(args.title) || `request-${crypto.randomUUID().slice(0, 8)}`;
  let candidate = base;
  let suffix = 2;
  while (await loadAcceleratorQuestionnaireTemplateBySlug({
    db: args.db,
    tenantId: args.tenantId,
    questionnaireSlug: candidate,
  })) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

function buildTemplateKind(requestType: "one_time" | "recurring"): AcceleratorQuestionnaireTemplateKind {
  return requestType === "recurring" ? "recurring_check_in" : "triggered_survey";
}

export async function POST(request: NextRequest) {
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

  const title = readString(body.title);
  if (!title) {
    return NextResponse.json({ error: "title is required" }, { status: 400 });
  }
  if (!Array.isArray(body.sections)) {
    return NextResponse.json({ error: "sections must be an array" }, { status: 400 });
  }

  const requestConfig = normalizeAcceleratorRequestConfig({
    distribution: {
      requestType: body.requestType,
      launchMode: body.launchMode,
      targetMode: body.audience,
      targetPortalIds: body.targetPortalIds,
      schedule: body.schedule,
      reminders: body.reminders,
      automationFlags: body.automationFlags,
    },
    defaultRequestType: body.requestType === "one_time" ? "one_time" : "recurring",
  });

  if (!requestConfig) {
    return NextResponse.json({ error: "requestType is required" }, { status: 400 });
  }

  const questionnaireSlug = await resolveUniqueQuestionnaireSlug({
    db,
    tenantId: auth.context.tenant.id,
    title,
  });

  try {
    const template = await upsertAcceleratorQuestionnaireTemplate({
      db,
      tenantId: auth.context.tenant.id,
      actorUserId: auth.context.user.id,
      questionnaireSlug,
      kind: buildTemplateKind(requestConfig.requestType),
      deliveryMode: "portal_request",
      status: "draft",
      title,
      description: readString(body.description) ?? "",
      sections: body.sections as AcceleratorQuestionnaireSection[],
      distribution: {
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
      integration: {
        airtable: null,
      },
      ui: asRecord(body.ui),
      metadata: {
        source: "request_builder",
      },
    });

    await syncAcceleratorRequestCampaignTemplate({
      db,
      tenantId: auth.context.tenant.id,
      actorUserId: auth.context.user.id,
      template,
    });

    return NextResponse.json({
      request: {
        slug: template.questionnaireSlug,
        template,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create request." },
      { status: 400 },
    );
  }
}
