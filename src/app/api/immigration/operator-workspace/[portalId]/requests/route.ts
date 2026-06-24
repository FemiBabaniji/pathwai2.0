import { NextRequest, NextResponse } from "next/server";
import type { ImmigrationWorkspaceQuestion, ImmigrationWorkspaceStageKey } from "@/lib/immigration/workspace/types";
import {
  createImmigrationOperatorWorkspaceRequest,
} from "@/lib/immigration/workspace/write-service";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { getTenantCrudDb, loadTenantPortal } from "@/lib/tenant/crud";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ portalId: string }>;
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

function readSurfaceType(value: unknown) {
  return value === "form" || value === "documents" || value === "info"
    ? value
    : null;
}

function readInfoKind(value: unknown) {
  return value === "clarification" || value === "confirmation" || value === "payment"
    ? value
    : null;
}

export async function POST(request: NextRequest, { params }: Params) {
  const auth = await requireTenantRequestRole(request, [...WRITE_ROLES]);
  if (!auth.success) {
    return auth.response;
  }

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const { portalId } = await params;
  const portal = await loadTenantPortal(db, auth.context.tenant.id, portalId);
  if (!portal?.id) {
    return NextResponse.json({ error: "Portal not found" }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = readRecord(await request.json()) ?? {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const surfaceType = readSurfaceType(body.surfaceType);
  if (!surfaceType) {
    return NextResponse.json({ error: "surfaceType must be form, documents, or info" }, { status: 400 });
  }

  const stageKey = readString(body.stageKey);
  if (!stageKey) {
    return NextResponse.json({ error: "stageKey is required" }, { status: 400 });
  }

  const title = readString(body.title);
  if (!title) {
    return NextResponse.json({ error: "title is required" }, { status: 400 });
  }

  const questionnaireTemplateRecord = readRecord(body.questionnaireTemplate);
  const questions: Array<{
    id?: string | null;
    label: string;
    type: ImmigrationWorkspaceQuestion["type"];
    required: boolean;
    helpText?: string | null;
    options: Array<{ id?: string | null; label: string }>;
  }> = [];
  if (Array.isArray(questionnaireTemplateRecord?.questions)) {
    questionnaireTemplateRecord.questions.forEach((question) => {
      const record = readRecord(question);
      const label = readString(record?.label);
      const type = readQuestionType(record?.type);
      if (!label || !type) {
        return;
      }

      const options: Array<{ id?: string | null; label: string }> = [];
      if (Array.isArray(record?.options)) {
        record.options.forEach((option) => {
          const optionRecord = readRecord(option);
          const optionLabel = readString(optionRecord?.label);
          if (!optionLabel) {
            return;
          }

          options.push({
            id: readString(optionRecord?.id),
            label: optionLabel,
          });
        });
      }

      questions.push({
        id: readString(record?.id),
        label,
        type,
        required: Boolean(record?.required),
        helpText: readString(record?.helpText),
        options,
      });
    });
  }

  const documentRequirement = readRecord(body.documentRequirement);
  const infoRequest = readRecord(body.infoRequest);
  const infoAttachments: Array<{ id?: string | null; label: string; href?: string | null; meta?: string | null }> = [];
  if (Array.isArray(infoRequest?.attachments)) {
    infoRequest.attachments.forEach((attachment) => {
      const record = readRecord(attachment);
      const label = readString(record?.label);
      if (!label) {
        return;
      }

      infoAttachments.push({
        id: readString(record?.id),
        label,
        href: readString(record?.href),
        meta: readString(record?.meta),
      });
    });
  }

  const result = await createImmigrationOperatorWorkspaceRequest({
    db,
    portalId,
    tenantId: auth.context.tenant.id,
    actorUserId: auth.context.user.id,
    actorLabel: readString(body.actorLabel) ?? readString(auth.context.user.email) ?? null,
    input: {
      stageKey: stageKey as ImmigrationWorkspaceStageKey,
      requestGroupId: readString(body.requestGroupId),
      requestGroupTitle: readString(body.requestGroupTitle),
      requestGroupDescription: readString(body.requestGroupDescription),
      personId: readString(body.personId),
      title,
      description: readString(body.description),
      priority: readString(body.priority),
      blocking: Boolean(body.blocking),
      dueAt: readString(body.dueAt),
      surfaceType,
      infoKind: readInfoKind(body.infoKind),
      questionnaireTemplate: surfaceType === "form"
        ? {
            id: readString(questionnaireTemplateRecord?.id),
            title: readString(questionnaireTemplateRecord?.title),
            description: readString(questionnaireTemplateRecord?.description),
            questions,
          }
        : null,
      documentRequirement: surfaceType === "documents"
        ? {
            label: readString(documentRequirement?.label),
            acceptedTypes: Array.isArray(documentRequirement?.acceptedTypes)
              ? documentRequirement.acceptedTypes.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
              : [],
            maxFiles: typeof documentRequirement?.maxFiles === "number" ? documentRequirement.maxFiles : null,
            documentClass: readString(documentRequirement?.documentClass),
          }
        : null,
      infoRequest: surfaceType === "info"
        ? {
            body: readString(infoRequest?.body),
            acknowledgementLabel: readString(infoRequest?.acknowledgementLabel),
            acknowledgeRequired: infoRequest?.acknowledgeRequired !== false,
            attachments: infoAttachments,
          }
        : null,
    },
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    requestId: result.result.requestId,
    requestGroupId: result.result.requestGroupId,
    portalState: result.result.portalState,
  }, { status: 201 });
}
