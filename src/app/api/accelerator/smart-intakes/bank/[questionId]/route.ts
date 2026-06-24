import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorReadSlugRequestRole, requireAcceleratorWriteSlugRequestRole } from "@/lib/accelerator/access";
import { archiveImmigrationBankQuestionVersion, loadSmartIntakeBankQuestionDetail, publishImmigrationBankQuestionVersion, updateImmigrationBankQuestionDraft, upsertImmigrationBankFormFieldMapping, upsertImmigrationBankFormRequirement } from "@/lib/immigration/smart-intakes/bank-service";
import type { SmartIntakeBankInputType } from "@/lib/immigration/smart-intakes/types";
import { getTenantCrudDb } from "@/lib/tenant/crud";

type Params = { params: Promise<{ questionId: string }> };

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readQuestionInputType(value: unknown): SmartIntakeBankInputType | null {
  switch (value) {
    case "boolean":
    case "date":
    case "file":
    case "longtext":
    case "multi_select":
    case "number":
    case "repeating":
    case "select":
    case "structured":
    case "text":
      return value;
    default:
      return null;
  }
}

async function requireReadAccess(request: NextRequest) {
  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  if (!tenantSlug) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "tenantSlug is required." }, { status: 400 }),
    };
  }

  const auth = await requireAcceleratorReadSlugRequestRole(request, tenantSlug);
  if (!auth.success) {
    return { ok: false as const, response: auth.response };
  }

  const db = getTenantCrudDb();
  if (!db) {
    return { ok: false as const, response: NextResponse.json({ error: "Database not configured." }, { status: 500 }) };
  }

  return { ok: true as const, auth, db };
}

async function requireWriteAccess(request: NextRequest, body: Record<string, unknown>) {
  const tenantSlug = readString(body.tenantSlug);
  if (!tenantSlug) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "tenantSlug is required." }, { status: 400 }),
    };
  }

  const auth = await requireAcceleratorWriteSlugRequestRole(request, tenantSlug);
  if (!auth.success) {
    return { ok: false as const, response: auth.response };
  }

  const db = getTenantCrudDb();
  if (!db) {
    return { ok: false as const, response: NextResponse.json({ error: "Database not configured." }, { status: 500 }) };
  }

  return { ok: true as const, auth, db };
}

export async function GET(request: NextRequest, { params }: Params) {
  const { questionId } = await params;
  const context = await requireReadAccess(request);
  if (!context.ok) {
    return context.response;
  }

  const detail = await loadSmartIntakeBankQuestionDetail({
    db: context.db,
    tenantId: context.auth.context.tenant.id,
    questionId,
  });

  if (!detail) {
    return NextResponse.json({ error: "Question not found." }, { status: 404 });
  }

  return NextResponse.json(detail);
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { questionId } = await params;
  let body: Record<string, unknown>;
  try {
    body = readRecord(await request.json()) ?? {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const context = await requireWriteAccess(request, body);
  if (!context.ok) {
    return context.response;
  }

  const action = readString(body.action);
  if (!action) {
    return NextResponse.json({ error: "action is required." }, { status: 400 });
  }

  try {
    if (action === "update_draft") {
      const versionId = readString(body.versionId);
      if (!versionId) {
        return NextResponse.json({ error: "versionId is required." }, { status: 400 });
      }

      const draft = await updateImmigrationBankQuestionDraft({
        db: context.db,
        tenantId: context.auth.context.tenant.id,
        actorUserId: context.auth.context.user.id,
        versionId,
        prompt: readString(body.prompt),
        helpText: readString(body.helpText),
        inputType: readQuestionInputType(body.inputType),
        validationJson: readRecord(body.validationJson),
        options: Array.isArray(body.options)
          ? body.options
              .map((option) => readRecord(option))
              .filter((option): option is Record<string, unknown> => Boolean(option))
              .map((option, index) => ({
                id: readString(option.id) ?? `option_${index + 1}`,
                label: readString(option.label) ?? `Option ${index + 1}`,
              }))
          : null,
        visibilityRuleJson: readRecord(body.visibilityRuleJson),
        requirementRuleJson: readRecord(body.requirementRuleJson),
        status: readString(body.status) === "proposed" ? "proposed" : readString(body.status) === "draft" ? "draft" : null,
        changeSummary: readString(body.changeSummary),
      });

      return NextResponse.json(draft);
    }

    if (action === "publish") {
      const versionId = readString(body.versionId);
      if (!versionId) {
        return NextResponse.json({ error: "versionId is required." }, { status: 400 });
      }

      const published = await publishImmigrationBankQuestionVersion({
        db: context.db,
        tenantId: context.auth.context.tenant.id,
        actorUserId: context.auth.context.user.id,
        versionId,
      });

      return NextResponse.json(published);
    }

    if (action === "archive") {
      const versionId = readString(body.versionId);
      if (!versionId) {
        return NextResponse.json({ error: "versionId is required." }, { status: 400 });
      }

      const archived = await archiveImmigrationBankQuestionVersion({
        db: context.db,
        tenantId: context.auth.context.tenant.id,
        versionId,
      });

      return NextResponse.json(archived);
    }

    if (action === "upsert_form_requirement") {
      const formTemplateVersionId = readString(body.formTemplateVersionId);
      if (!formTemplateVersionId) {
        return NextResponse.json({ error: "formTemplateVersionId is required." }, { status: 400 });
      }

      const requirement = await upsertImmigrationBankFormRequirement({
        db: context.db,
        tenantId: context.auth.context.tenant.id,
        actorUserId: context.auth.context.user.id,
        formTemplateVersionId,
        questionId,
        sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : null,
        metadata: readRecord(body.metadata),
      });

      return NextResponse.json(requirement);
    }

    if (action === "upsert_form_field_mapping") {
      const formTemplateVersionId = readString(body.formTemplateVersionId);
      if (!formTemplateVersionId) {
        return NextResponse.json({ error: "formTemplateVersionId is required." }, { status: 400 });
      }

      const mappingJson = readRecord(body.mappingJson);
      if (!mappingJson) {
        return NextResponse.json({ error: "mappingJson is required." }, { status: 400 });
      }

      const mapping = await upsertImmigrationBankFormFieldMapping({
        db: context.db,
        tenantId: context.auth.context.tenant.id,
        actorUserId: context.auth.context.user.id,
        formTemplateVersionId,
        questionId,
        formatterKey: readString(body.formatterKey),
        mappingJson,
        metadata: readRecord(body.metadata),
      });

      return NextResponse.json(mapping);
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update Smart Intake bank question." },
      { status: 400 },
    );
  }
}
