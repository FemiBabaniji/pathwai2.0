import { NextRequest, NextResponse } from "next/server";
import { buildFounderPortalDocumentAccessUrl } from "@/lib/accelerator/founder-document-access";
import { resolveSecureFounderPortalDocumentAccess } from "@/lib/accelerator/secure-founder-document-access";
import { getPortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { createClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ slug: string }>;
};

function readString(value: string | null) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export async function GET(request: NextRequest, { params }: Params) {
  const { slug } = await params;
  const supabase = getPortalServiceRoleDb();

  if (!supabase) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const storagePath = readString(request.nextUrl.searchParams.get("path"));
  if (!storagePath) {
    return NextResponse.json({ error: "A storage path is required." }, { status: 400 });
  }

  try {
    const authClient = await createClient(request.headers.get("host"));
    const {
      data: { user },
    } = await authClient.auth.getUser();
    const access = await resolveSecureFounderPortalDocumentAccess({
      db: supabase,
      slug,
      storagePath,
      token: request.nextUrl.searchParams.get("token"),
      invite: request.nextUrl.searchParams.get("invite"),
      host: request.headers.get("x-forwarded-host") || request.headers.get("host"),
      user: user ?? null,
      runtimeFamily: "accelerator",
    });
    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    return NextResponse.redirect(access.signedUrl);
  } catch (error) {
    console.error("[founder-document-access] failed to resolve file:", {
      slug,
      storagePath,
      href: buildFounderPortalDocumentAccessUrl({
        slug,
        storagePath,
        runtimeFamily: "accelerator",
      }),
      error,
    });
    return NextResponse.json({ error: "Failed to load founder document." }, { status: 500 });
  }
}
