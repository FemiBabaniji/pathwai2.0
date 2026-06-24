import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ACCELERATOR_BLOCK_POCKET_MCP_SERVER } from "@/lib/accelerator/block-pocket-mcp-contracts";
import type { BlockPocketMcpPortalScope } from "@/lib/accelerator/block-pocket-mcp-primitives";
import {
  ACCELERATOR_BLOCK_POCKET_MCP_SCOPE_AUTH_TTL_MS,
  assertDurableBlockPocketMcpScopeSubjectCanRead,
  recordBlockPocketMcpScopeAuditEvent,
  requireBlockPocketMcpScopeAuthSecret,
  signBlockPocketMcpScopeAuthorization,
} from "@/lib/accelerator/block-pocket-mcp-scope-authorization";
import { loadServerUserContext } from "@/lib/auth/server-user";
import { getPortalServiceRoleDb } from "@/lib/portal/service-role-boundary";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ portalId: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const [{ portalId }, { user }] = await Promise.all([
    context.params,
    loadServerUserContext(),
  ]);
  if (!user) {
    return NextResponse.json({ error: "Login is required before issuing MCP portal scope authorization." }, { status: 401 });
  }

  const body = await readJsonBody(request);
  const releaseId = readString(body.releaseId) ?? readString(request.nextUrl.searchParams.get("releaseId"));
  if (!releaseId) {
    return NextResponse.json({ error: "releaseId is required before issuing MCP portal scope authorization." }, { status: 400 });
  }

  const db = getPortalServiceRoleDb();
  if (!db) {
    return NextResponse.json({ error: "Portal runtime database is not configured." }, { status: 503 });
  }

  let secret: string;
  try {
    secret = requireBlockPocketMcpScopeAuthSecret();
  } catch {
    return NextResponse.json({ error: "MCP portal scope authorization signing is not configured." }, { status: 503 });
  }

  const scope = await resolvePublishedPortalScope({
    db,
    portalId,
    releaseId,
  });
  if (!scope) {
    return NextResponse.json({ error: "Published portal release was not found." }, { status: 404 });
  }

  try {
    await assertDurableBlockPocketMcpScopeSubjectCanRead({
      db,
      scope,
      subjectUserId: user.id,
    });
  } catch {
    return NextResponse.json({ error: "MCP portal scope authorization denied by portal access policy." }, { status: 403 });
  }

  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + ACCELERATOR_BLOCK_POCKET_MCP_SCOPE_AUTH_TTL_MS);
  const authorization = signBlockPocketMcpScopeAuthorization({
    actorId: user.id,
    expiresAt: expiresAt.toISOString(),
    issuedAt: issuedAt.toISOString(),
    scope,
    secret,
    subjectUserId: user.id,
  });
  try {
    await recordBlockPocketMcpScopeAuditEvent({
      action: "accelerator.mcp_scope_authorization.issued",
      actorUserId: user.id,
      authorization,
      db,
      scope,
      subjectUserId: user.id,
    });
  } catch {
    return NextResponse.json({ error: "MCP portal scope authorization audit failed." }, { status: 500 });
  }

  return NextResponse.json({
    schema: "accelerator.block_pocket_mcp.scope_authorization_response",
    version: 1,
    mcpServer: ACCELERATOR_BLOCK_POCKET_MCP_SERVER.name,
    scope,
    authorization,
    expiresAt: authorization.expiresAt,
    maxTtlSeconds: ACCELERATOR_BLOCK_POCKET_MCP_SCOPE_AUTH_TTL_MS / 1000,
  });
}

async function resolvePublishedPortalScope(args: {
  db: SupabaseClient;
  portalId: string;
  releaseId: string;
}): Promise<BlockPocketMcpPortalScope | null> {
  const { data, error } = await args.db.from("accelerator_portal_instances")
    .select("tenant_id,portal_id,blueprint_release_id")
    .eq("portal_id", args.portalId)
    .eq("blueprint_release_id", args.releaseId)
    .eq("runtime_state", "published")
    .maybeSingle();
  if (error || !data || typeof data !== "object" || Array.isArray(data)) return null;
  const row = data as Record<string, unknown>;
  const tenantId = readString(row.tenant_id);
  const portalId = readString(row.portal_id);
  const releaseId = readString(row.blueprint_release_id);
  return tenantId && portalId && releaseId
    ? { tenantId, portalId, releaseId }
    : null;
}

async function readJsonBody(request: NextRequest) {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body)
      ? body as Record<string, unknown>
      : {};
  } catch {
    return {};
  }
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
