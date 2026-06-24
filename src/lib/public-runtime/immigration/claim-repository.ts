import { NextResponse, type NextRequest } from "next/server";
import { resolveImmigrationPublicAccessFromBoundary } from "@/lib/immigration/access";
import { loadPublishedImmigrationPortalRuntimeByEngagementId } from "@/lib/immigration/published-runtime";
import {
  parseImmigrationWorkspacePublishedDescriptor,
} from "@/lib/immigration/workspace/published-snapshot";
import { buildPortalPagePath } from "@/lib/portal/runtime-family";
import { getPortalServiceRoleDb, type PortalServiceRoleDb } from "@/lib/public-runtime/shared/boundary";
import { resolvePortalRouteRuntimeBoundary } from "@/lib/public-runtime/shared/boundary";
import { isNonArrayRecord } from "@/lib/shared/type-guards";
import { createClient } from "@/lib/supabase/server";
import { getDefaultAccess } from "@/types/participant";

type Params = {
  params: Promise<{ slug: string }>;
};

function deriveParticipantName(args: {
  email: string;
  existingName?: string | null;
  clientContactName?: string | null;
  userMetadata?: Record<string, unknown> | null;
}) {
  const fullName = typeof args.userMetadata?.full_name === "string" ? args.userMetadata.full_name.trim() : "";
  const name = typeof args.userMetadata?.name === "string" ? args.userMetadata.name.trim() : "";
  const existingName = args.existingName?.trim() ?? "";
  const clientContactName = args.clientContactName?.trim() ?? "";
  const emailLocalPart = args.email.split("@")[0]?.replace(/[._-]+/g, " ").trim() ?? "";

  return existingName
    || clientContactName
    || fullName
    || name
    || emailLocalPart
    || "Portal participant";
}

function normalizeEmail(value?: string | null) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim().toLowerCase()
    : null;
}

function readLegacyFounderEmailFromPublishedSnapshot(value: unknown) {
  if (!isNonArrayRecord(value)) {
    return null;
  }

  const acceleratorDataPack = isNonArrayRecord(value.acceleratorDataPack)
    ? value.acceleratorDataPack
    : null;
  const founder = isNonArrayRecord(acceleratorDataPack?.founder)
    ? acceleratorDataPack.founder
    : null;

  return normalizeEmail(typeof founder?.email === "string" ? founder.email : null);
}

async function maybeEnsureFounderTenantMembership(args: {
  db: PortalServiceRoleDb;
  tenantId: string | null;
  inviterUserId: string | null;
  userId: string;
  userEmail: string;
  founderEmail: string | null;
  joinedAt: string;
}) {
  if (!args.tenantId) return;

  if (!args.founderEmail || args.founderEmail !== normalizeEmail(args.userEmail)) {
    return;
  }

  const { data: existingMember, error: memberLookupError } = await args.db
    .from("tenant_members")
    .select("user_id")
    .eq("tenant_id", args.tenantId)
    .eq("user_id", args.userId)
    .maybeSingle();

  if (memberLookupError) {
    console.error("[founder-portal-claim] failed to check founder tenant membership", memberLookupError);
    return;
  }

  if (existingMember?.user_id) {
    return;
  }

  const { error: memberInsertError } = await args.db
    .from("tenant_members")
    .insert({
      tenant_id: args.tenantId,
      user_id: args.userId,
      role: "viewer",
      invited_by: args.inviterUserId,
      joined_at: args.joinedAt,
    });

  if (memberInsertError) {
    console.error("[founder-portal-claim] failed to add founder as tenant member", memberInsertError);
  }
}

export async function POST(request: NextRequest, props: Params) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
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

  const email = user.email?.trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ error: "Authenticated account is missing an email address" }, { status: 400 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    body = {};
  }

  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (!token) {
    return NextResponse.json({ error: "Share token is required" }, { status: 400 });
  }

  const boundaryResult = await resolvePortalRouteRuntimeBoundary({
    db,
    request,
    slug,
    token,
    expectedRuntimeFamily: "immigration",
    errorMessage: "This claim endpoint only serves immigration portals.",
    failClosedOnLookup: true,
  });
  if (!boundaryResult.ok) {
    return boundaryResult.response ?? NextResponse.json({ error: "Portal not found" }, { status: 404 });
  }

  const access = await resolveImmigrationPublicAccessFromBoundary({
    boundary: boundaryResult.boundary,
    token,
    pathname: request.nextUrl.pathname,
    expectedRuntimeFamily: "immigration",
  });
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const engagement = access.engagement;
  const now = new Date().toISOString();
  const canonicalPortalUrl = buildPortalPagePath({
    runtimeFamily: "immigration",
    slug,
  });
  const publishedRuntimeResult = await loadPublishedImmigrationPortalRuntimeByEngagementId({
    db,
    engagementId: engagement.id,
  });

  if (publishedRuntimeResult.error) {
    return NextResponse.json({ error: publishedRuntimeResult.error.message }, { status: 500 });
  }

  if (!publishedRuntimeResult.data) {
    return NextResponse.json({ error: "Portal not published" }, { status: 404 });
  }

  const immigrationWorkspaceDescriptor = parseImmigrationWorkspacePublishedDescriptor(
    publishedRuntimeResult.data.publishedSnapshot,
  );
  const founderEmail = normalizeEmail(
    immigrationWorkspaceDescriptor?.claimEmail
      ?? readLegacyFounderEmailFromPublishedSnapshot(publishedRuntimeResult.data.publishedSnapshot)
      ?? null,
  );

  const { data: directParticipant, error: directParticipantError } = await db
    .from("engagement_participants")
    .select("id, name, user_id, email, role, joined_at")
    .eq("engagement_id", engagement.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (directParticipantError) {
    return NextResponse.json({ error: directParticipantError.message || "Failed to check saved portal access" }, { status: 500 });
  }

  if (directParticipant) {
    await db
      .from("engagement_participants")
      .update({
        last_active_at: now,
        ...(directParticipant.joined_at ? {} : { joined_at: now }),
      })
      .eq("id", directParticipant.id);

    await maybeEnsureFounderTenantMembership({
      db,
      tenantId: engagement.tenant_id ?? null,
      inviterUserId: engagement.owner_id ?? null,
      userId: user.id,
      userEmail: email,
      founderEmail,
      joinedAt: now,
    });

    return NextResponse.json({
      success: true,
      alreadySaved: true,
      portalUrl: canonicalPortalUrl,
    });
  }

  const { data: emailParticipant, error: emailParticipantError } = await db
    .from("engagement_participants")
    .select("id, name, user_id, email, role, joined_at")
    .eq("engagement_id", engagement.id)
    .ilike("email", email)
    .maybeSingle();

  if (emailParticipantError) {
    return NextResponse.json({ error: emailParticipantError.message || "Failed to check participant email" }, { status: 500 });
  }

  const { data: clientContact, error: clientContactError } = engagement.client_id
    ? await db
        .from("client_contacts")
        .select("id, name")
        .eq("client_id", engagement.client_id)
        .ilike("email", email)
        .maybeSingle()
    : { data: null, error: null };

  if (clientContactError) {
    return NextResponse.json({ error: clientContactError.message || "Failed to load client contact" }, { status: 500 });
  }

  if (emailParticipant) {
    const updates: Record<string, unknown> = {
      last_active_at: now,
    };

    if (!emailParticipant.user_id) {
      updates.user_id = user.id;
    }
    if (!emailParticipant.joined_at) {
      updates.joined_at = now;
    }

    const { error: updateError } = await db
      .from("engagement_participants")
      .update(updates)
      .eq("id", emailParticipant.id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message || "Failed to save portal access" }, { status: 500 });
    }

    await maybeEnsureFounderTenantMembership({
      db,
      tenantId: engagement.tenant_id ?? null,
      inviterUserId: engagement.owner_id ?? null,
      userId: user.id,
      userEmail: email,
      founderEmail,
      joinedAt: now,
    });

    return NextResponse.json({
      success: true,
      alreadySaved: true,
      portalUrl: canonicalPortalUrl,
    });
  }

  const participantName = deriveParticipantName({
    email,
    clientContactName: clientContact?.name ?? null,
    userMetadata: user.user_metadata as Record<string, unknown> | null,
  });

  const { data: createdParticipant, error: createError } = await db
    .from("engagement_participants")
    .insert({
      engagement_id: engagement.id,
      user_id: user.id,
      client_contact_id: clientContact?.id ?? null,
      name: participantName,
      email,
      role: "client_contact",
      access: getDefaultAccess("client_contact"),
      invited_by: engagement.owner_id ?? null,
      invited_at: now,
      joined_at: now,
      last_active_at: now,
    })
    .select("id")
    .single();

  if (createError || !createdParticipant) {
    return NextResponse.json({ error: createError?.message || "Failed to save portal access" }, { status: 500 });
  }

  const { error: eventError } = await db.rpc("insert_engagement_event", {
    p_engagement_id: engagement.id,
    p_event_type: "portal_saved",
    p_payload: {
      participantId: createdParticipant.id,
      email,
      source: "share_token_claim",
    },
    p_actor_id: user.id,
    p_actor_type: "user",
  });
  if (eventError) {
    console.error("[founder-portal-claim] failed to record portal_saved event", eventError);
  }

  await maybeEnsureFounderTenantMembership({
    db,
    tenantId: engagement.tenant_id ?? null,
    inviterUserId: engagement.owner_id ?? null,
    userId: user.id,
    userEmail: email,
    founderEmail,
    joinedAt: now,
  });

  return NextResponse.json({
    success: true,
    alreadySaved: false,
    portalUrl: canonicalPortalUrl,
  });
}
