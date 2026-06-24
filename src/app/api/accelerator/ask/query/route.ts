import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorAskSlugRequestRole } from "@/lib/accelerator/access";
import {
  buildAskAnswer,
  buildAskAgenticAnswer,
  getAskThread,
  persistAskAnswer,
  resolveAskIntent,
} from "@/lib/accelerator/ask";
import { resolveAcceleratorUserFieldScopes } from "@/lib/accelerator/field-scope-access";
import { loadOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace/load";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { getDemoAdminClient } from "@/lib/supabase/admin";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const tenantSlug = readString(body.tenantSlug);
  const questionText = readString(body.questionText);
  const threadId = readString(body.threadId);
  if (!tenantSlug || !questionText) {
    return NextResponse.json({ error: "tenantSlug and questionText are required." }, { status: 400 });
  }

  const auth = await requireAcceleratorAskSlugRequestRole(request, tenantSlug);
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
    const viewerScopes = await resolveAcceleratorUserFieldScopes({
      db,
      tenantId: auth.context.tenant.id,
      userId: auth.context.user.id,
      tenantRole: auth.context.tenantRole,
      productConfig,
      includeAllScopes: auth.context.isPlatformAdmin,
    });

    if (threadId) {
      const existingThread = await getAskThread({
        db,
        tenantId: auth.context.tenant.id,
        threadId,
      });
      if (!existingThread) {
        return NextResponse.json({ error: "Ask thread not found." }, { status: 404 });
      }
    }

    const startedAt = Date.now();
    const snapshot = await loadOperatorWorkspaceSnapshot({
      db,
      tenantId: auth.context.tenant.id,
      founderProfileAuthority: "published_snapshot",
      tenantRole: auth.context.tenantRole,
      includeAllScopes: auth.context.isPlatformAdmin,
      viewer: {
        scopes: viewerScopes,
      },
    });
    const resolution = resolveAskIntent({
      queryText: questionText,
      snapshot,
    });
    const answer = resolution.routing === "deterministic"
      ? buildAskAnswer({
          snapshot,
          resolution,
        })
      : await buildAskAgenticAnswer({
          snapshot,
          resolution,
          signal: request.signal,
        });
    const detail = await persistAskAnswer({
      db,
      tenantId: auth.context.tenant.id,
      userId: auth.context.user.id,
      questionText,
      threadId,
      answer,
      latencyMs: Math.max(1, Date.now() - startedAt),
    });

    return NextResponse.json(detail);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to answer Ask query." },
      { status: 500 },
    );
  }
}
