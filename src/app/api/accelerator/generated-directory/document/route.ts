import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorWriteSlugRequestRole } from "@/lib/accelerator/access";
import {
  buildGeneratedDirectoryProfileBriefMarkdown,
  slugifyGeneratedDirectoryFilename,
} from "@/lib/accelerator/network-directory/generated-operator-output";
import { loadGeneratedDirectoryAppPageData } from "@/lib/accelerator/network-directory/generated-app-artifact";
import { parseAcceleratorDirectoryRequestParams } from "@/lib/accelerator/network-directory/request-params";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { getDemoAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  const profileId = readString(request.nextUrl.searchParams.get("profileId"));
  return generateProfileBrief({
    profileId,
    request,
    tenantSlug,
  });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  return generateProfileBrief({
    profileId: readString(body.profileId),
    request,
    tenantSlug: readString(body.tenantSlug),
  });
}

async function generateProfileBrief(args: {
  profileId: string | null;
  request: NextRequest;
  tenantSlug: string | null;
}) {
  if (!args.tenantSlug || !args.profileId) {
    return NextResponse.json({ error: "tenantSlug and profileId are required." }, { status: 400 });
  }

  const auth = await requireAcceleratorWriteSlugRequestRole(args.request, args.tenantSlug);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  try {
    const productConfig = await loadAcceleratorTenantProductConfig({
      db,
      tenantId: auth.context.tenant.id,
    });
    if (!productConfig) {
      return NextResponse.json({ error: "Directory tenant is not configured." }, { status: 404 });
    }

    const pageData = await loadGeneratedDirectoryAppPageData({
      db,
      params: parseAcceleratorDirectoryRequestParams({}),
      productConfig,
      tenant: auth.context.tenant,
    });
    if (!pageData) {
      return NextResponse.json({ error: "No generated directory app artifact is available." }, { status: 404 });
    }

    const profile = pageData.profiles.find((entry) => entry.id === args.profileId || entry.slug === args.profileId);
    if (!profile) {
      return NextResponse.json({ error: "Generated directory profile was not found." }, { status: 404 });
    }

    const markdown = buildGeneratedDirectoryProfileBriefMarkdown({
      generatedAt: pageData.generatedArtifact.generatedAt,
      profile,
      tenantName: productConfig.brandName ?? auth.context.tenant.name,
    });
    const filename = `${slugifyGeneratedDirectoryFilename(`${profile.startupName}-${profile.founderName}`)}-brief.md`;
    return new NextResponse(markdown, {
      headers: {
        "cache-control": "no-store",
        "content-disposition": `attachment; filename="${filename}"`,
        "content-type": "text/markdown; charset=utf-8",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate directory profile brief." },
      { status: 500 },
    );
  }
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
