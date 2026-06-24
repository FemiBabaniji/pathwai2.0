import { NextRequest, NextResponse } from "next/server";
import {
  requireAcceleratorWriteRequestRole,
  requireAcceleratorWriteSlugRequestRole,
} from "@/lib/accelerator/access";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import {
  resolveAcceleratorNotificationPresetFromConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import {
  publishAcceleratorRequestCampaignRun,
  readAcceleratorRequestConfigForTemplate,
  syncAcceleratorRequestCampaignTemplate,
} from "@/lib/accelerator/requests";
import {
  loadAcceleratorQuestionnaireTemplateBySlug,
  upsertAcceleratorQuestionnaireTemplate,
} from "@/lib/accelerator/questionnaire-templates";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type Params = {
  params: Promise<{ requestSlug: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

async function authorizeRequest(request: NextRequest, tenantSlug?: string | null) {
  if (tenantSlug) {
    return requireAcceleratorWriteSlugRequestRole(request, tenantSlug);
  }

  return requireAcceleratorWriteRequestRole(request);
}

export async function POST(request: NextRequest, { params }: Params) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    body = {};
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

  const activatedAt = readString(currentTemplate.metadata.requestActivatedAt) ?? new Date().toISOString();
  const needsLiveTemplateWrite = currentTemplate.status !== "live"
    || !readString(currentTemplate.metadata.requestActivatedAt);

  const liveTemplate = needsLiveTemplateWrite
    ? await upsertAcceleratorQuestionnaireTemplate({
        db,
        tenantId: auth.context.tenant.id,
        actorUserId: auth.context.user.id,
        questionnaireSlug: currentTemplate.questionnaireSlug,
        kind: currentTemplate.kind,
        deliveryMode: currentTemplate.deliveryMode,
        status: "live",
        title: currentTemplate.title,
        description: currentTemplate.description,
        sections: currentTemplate.sections,
        distribution: currentTemplate.distribution,
        integration: currentTemplate.integration,
        ui: currentTemplate.ui,
        metadata: {
          ...currentTemplate.metadata,
          requestActivatedAt: activatedAt,
        },
      })
    : currentTemplate;

  await syncAcceleratorRequestCampaignTemplate({
    db,
    tenantId: auth.context.tenant.id,
    actorUserId: auth.context.user.id,
    template: liveTemplate,
  });

  const [index, adminSettings, productConfig] = await Promise.all([
    loadTenantPortfolioIndex({
      db,
      tenantId: auth.context.tenant.id,
    }),
    loadAcceleratorAdminSettingsForTenant({
      db,
      tenantId: auth.context.tenant.id,
      tenantName: auth.context.tenant.name,
    }),
    loadAcceleratorTenantProductConfig({
      db,
      tenantId: auth.context.tenant.id,
    }),
  ]);

  if (!index) {
    return NextResponse.json({ error: "Failed to load founder targets for request publish." }, { status: 500 });
  }

  const config = readAcceleratorRequestConfigForTemplate(liveTemplate);
  const launchMode = readString(body.launchMode) ?? config.launchMode;
  const notificationPreset = productConfig
    ? resolveAcceleratorNotificationPresetFromConfig(productConfig)
    : null;

  if (config.requestType === "recurring" && launchMode === "next_scheduled_cycle") {
    return NextResponse.json({
      request: {
        slug: liveTemplate.questionnaireSlug,
        template: liveTemplate,
      },
      published: false,
      scheduled: true,
    });
  }

  const mode = launchMode === "schedule_at" ? "schedule" : "send";
  const scheduledAt = mode === "schedule"
    ? readString(body.scheduledAt) ?? config.schedule.scheduledAt
    : null;

  if (mode === "schedule" && !scheduledAt) {
    return NextResponse.json({ error: "scheduledAt is required for schedule_at launch mode." }, { status: 400 });
  }

  try {
    const result = await publishAcceleratorRequestCampaignRun({
      db,
      template: liveTemplate,
      actorUserId: auth.context.user.id,
      actorType: "user",
      tenant: {
        id: auth.context.tenant.id,
        name: auth.context.tenant.name,
        slug: auth.context.tenant.slug,
        hostname: auth.context.tenant.hostname ?? null,
      },
      index,
      adminSettings,
      notificationPreset,
      currentHost: request.headers.get("host"),
      mode,
      scheduledAt,
      config: {
        ...config,
        launchMode: launchMode === "schedule_at" ? "schedule_at" : config.launchMode,
      },
    });

    return NextResponse.json({
      request: {
        slug: liveTemplate.questionnaireSlug,
        template: liveTemplate,
      },
      campaign: result.campaign,
      cycleKey: result.cycleKey,
      cycleLabel: result.cycleLabel,
      deliverySummary: result.deliverySummary,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to publish request." },
      { status: 400 },
    );
  }
}
