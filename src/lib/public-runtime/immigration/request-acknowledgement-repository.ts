import { NextResponse, type NextRequest } from "next/server";
import { acknowledgeImmigrationWorkspaceRequest } from "@/lib/immigration/workspace/write-service";
import { getPortalServiceRoleDb } from "@/lib/public-runtime/shared/boundary";
import { createClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ slug: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export async function POST(request: NextRequest, { params }: Params) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const { slug } = await params;
  const supabase = await createClient(request.headers.get("host"));
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = readRecord(await request.json()) ?? {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const requestId = readString(body.requestId);
  if (!requestId) {
    return NextResponse.json({ error: "requestId is required" }, { status: 400 });
  }

  const result = await acknowledgeImmigrationWorkspaceRequest({
    db,
    request,
    slug,
    user,
    requestId,
    token: readString(body.token) ?? readString(request.nextUrl.searchParams.get("token")),
    invite: readString(body.invite) ?? readString(request.nextUrl.searchParams.get("invite")),
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    acknowledged: true,
    requestId: result.result.requestId,
    status: result.result.status,
    acknowledgedAt: result.result.acknowledgedAt,
    portal: {
      id: "immigration-workspace",
      portalState: result.result.portalState,
    },
  });
}
