import { NextRequest, NextResponse } from "next/server";
import { requirePlatformAdminRequest } from "@/lib/platform-admin";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { verifyTenantDomainDns } from "@/lib/tenant/domain-verification";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const auth = await requirePlatformAdminRequest({ request });
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) return NextResponse.json({ error: "Database not configured." }, { status: 500 });

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    const tenantId = await resolveTenantId({
      db,
      tenantId: readString(body.tenantId),
      tenantSlug: readString(body.tenantSlug),
    });
    if (!tenantId) {
      return NextResponse.json({ error: "tenantId or tenantSlug is required." }, { status: 400 });
    }
    const hostname = readString(body.hostname);
    if (!hostname) {
      return NextResponse.json({ error: "hostname is required." }, { status: 400 });
    }

    const result = await verifyTenantDomainDns({ db, hostname, tenantId });
    return NextResponse.json(
      {
        domain: result.domain,
        checks: result.checks,
        ready: result.ready,
        error: result.ready ? null : "DNS verification is still pending for this custom domain.",
      },
      { status: result.ready ? 200 : 409 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to verify tenant domain.";
    const status = /not found|required|valid hostname|missing DNS/i.test(message)
      ? 400
      : /changed|retry/i.test(message)
        ? 409
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

async function resolveTenantId(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  tenantId?: string | null;
  tenantSlug?: string | null;
}) {
  if (args.tenantId) return args.tenantId;
  if (!args.tenantSlug) return null;

  const { data, error } = await args.db
    .from("tenants")
    .select("id")
    .eq("slug", args.tenantSlug)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to resolve tenant.");
  const tenant = data && typeof data === "object" && !Array.isArray(data)
    ? data as { id?: unknown }
    : null;
  return typeof tenant?.id === "string" && tenant.id.length > 0 ? tenant.id : null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
