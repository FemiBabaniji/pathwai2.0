import { NextRequest, NextResponse } from "next/server";
import {
  requireAcceleratorReadSlugRequestRole,
  requireAcceleratorWriteSlugRequestRole,
} from "@/lib/accelerator/access";
import {
  createImmigrationBankQuestionDraft,
  createImmigrationProfileUpdateProposal,
  loadSmartIntakeBankWorkspace,
} from "@/lib/immigration/smart-intakes/bank-service";
import { importCanonicalImmigrationBankForTenant } from "@/lib/immigration/smart-intakes/canonical-bank-import";
import type { SmartIntakeBankInputType } from "@/lib/immigration/smart-intakes/types";
import { getTenantCrudDb } from "@/lib/tenant/crud";

const READ_ROLES = ["owner", "admin", "editor", "viewer"] as const;
const WRITE_ROLES = ["owner", "admin", "editor"] as const;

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

async function requireBankReadAccess(request: NextRequest) {
  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  if (!tenantSlug) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "tenantSlug is required." }, { status: 400 }),
    };
  }

  const auth = await requireAcceleratorReadSlugRequestRole(request, tenantSlug);
  if (!auth.success) {
    return {
      ok: false as const,
      response: auth.response,
    };
  }

  const db = getTenantCrudDb();
  if (!db) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Database not configured." }, { status: 500 }),
    };
  }

  return {
    ok: true as const,
    auth,
    db,
  };
}

async function requireBankWriteAccess(request: NextRequest, body: Record<string, unknown>) {
  const tenantSlug = readString(body.tenantSlug);
  if (!tenantSlug) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "tenantSlug is required." }, { status: 400 }),
    };
  }

  const auth = await requireAcceleratorWriteSlugRequestRole(request, tenantSlug);
  if (!auth.success) {
    return {
      ok: false as const,
      response: auth.response,
    };
  }

  const db = getTenantCrudDb();
  if (!db) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Database not configured." }, { status: 500 }),
    };
  }

  return {
    ok: true as const,
    auth,
    db,
  };
}

export async function GET(request: NextRequest) {
  const context = await requireBankReadAccess(request);
  if (!context.ok) {
    return context.response;
  }

  const workspace = await loadSmartIntakeBankWorkspace({
    db: context.db,
    tenantId: context.auth.context.tenant.id,
  });

  return NextResponse.json(workspace);
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = readRecord(await request.json()) ?? {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const context = await requireBankWriteAccess(request, body);
  if (!context.ok) {
    return context.response;
  }

  const action = readString(body.action);
  if (!action) {
    return NextResponse.json({ error: "action is required." }, { status: 400 });
  }

  try {
    if (action === "create_question_draft") {
      const canonicalIdentifier = readString(body.canonicalIdentifier);
      if (!canonicalIdentifier) {
        return NextResponse.json({ error: "canonicalIdentifier is required." }, { status: 400 });
      }

      const draft = await createImmigrationBankQuestionDraft({
        db: context.db,
        tenantId: context.auth.context.tenant.id,
        actorUserId: context.auth.context.user.id,
        canonicalIdentifier,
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
        sourceVersionId: readString(body.sourceVersionId),
      });

      return NextResponse.json(draft, { status: 201 });
    }

    if (action === "create_profile_update_proposal") {
      const matterId = readString(body.matterId);
      if (!matterId) {
        return NextResponse.json({ error: "matterId is required." }, { status: 400 });
      }

      const proposal = await createImmigrationProfileUpdateProposal({
        db: context.db,
        tenantId: context.auth.context.tenant.id,
        matterId,
        actorUserId: context.auth.context.user.id,
        requestId: readString(body.requestId),
        sourceSubmissionId: readString(body.sourceSubmissionId),
        proposalStatus: readString(body.proposalStatus) === "draft" ? "draft" : "proposed",
        proposedPatchJson: readRecord(body.proposedPatchJson) ?? {},
        proposedFieldMetaJson: readRecord(body.proposedFieldMetaJson),
        rationale: readString(body.rationale),
        aiProvenanceJson: readRecord(body.aiProvenanceJson),
      });

      return NextResponse.json(proposal, { status: 201 });
    }

    if (action === "import_canonical_bank") {
      const summary = await importCanonicalImmigrationBankForTenant({
        db: context.db,
        tenantId: context.auth.context.tenant.id,
        actorUserId: context.auth.context.user.id,
      });

      return NextResponse.json(summary, { status: 201 });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to process Smart Intake bank request." },
      { status: 400 },
    );
  }
}
