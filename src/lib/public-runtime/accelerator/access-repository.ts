import { NextResponse, type NextRequest } from "next/server";
import { getAcceleratorPortalAccess } from "@/lib/accelerator/public-api";
import { getPortalServiceRoleDb } from "@/lib/public-runtime/shared/boundary";

type Params = {
  params: Promise<{ slug: string }>;
};

export async function GET(request: NextRequest, props: Params) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  return getAcceleratorPortalAccess({
    db,
    request,
    params: props.params,
  });
}
