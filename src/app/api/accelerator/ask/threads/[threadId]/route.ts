import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorAskSlugRequestRole } from "@/lib/accelerator/access";
import {
  deleteAskThread,
  getAskThread,
  setAskThreadSaved,
} from "@/lib/accelerator/ask";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type Params = {
  params: Promise<{ threadId: string }>;
};

function readString(value: string | null) {
  return value && value.trim().length > 0 ? value.trim() : null;
}

export async function GET(request: NextRequest, { params }: Params) {
  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  if (!tenantSlug) {
    return NextResponse.json({ error: "tenantSlug is required." }, { status: 400 });
  }

  const auth = await requireAcceleratorAskSlugRequestRole(request, tenantSlug);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  try {
    const { threadId } = await params;
    const detail = await getAskThread({
      db,
      tenantId: auth.context.tenant.id,
      threadId,
    });
    if (!detail) {
      return NextResponse.json({ error: "Ask thread not found." }, { status: 404 });
    }
    return NextResponse.json(detail);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load Ask thread." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug")) ?? readString(typeof body.tenantSlug === "string" ? body.tenantSlug : null);
  if (!tenantSlug) {
    return NextResponse.json({ error: "tenantSlug is required." }, { status: 400 });
  }

  if (typeof body.saved !== "boolean") {
    return NextResponse.json({ error: "saved must be a boolean." }, { status: 400 });
  }

  const auth = await requireAcceleratorAskSlugRequestRole(request, tenantSlug);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  try {
    const { threadId } = await params;
    const detail = await getAskThread({
      db,
      tenantId: auth.context.tenant.id,
      threadId,
    });
    if (!detail) {
      return NextResponse.json({ error: "Ask thread not found." }, { status: 404 });
    }

    await setAskThreadSaved({
      db,
      tenantId: auth.context.tenant.id,
      threadId,
      saved: body.saved,
    });

    const reloaded = await getAskThread({
      db,
      tenantId: auth.context.tenant.id,
      threadId,
    });

    return NextResponse.json(reloaded ?? detail);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update Ask thread." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  if (!tenantSlug) {
    return NextResponse.json({ error: "tenantSlug is required." }, { status: 400 });
  }

  const auth = await requireAcceleratorAskSlugRequestRole(request, tenantSlug);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  try {
    const { threadId } = await params;
    const detail = await getAskThread({
      db,
      tenantId: auth.context.tenant.id,
      threadId,
    });
    if (!detail) {
      return NextResponse.json({ error: "Ask thread not found." }, { status: 404 });
    }

    await deleteAskThread({
      db,
      tenantId: auth.context.tenant.id,
      threadId,
    });

    return NextResponse.json({
      ok: true,
      threadId,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete Ask thread." },
      { status: 500 },
    );
  }
}
