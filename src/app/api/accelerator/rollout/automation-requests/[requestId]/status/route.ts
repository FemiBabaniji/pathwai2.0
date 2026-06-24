import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorRequestRole } from "@/lib/accelerator/access";
import {
  updateOperatorAutomationRequestStatus,
  type OperatorAutomationRequestResolutionStatus,
} from "@/lib/accelerator/rollout-experiments";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import type { TenantRole } from "@/lib/tenant/auth";

const WRITE_ROLES: TenantRole[] = ["owner", "admin"];

type Params = {
  params: Promise<{ requestId: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readResolutionStatus(value: unknown): OperatorAutomationRequestResolutionStatus | null {
  switch (value) {
    case "acknowledged":
    case "completed":
    case "dismissed":
      return value;
    default:
      return null;
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  const { requestId } = await params;
  const auth = await requireAcceleratorRequestRole({
    request,
    allowedRoles: WRITE_ROLES,
    bfnCapability: "canViewWorkspace",
  });
  if (!auth.success) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const status = readResolutionStatus(body.status);
  if (!status) {
    return NextResponse.json({ error: "status must be acknowledged, completed, or dismissed" }, { status: 400 });
  }

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  try {
    const updated = await updateOperatorAutomationRequestStatus({
      db,
      tenantId: auth.context.tenant.id,
      requestId,
      status,
      actorUserId: auth.context.user.id,
      note: readString(body.note),
    });
    return NextResponse.json({ request: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update automation request status" },
      { status: 400 },
    );
  }
}
