import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorAskSlugRequestRole } from "@/lib/accelerator/access";
import { listAskThreads } from "@/lib/accelerator/ask";
import { getDemoAdminClient } from "@/lib/supabase/admin";

function readString(value: string | null) {
  return value && value.trim().length > 0 ? value.trim() : null;
}

export async function GET(request: NextRequest) {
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
    const threads = await listAskThreads({
      db,
      tenantId: auth.context.tenant.id,
    });
    return NextResponse.json({ threads });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load Ask threads." },
      { status: 500 },
    );
  }
}
