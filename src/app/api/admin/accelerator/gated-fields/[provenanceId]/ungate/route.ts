import { NextRequest, NextResponse } from "next/server";
import {
  parseAcceleratorGatedFieldProvenanceId,
  ungateAcceleratorGatedField,
} from "@/lib/accelerator/gated-fields";
import { revokeAcceleratorFieldAccessGate } from "@/lib/accelerator/records/service";
import { requireAuth } from "@/lib/auth/requireAuth";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { resolveTenantMembership } from "@/lib/tenant/auth";
import { resolveTenantBySlug } from "@/lib/tenant/resolve";

type Params = {
  params: Promise<{ provenanceId: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readPositiveNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : null;
}

function isTenantAdminRole(role: string | null | undefined) {
  return role === "owner" || role === "admin";
}

function resolveUngatedUntil(body: Record<string, unknown>) {
  const explicit = readString(body.expiresAt);
  if (explicit) {
    const parsed = Date.parse(explicit);
    return Number.isFinite(parsed)
      ? new Date(parsed).toISOString()
      : "invalid";
  }

  const ttlMs = readPositiveNumber(body.ttlMs);
  if (ttlMs === null) {
    return null;
  }

  return new Date(Date.now() + ttlMs).toISOString();
}

export async function POST(request: NextRequest, props: Params) {
  const auth = await requireAuth();
  if (!auth.success) {
    return auth.response;
  }

  const { provenanceId } = await props.params;
  const parsedId = parseAcceleratorGatedFieldProvenanceId(provenanceId);
  if (!parsedId) {
    return NextResponse.json({ error: "Invalid provenanceId." }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const reason = readString(body.reason);
  if (!reason) {
    return NextResponse.json({ error: "reason is required." }, { status: 400 });
  }

  const ungatedUntil = resolveUngatedUntil(body);
  if (ungatedUntil === "invalid") {
    return NextResponse.json({ error: "expiresAt must be a valid ISO timestamp." }, { status: 400 });
  }

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  const engagementLookup = await db
    .from("engagements")
    .select("tenant_id")
    .eq("id", parsedId.portalId)
    .maybeSingle();
  if (engagementLookup.error) {
    return NextResponse.json(
      { error: engagementLookup.error.message || "Failed to load portal." },
      { status: 500 },
    );
  }

  const tenantId = readString(engagementLookup.data?.tenant_id);
  if (!tenantId) {
    return NextResponse.json({ error: "Portal tenant could not be resolved." }, { status: 404 });
  }

  const tenantLookup = await db
    .from("tenants")
    .select("slug")
    .eq("id", tenantId)
    .maybeSingle();
  if (tenantLookup.error) {
    return NextResponse.json(
      { error: tenantLookup.error.message || "Failed to load tenant." },
      { status: 500 },
    );
  }

  const tenantSlug = readString(tenantLookup.data?.slug);
  if (!tenantSlug) {
    return NextResponse.json({ error: "Tenant could not be resolved." }, { status: 404 });
  }

  const tenant = await resolveTenantBySlug(tenantSlug);
  if (!tenant) {
    return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
  }

  const membership = await resolveTenantMembership(auth.context.user.id, tenant);
  if (!membership || !isTenantAdminRole(membership.tenantRole)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const result = await ungateAcceleratorGatedField({
      db,
      tenantId,
      portalId: parsedId.portalId,
      canonicalPath: parsedId.canonicalPath,
      actorUserId: auth.context.user.id,
      reason,
      ungatedUntil,
    });
    const revokeResult = await revokeAcceleratorFieldAccessGate({
      db,
      tenantId,
      fieldPath: parsedId.canonicalPath,
      portalId: parsedId.portalId,
      actorId: auth.context.user.id,
      actorType: "operator",
      reason,
    });

    if (result.row.requiredScopes.length > 0) {
      const scopeGrantAuditInsert = await db
        .from("accelerator_user_field_scope_grant_audit_events")
        .insert(result.row.requiredScopes.map((scope) => ({
          grant_id: null,
          tenant_id: tenantId,
          actor_user_id: auth.context.user.id,
          subject_user_id: auth.context.user.id,
          scope,
          event_kind: "granted",
          note: `Temporary ungate for ${result.row.canonicalPath}: ${reason}`,
        })));
      if (scopeGrantAuditInsert.error) {
        console.error("[admin-gated-fields] failed to write scope grant audit event:", scopeGrantAuditInsert.error);
        return NextResponse.json({ error: "Failed to write field scope audit log." }, { status: 500 });
      }
    }

    const auditInsert = await db
      .from("admin_audit_events")
      .insert({
        actor_user_id: auth.context.user.id,
        actor_email: auth.context.user.email?.trim().toLowerCase() ?? null,
        action: "accelerator_gated_field_ungated",
        target_tenant_id: tenantId,
        target_engagement_id: parsedId.portalId,
        reason,
        metadata_json: {
          provenanceId: result.row.provenanceId,
          canonicalPath: result.row.canonicalPath,
          requiredScopes: result.row.requiredScopes,
          gatedAt: result.row.gatedAt,
          lastValueHash: result.row.lastValueHash,
          ungatedAt: result.ungatedAt,
          ungatedUntil,
          eventId: result.eventId,
          revokedCount: revokeResult.revokedCount,
        },
      });
    if (auditInsert.error) {
      console.error("[admin-gated-fields] failed to write admin audit event:", auditInsert.error);
      return NextResponse.json({ error: "Failed to write admin audit log." }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      provenanceId: result.row.provenanceId,
      portalId: result.row.portalId,
      canonicalPath: result.row.canonicalPath,
      ungatedAt: result.ungatedAt,
      ungatedUntil,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to ungate field.";
    const status = /not found/i.test(message)
      ? 404
      : /not currently gated/i.test(message)
        ? 409
        : 500;
    if (status === 500) {
      console.error("[admin-gated-fields] failed to ungate field:", error);
    }
    return NextResponse.json({ error: message }, { status });
  }
}
