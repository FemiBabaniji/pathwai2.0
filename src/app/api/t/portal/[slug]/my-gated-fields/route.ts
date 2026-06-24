import { NextRequest, NextResponse } from "next/server";
import { listFounderVisibleAcceleratorGatedFields } from "@/lib/accelerator/gated-fields";
import { loadFounderPortalEditingSession } from "@/lib/accelerator/founder-portal-session";
import { getPortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { createClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ slug: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function buildRouteParams(request: NextRequest) {
  return {
    token: readString(request.nextUrl.searchParams.get("token")),
    invite: readString(request.nextUrl.searchParams.get("invite")),
    host: request.headers.get("x-forwarded-host") || request.headers.get("host"),
  };
}

export async function GET(request: NextRequest, props: Params) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  const { slug } = await props.params;
  const supabase = await createClient(request.headers.get("host"));
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const sessionResult = await loadFounderPortalEditingSession({
    db,
    slug,
    user,
    ...buildRouteParams(request),
  });
  if (!sessionResult.ok) {
    return NextResponse.json({ error: sessionResult.error }, { status: sessionResult.status });
  }

  const founderOwnsPortal = Boolean(
    sessionResult.session.canEdit
    && sessionResult.session.savedToAccount
    && sessionResult.session.emailMatchesFounder,
  );
  if (!founderOwnsPortal) {
    return NextResponse.json(
      { error: sessionResult.session.reason ?? "Only the portal owner account can review gated fields." },
      { status: 403 },
    );
  }

  const fields = listFounderVisibleAcceleratorGatedFields({
    portalId: sessionResult.session.context.portal.id,
    storedState: sessionResult.session.context.snapshot.portfolioState ?? null,
  });

  return NextResponse.json({
    fields,
  });
}
