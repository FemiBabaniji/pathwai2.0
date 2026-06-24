import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorWriteRequestRole } from "@/lib/accelerator/access";
import {
  ensureAcceleratorMentorWorkspaceAccess,
  loadTenantMentorRegistry,
} from "@/lib/accelerator/mentors";
import { resolveAcceleratorMentorAssignmentRecommendation } from "@/lib/accelerator/mentor-recommendations";
import { getCanonicalAppOrigin } from "@/lib/tenant/url";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type Params = {
  params: Promise<{ recommendationId: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readAction(value: unknown) {
  switch (value) {
    case "accept":
    case "dismiss":
      return value;
    default:
      return null;
  }
}

function isPrivilegedOperator(role: string) {
  return role === "owner" || role === "admin";
}

export async function POST(request: NextRequest, { params }: Params) {
  const auth = await requireAcceleratorWriteRequestRole(request);
  if (!auth.success) return auth.response;

  if (!isPrivilegedOperator(auth.context.tenantRole)) {
    return NextResponse.json(
      { error: "Only owner or admin operators can resolve mentor assignment recommendations." },
      { status: 403 },
    );
  }

  const { recommendationId } = await params;
  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const action = readAction(body.action);
  if (!action) {
    return NextResponse.json({ error: "action must be accept or dismiss." }, { status: 400 });
  }

  try {
    const recommendation = await resolveAcceleratorMentorAssignmentRecommendation({
      db,
      tenantId: auth.context.tenant.id,
      recommendationId,
      actorUserId: auth.context.user.id,
      action,
      mentorId: readString(body.mentorId),
      note: readString(body.note),
    });
    if (!recommendation) {
      throw new Error("Mentor assignment recommendation could not be resolved.");
    }

    await db.rpc("insert_engagement_event", {
      p_engagement_id: recommendation.portalId,
      p_event_type: action === "accept"
        ? "accelerator_mentor_assignment_recommendation_accepted"
        : "accelerator_mentor_assignment_recommendation_dismissed",
      p_payload: {
        recommendationId: recommendation.id,
        status: recommendation.status,
        acceptedMentorId: recommendation.acceptedMentorId,
        assignmentId: recommendation.assignmentId,
      },
      p_actor_id: auth.context.user.id,
      p_actor_type: "user",
    });

    let mentorAccess = null;
    let mentorAccessError: string | null = null;
    if (action === "accept" && recommendation.acceptedMentorId) {
      try {
        const registry = await loadTenantMentorRegistry({
          db,
          tenantId: auth.context.tenant.id,
        });
        const mentor = registry.mentors.find((entry) => entry.id === recommendation.acceptedMentorId) ?? null;
        const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
        const acceptUrlBase = getCanonicalAppOrigin(host)
          || process.env.NEXT_PUBLIC_APP_URL
          || `${request.nextUrl.protocol}//${request.nextUrl.host}`;

        if (mentor) {
          mentorAccess = await ensureAcceleratorMentorWorkspaceAccess({
            db,
            tenantId: auth.context.tenant.id,
            tenantName: auth.context.tenant.name ?? auth.context.tenant.slug ?? auth.context.tenant.id,
            acceptUrlBase,
            invitedByUserId: auth.context.user.id,
            inviterEmail: auth.context.user.email ?? null,
            mentor,
            registry,
          });
        }
      } catch (error) {
        mentorAccessError = error instanceof Error ? error.message : "Failed to prepare mentor workspace access.";
        console.error("[accelerator-mentor-recommendations] mentor workspace access sync failed:", {
          recommendationId,
          mentorId: recommendation.acceptedMentorId,
          portalId: recommendation.portalId,
          error: mentorAccessError,
        });
      }
    }

    return NextResponse.json({
      recommendation,
      mentorAccess,
      mentorAccessError,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to resolve mentor assignment recommendation." },
      { status: 500 },
    );
  }
}
