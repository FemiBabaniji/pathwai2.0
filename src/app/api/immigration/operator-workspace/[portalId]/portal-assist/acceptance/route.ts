import { NextRequest, NextResponse } from "next/server";
import {
  recordImmigrationPortalAssistAcceptance,
} from "@/lib/immigration/portal-assist/service";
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

function readModification(value: unknown) {
  return value === "edited" ? "edited" : "accepted";
}

async function requirePortalAssistContext(request: NextRequest, portalId: string) {
  const auth = await requireTenantRequestRole(request, [...WRITE_ROLES]);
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

export async function POST(request: NextRequest, { params }: Params) {
  const { portalId } = await params;
  const context = await requirePortalAssistContext(request, portalId);
  if (!context.ok) {
    return context.response;
  }

  let body: Record<string, unknown>;
  try {
    body = readRecord(await request.json()) ?? {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const sessionId = readString(body.sessionId) ?? readString(body.session_id);
  const fieldKey = readString(body.fieldKey) ?? readString(body.field_key);
  if (!sessionId || !fieldKey) {
    return NextResponse.json({ error: "sessionId and fieldKey are required" }, { status: 400 });
  }

  try {
    const result = await recordImmigrationPortalAssistAcceptance({
      db: context.db,
      portalId,
      tenantId: context.auth.context.tenant.id,
      actorUserId: context.auth.context.user.id,
      sessionId,
      fieldKey,
      acceptedValue: readString(body.acceptedValue) ?? readString(body.accepted_value),
      modification: readModification(body.modification),
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to record portal assist acceptance" },
      { status: 400 },
    );
  }
}
