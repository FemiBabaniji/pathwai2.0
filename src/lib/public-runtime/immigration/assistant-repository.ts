import { NextResponse, type NextRequest } from "next/server";
import { postImmigrationPortalAssistantRoute } from "@/lib/portal-ai/runtime/immigration/assistant-route";
import { getPortalServiceRoleDb } from "@/lib/public-runtime/shared/boundary";

type Params = {
  params: Promise<{ slug: string }>;
};

export async function POST(request: NextRequest, props: Params) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  return postImmigrationPortalAssistantRoute({
    db,
    request,
    params: props.params,
  });
}
