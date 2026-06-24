import { NextRequest, NextResponse } from "next/server";
import {
  requireAcceleratorReadRequestRole,
  requireAcceleratorReadSlugRequestRole,
  requireAcceleratorWriteRequestRole,
  requireAcceleratorWriteSlugRequestRole,
} from "@/lib/accelerator/access";
import {
  buildClientPortalSolutionDraft,
  listClientPortalSolutionDrafts,
  saveClientPortalSolutionDraft,
  summarizeClientPortalSolution,
} from "@/lib/accelerator/solutions/client-portal-service";
import type { AcceleratorSourceKind } from "@/lib/accelerator/object-system";
import { getDemoAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  const auth = tenantSlug
    ? await requireAcceleratorReadSlugRequestRole(request, tenantSlug)
    : await requireAcceleratorReadRequestRole(request);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const solutions = await listClientPortalSolutionDrafts({
    db,
    tenantId: auth.context.tenant.id,
  });

  return NextResponse.json({
    solutions: solutions.map(summarizeClientPortalSolution),
  });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const tenantSlug = readString(body.tenantSlug);
  const auth = tenantSlug
    ? await requireAcceleratorWriteSlugRequestRole(request, tenantSlug)
    : await requireAcceleratorWriteRequestRole(request);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  try {
    const draft = buildClientPortalSolutionDraft({
      tenantId: auth.context.tenant.id,
      actorUserId: auth.context.user.id,
      title: readString(body.title),
      solutionSlug: readString(body.solutionSlug),
      selectedWidgetIds: readStringArray(body.selectedWidgetIds),
      sourceKinds: readStringArray(body.sourceKinds) as AcceleratorSourceKind[] | null,
      metadata: readRecord(body.metadata),
      generatedAt: readString(body.generatedAt),
    });
    const saved = await saveClientPortalSolutionDraft({
      db,
      draft,
      actorUserId: auth.context.user.id,
    });

    return NextResponse.json({
      solution: summarizeClientPortalSolution(saved),
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to create client portal solution.",
    }, { status: 400 });
  }
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}
