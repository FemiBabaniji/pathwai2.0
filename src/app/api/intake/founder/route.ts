import { NextResponse, type NextRequest } from "next/server";
import {
  type AcceleratorIntakePayload,
} from "@/lib/accelerator/intake/mapping";
import {
  FounderIntakeSubmissionError,
  submitFounderIntake,
} from "@/lib/accelerator/intake/submit-founder-intake";
import {
  buildDefaultAcceleratorQuestionnaireTemplates,
  loadAcceleratorQuestionnaireTemplates,
  mergeAcceleratorQuestionnaireTemplatesWithDefaults,
  selectLivePublicIntakeQuestionnaireTemplate,
} from "@/lib/accelerator/questionnaire-templates";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import {
  getHostnameFromRequest,
  resolveTenantBySlug,
} from "@/lib/tenant/resolve";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRequestedTenantSlug(body: Record<string, unknown>, request: NextRequest) {
  const requested = (
    readString(body.tenantSlug)
    ?? readString(body.tenant_slug)
    ?? readString(request.nextUrl.searchParams.get("tenant"))
  );

  return requested ? requested.toLowerCase() : null;
}

function getRequestHostWithPort(request: NextRequest) {
  return request.headers.get("x-forwarded-host") ?? request.headers.get("host");
}

export async function POST(request: NextRequest) {
  let body: AcceleratorIntakePayload & Record<string, unknown>;
  try {
    body = (await request.json()) as AcceleratorIntakePayload & Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const requestedTenantSlug = readRequestedTenantSlug(body, request);

  try {
    const db = getDemoAdminClient();
    const tenant = requestedTenantSlug && db
      ? await resolveTenantBySlug(requestedTenantSlug)
      : null;
    const livePublicIntakeTemplate = tenant && db
      ? selectLivePublicIntakeQuestionnaireTemplate({
          templates: mergeAcceleratorQuestionnaireTemplatesWithDefaults({
            defaults: buildDefaultAcceleratorQuestionnaireTemplates({
              tenantSlug: tenant.slug,
            }),
            persisted: await loadAcceleratorQuestionnaireTemplates({
              db,
              tenantId: tenant.id,
            }),
          }),
        })
      : null;
    const result = await submitFounderIntake({
      payload: body,
      requestedTenantSlug,
      hostname: getHostnameFromRequest(request),
      currentHost: getRequestHostWithPort(request),
      sourceMetadata: livePublicIntakeTemplate
        ? {
            questionnaireTemplateId: livePublicIntakeTemplate.id,
            questionnaireTemplateSlug: livePublicIntakeTemplate.questionnaireSlug,
            questionnaireTitle: livePublicIntakeTemplate.title,
          }
        : null,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof FounderIntakeSubmissionError) {
      return NextResponse.json(error.response, { status: error.status });
    }

    console.error("[founder-intake] unhandled error", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    );
  }
}
