import { NextResponse, type NextRequest } from "next/server";
import { postAcceleratorPortalAssistantRoute } from "@/lib/portal-ai/runtime/accelerator/assistant-route";
import { getPortalServiceRoleDb } from "@/lib/public-runtime/shared/boundary";

type Params = {
  params: Promise<{ slug: string }>;
};

export async function POST(request: NextRequest, props: Params) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  return postAcceleratorPortalAssistantRoute({
    db,
    request,
    params: props.params,
  });
}
