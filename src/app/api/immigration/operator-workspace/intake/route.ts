import { NextRequest, NextResponse } from "next/server";
import {
  parseImmigrationOperatorWorkspaceIntakeBody,
} from "@/lib/immigration/workspace/intake-payload";
import {
  createImmigrationOperatorWorkspaceIntake,
} from "@/lib/immigration/workspace/write-service";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { getTenantCrudDb } from "@/lib/tenant/crud";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export async function POST(request: NextRequest) {
  const auth = await requireTenantRequestRole(request, [...WRITE_ROLES]);
  if (!auth.success) {
    return auth.response;
  }

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  let body: Record<string, unknown>;
  try {
    body = readRecord(await request.json()) ?? {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const input = parseImmigrationOperatorWorkspaceIntakeBody(body);
  if (!input) {
    return NextResponse.json({ error: "principalApplicant is required" }, { status: 400 });
  }

  const result = await createImmigrationOperatorWorkspaceIntake({
    db,
    context: auth.context,
    input,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(result.result, { status: 201 });
}
