import { NextRequest, NextResponse } from "next/server";
import type { ImmigrationWorkspaceStageKey } from "@/lib/immigration/workspace/types";
import type { SmartIntakeSupplementalQuestion } from "@/lib/immigration/smart-intakes/types";
import {
  createImmigrationSmartIntakeDraft,
  listImmigrationSmartIntakes,
} from "@/lib/immigration/smart-intakes/service";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { getTenantCrudDb, loadTenantPortal } from "@/lib/tenant/crud";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ portalId: string }>;
};

type SmartIntakeRouteContext =
  | {
      ok: false;
      response: NextResponse;
    }
  | {
      ok: true;
      db: NonNullable<ReturnType<typeof getTenantCrudDb>>;
      auth: Awaited<ReturnType<typeof requireTenantRequestRole>> & { success: true };
    };

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readQuestionType(value: unknown) {
  return value === "text" || value === "textarea" || value === "date" || value === "single_select"
    ? value
    : null;
}

function parseSupplementalQuestions(value: unknown): SmartIntakeSupplementalQuestion[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((question) => readRecord(question))
    .filter((question): question is Record<string, unknown> => Boolean(question))
    .map((question, index) => {
      const type = readQuestionType(question.type);
      const label = readString(question.label);
      if (!type || !label) {
        return null;
      }

      return {
        id: readString(question.id) ?? `supplemental_${index + 1}`,
        label,
        type,
        required: question.required !== false,
        helpText: readString(question.helpText),
        canonicalPath: readString(question.canonicalPath),
        metadata: readRecord(question.metadata),
        options: Array.isArray(question.options)
          ? question.options
              .map((option) => readRecord(option))
              .filter((option): option is Record<string, unknown> => Boolean(option))
              .map((option, optionIndex) => ({
                id: readString(option.id) ?? `option_${index + 1}_${optionIndex + 1}`,
                label: readString(option.label) ?? `Option ${optionIndex + 1}`,
              }))
          : [],
      };
    })
    .filter(Boolean) as SmartIntakeSupplementalQuestion[];
}

async function requireSmartIntakeContext(request: NextRequest, portalId: string): Promise<SmartIntakeRouteContext> {
  const auth = await requireTenantRequestRole(request, [...WRITE_ROLES]);
  if (!auth.success) {
    return {
      ok: false,
      response: auth.response,
    };
  }

  const db = getTenantCrudDb();
  if (!db) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Database not configured" }, { status: 500 }),
    };
  }

  const portal = await loadTenantPortal(db, auth.context.tenant.id, portalId);
  if (!portal?.id) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Portal not found" }, { status: 404 }),
    };
  }

  return {
    ok: true as const,
    db,
    auth,
  };
}

export async function GET(request: NextRequest, { params }: Params) {
  const { portalId } = await params;
  const context = await requireSmartIntakeContext(request, portalId);
  if (!context.ok) {
    return context.response;
  }

  const requests = await listImmigrationSmartIntakes({
    db: context.db,
    portalId,
    tenantId: context.auth.context.tenant.id,
  });

  return NextResponse.json({
    requests,
  });
}

export async function POST(request: NextRequest, { params }: Params) {
  const { portalId } = await params;
  const context = await requireSmartIntakeContext(request, portalId);
  if (!context.ok) {
    return context.response;
  }

  let body: Record<string, unknown>;
  try {
    body = readRecord(await request.json()) ?? {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const result = await createImmigrationSmartIntakeDraft({
      db: context.db,
      portalId,
      tenantId: context.auth.context.tenant.id,
      actorUserId: context.auth.context.user.id,
      actorLabel: readString(body.actorLabel) ?? readString(context.auth.context.user.email) ?? null,
      templateId: readString(body.templateId),
      title: readString(body.title),
      description: readString(body.description),
      stageKey: readString(body.stageKey) as ImmigrationWorkspaceStageKey | null,
      personId: readString(body.personId),
      requestGroupId: readString(body.requestGroupId),
      requestGroupTitle: readString(body.requestGroupTitle),
      requestGroupDescription: readString(body.requestGroupDescription),
      dueAt: readString(body.dueAt),
      blocking: body.blocking !== false,
      formTemplateVersionIds: Array.isArray(body.formTemplateVersionIds)
        ? body.formTemplateVersionIds.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
        : [],
      supplementalQuestions: parseSupplementalQuestions(body.supplementalQuestions),
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create Smart Intake draft" },
      { status: 400 },
    );
  }
}
