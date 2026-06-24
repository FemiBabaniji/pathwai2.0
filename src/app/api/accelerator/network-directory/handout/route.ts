import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorReadSlugRequestRole } from "@/lib/accelerator/access";
import { resolveAcceleratorDirectoryAccess } from "@/lib/accelerator/directory-access";
import { loadCachedAcceleratorNetworkDirectoryProfiles } from "@/lib/accelerator/network-directory/load-cached-profiles";
import { loadAcceleratorNetworkDirectoryContext } from "@/lib/accelerator/network-directory/load";
import { buildAcceleratorNetworkDirectoryRuleMatches } from "@/lib/accelerator/network-directory/build-surface-matches";
import { inferAcceleratorNetworkDirectoryMatches } from "@/lib/accelerator/network-directory/inference";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { loadTenantRolloutEvaluation } from "@/lib/accelerator/rollout-experiments";
import {
  applyDirectoryRecordScope,
  applyDirectoryScope,
  buildPassiveDirectoryMatch,
} from "@/lib/accelerator/network-directory/results-scopes";
import { isDirectoryScope, isDirectorySearchMode } from "@/lib/accelerator/network-directory/search-state";
import {
  buildAcceleratorDirectoryHandoutFilename,
  buildDirectoryHandoutBranding,
  renderAcceleratorDirectoryHandoutHtml,
} from "@/lib/accelerator/network-directory/handout-export";
import { mapTenantPortfolioIndexRecordToNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/profile-mapper";
import { createPuppeteerEngine } from "@/lib/documents/providers/puppeteer";
import { createStaticPdfEngine } from "@/lib/documents/providers/static-pdf";
import type { DocumentBinary } from "@/lib/documents/types";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { resolveTenantBySlug } from "@/lib/tenant/resolve";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LOCAL_ASSET_MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

function readString(value: string | null) {
  return value && value.trim().length > 0 ? value.trim() : null;
}

function createPdfEngine(): { render: (html: string) => Promise<DocumentBinary> } {
  if (process.env.NODE_ENV === "test") {
    return createStaticPdfEngine() as { render: (html: string) => Promise<DocumentBinary> };
  }

  return createPuppeteerEngine({
    format: "Letter",
    timeout: 60_000,
  }) as { render: (html: string) => Promise<DocumentBinary> };
}

function toArrayBuffer(bytes: Uint8Array) {
  const body = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(body).set(bytes);
  return body;
}

async function readLocalPublicAssetDataUrl(assetPath: string | null) {
  if (!assetPath || !assetPath.startsWith("/")) {
    return null;
  }

  const extension = extname(assetPath).toLowerCase();
  const mimeType = LOCAL_ASSET_MIME_TYPES[extension];
  if (!mimeType) {
    return null;
  }

  const filePath = join(process.cwd(), "public", assetPath.replace(/^\/+/, ""));

  try {
    const buffer = await readFile(filePath);
    return `data:${mimeType};base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}

async function loadScopedMatches(args: {
  context: Awaited<ReturnType<typeof loadAcceleratorNetworkDirectoryContext>>;
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  query: string;
  scope: ReturnType<typeof resolveScope>;
  searchMode: ReturnType<typeof resolveSearchMode>;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
}) {
  const sourceProfile = args.context?.data.sourceProfile ?? null;
  const shouldUseDefaultBrowse = args.query.length === 0 && !sourceProfile;

  if (shouldUseDefaultBrowse) {
    return applyDirectoryRecordScope(args.context!.visibleRecords, args.scope)
      .map((record) => buildPassiveDirectoryMatch(
        mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record),
      ));
  }

  const rollout = await loadTenantRolloutEvaluation({
    db: args.db,
    tenantId: args.tenantId,
  });
  const introRecommendationsEnabled = rollout?.features.founder_intro_recommendations.enabled ?? true;
  const aiSearchEnabled = rollout?.features.founder_ai_search.enabled ?? true;
  const shouldAllowContextMatches = introRecommendationsEnabled;
  const shouldAllowQuerySearch = args.query.length > 0;
  const shouldRunAiSearch = aiSearchEnabled && args.searchMode === "ai" && shouldAllowQuerySearch;
  const hydratedProfiles = await loadCachedAcceleratorNetworkDirectoryProfiles({
    tenantSlug: args.tenantSlug,
    fromSlug: sourceProfile?.slug ?? null,
    records: args.context!.visibleRecords,
  });
  const fallbackMatches = buildAcceleratorNetworkDirectoryRuleMatches({
    index: shouldAllowContextMatches ? args.context!.index : null,
    profiles: hydratedProfiles,
    query: shouldAllowQuerySearch ? args.query : "",
    sourceProfile: shouldAllowContextMatches ? sourceProfile : null,
    settings: shouldAllowContextMatches ? args.context!.settings : null,
    limit: null,
  });
  const result = shouldRunAiSearch
    ? await inferAcceleratorNetworkDirectoryMatches({
        tenantId: args.tenantId,
        tenantName: args.tenantName,
        profiles: hydratedProfiles,
        query: args.query,
        sourceProfile: shouldAllowContextMatches ? sourceProfile : null,
        limit: null,
        fallbackMatches,
      })
    : {
        matches: fallbackMatches,
        mode: "rules" as const,
        provider: null,
        model: null,
        auditId: null,
        summary: null,
      };

  return applyDirectoryScope(result.matches, args.scope);
}

function resolveScope(args: {
  query: string;
  requestedScope: string | null;
  sourceProfileExists: boolean;
}) {
  if (isDirectoryScope(args.requestedScope)) {
    return args.requestedScope;
  }

  return args.query.length > 0 || args.sourceProfileExists ? "smart" : "all";
}

function resolveSearchMode(requestedSearchMode: string | null) {
  return isDirectorySearchMode(requestedSearchMode) ? requestedSearchMode : "ai";
}

export async function GET(request: NextRequest) {
  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  if (!tenantSlug) {
    return NextResponse.json({ error: "tenantSlug is required" }, { status: 400 });
  }

  const tenant = await resolveTenantBySlug(tenantSlug);
  if (!tenant) {
    return NextResponse.json({ error: "Directory tenant not found" }, { status: 404 });
  }

  const productConfig = await loadAcceleratorTenantProductConfig({
    db,
    tenantId: tenant.id,
  });
  if (!productConfig) {
    return NextResponse.json({ error: "Directory tenant is not configured" }, { status: 404 });
  }

  const sourcePortalSlug = readString(request.nextUrl.searchParams.get("fromSlug"));
  const accessPortalSlug = readString(request.nextUrl.searchParams.get("accessPortalSlug")) ?? sourcePortalSlug;
  const query = readString(request.nextUrl.searchParams.get("query")) ?? "";
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const auth = productConfig.directoryAccessPolicy === "tenant_members_only"
    ? await requireAcceleratorReadSlugRequestRole(request, tenantSlug)
    : null;
  if (auth && !auth.success) {
    return auth.response;
  }

  if (productConfig.directoryAccessPolicy === "member_or_portal_holder") {
    const supabase = await createClient(host);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const access = await resolveAcceleratorDirectoryAccess({
      db,
      tenant,
      productConfig,
      user: user ?? null,
      accessPortalSlug,
      token: readString(request.nextUrl.searchParams.get("token")),
      invite: readString(request.nextUrl.searchParams.get("invite")),
      host,
    });

    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }
  }

  const resolvedTenant = auth?.success ? auth.context.tenant : tenant;
  const context = await loadAcceleratorNetworkDirectoryContext({
    db,
    tenantSlug: resolvedTenant.slug,
    fromSlug: sourcePortalSlug,
    tenant: resolvedTenant,
    productConfig,
    profileHydration: "lazy",
  });
  if (!context) {
    return NextResponse.json({ error: "Directory tenant not found" }, { status: 404 });
  }

  const scope = resolveScope({
    query,
    requestedScope: readString(request.nextUrl.searchParams.get("scope")),
    sourceProfileExists: Boolean(context.data.sourceProfile),
  });
  const searchMode = resolveSearchMode(readString(request.nextUrl.searchParams.get("searchMode")));
  const matches = await loadScopedMatches({
    context,
    db,
    query,
    scope,
    searchMode,
    tenantId: resolvedTenant.id,
    tenantName: resolvedTenant.name,
    tenantSlug: resolvedTenant.slug,
  });
  const assetPath = context.data.tenant.brandLogoSrc
    ?? (context.data.tenant.productPresetKey === "bfn_networking" ? "/brand/bfn-logo-colour.png" : null);
  const logoDataUrl = await readLocalPublicAssetDataUrl(assetPath);
  const branding = buildDirectoryHandoutBranding({
    logoDataUrl,
    tenant: context.data.tenant,
  });
  const generatedAt = new Date().toISOString();
  const html = renderAcceleratorDirectoryHandoutHtml({
    branding,
    generatedAt,
    matches,
    query,
    scope,
    searchMode,
    sourceProfile: context.data.sourceProfile,
  });
  const pdf = await createPdfEngine().render(html);
  const filename = buildAcceleratorDirectoryHandoutFilename({
    generatedAt,
    query,
    scope,
    sourceStartupName: context.data.sourceProfile?.startupName ?? null,
    tenantName: context.data.tenant.name,
  });

  return new NextResponse(toArrayBuffer(pdf.bytes), {
    headers: {
      "cache-control": "no-store",
      "content-disposition": `attachment; filename="${filename}"`,
      "content-type": "application/pdf",
    },
  });
}
