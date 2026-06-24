import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorWriteRequestRole } from "@/lib/accelerator/access";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import { requestTenantIndexRefresh } from "@/lib/accelerator/background-jobs/request-tenant-index-refresh";
import {
  buildFounderPortalReadyState,
  recordFounderPortalReadyEvents,
} from "@/lib/accelerator/intake/founder-portal-ready";
import {
  upsertAcceleratorPortalIntakeReview,
  type AcceleratorPortalIntakeReviewStatus,
} from "@/lib/accelerator/intake-review";
import { prepareAcceleratorMentorAssignmentRecommendation } from "@/lib/accelerator/mentor-recommendations";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import { loadTenantMentorRegistry } from "@/lib/accelerator/mentors";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { buildPortalUrl } from "@/lib/tenant/crud";

type Params = {
  params: Promise<{ portalId: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readAction(value: unknown): AcceleratorPortalIntakeReviewStatus | "reopen" | null {
  switch (value) {
    case "approved":
    case "needs_changes":
    case "rejected":
    case "reopen":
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
      { error: "Only owner or admin operators can update intake review decisions." },
      { status: 403 },
    );
  }

  const { portalId } = await params;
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
  const note = readString(body.note);
  if (!action) {
    return NextResponse.json(
      { error: "action must be approved, needs_changes, rejected, or reopen." },
      { status: 400 },
    );
  }

  const { data: portal, error: portalError } = await db
    .from("engagements")
    .select("id, slug, name, share_token, portal_state, portal_state_gated")
    .eq("tenant_id", auth.context.tenant.id)
    .eq("id", portalId)
    .maybeSingle();

  if (portalError || !portal) {
    return NextResponse.json({ error: portalError?.message || "Founder portal not found." }, { status: 404 });
  }

  const settings = await loadAcceleratorAdminSettingsForTenant({
    db,
    tenantId: auth.context.tenant.id,
    tenantName: auth.context.tenant.name,
  });

  const status: AcceleratorPortalIntakeReviewStatus = action === "reopen" ? "pending" : action;
  const review = await upsertAcceleratorPortalIntakeReview({
    db,
    tenantId: auth.context.tenant.id,
    portalId,
    status,
    actorUserId: auth.context.user.id,
    reviewNote: note,
    sourceKind: "operator_review",
    metadata: {
      startupName: readString((portal as Record<string, unknown>).name),
      requestedAction: action,
    },
  });

  const snapshot = parseAcceleratorPublishedSnapshot(loadPortalStateForViewer({
    portalState: (portal as Record<string, unknown>).portal_state,
    portalStateGated: (portal as Record<string, unknown>).portal_state_gated,
    viewer: {
      actorClass: "operator_owner",
    },
  }));
  const founderName = snapshot?.acceleratorDataPack.founder.name ?? null;
  const founderEmail = snapshot?.acceleratorDataPack.founder.email ?? null;
  const startupName = snapshot?.acceleratorDataPack.startup.name
    ?? readString((portal as Record<string, unknown>).name)
    ?? "Startup";

  const eventType = action === "approved"
    ? "accelerator_founder_intake_review_approved"
    : action === "needs_changes"
      ? "accelerator_founder_intake_review_needs_changes"
      : action === "rejected"
        ? "accelerator_founder_intake_review_rejected"
        : "accelerator_founder_intake_review_requested";
  await db.rpc("insert_engagement_event", {
    p_engagement_id: portalId,
    p_event_type: eventType,
    p_payload: {
      status: review.status,
      note,
      founderName,
      founderEmail,
      startupName,
    },
    p_actor_id: auth.context.user.id,
    p_actor_type: "user",
  });

  let mentorRecommendation = null;
  if (action === "approved") {
    const portalUrl = buildPortalUrl(
      auth.context.tenant.hostname,
      readString((portal as Record<string, unknown>).slug) ?? startupName,
      readString((portal as Record<string, unknown>).share_token),
      null,
    );
    const portalReady = buildFounderPortalReadyState({
      founderName,
      founderEmail,
      startupName,
      portalUrl,
      portalSlug: readString((portal as Record<string, unknown>).slug),
      portalToken: readString((portal as Record<string, unknown>).share_token),
      source: "accelerator_intake",
      status: founderEmail ? "notification_requested" : "not_requested",
    });
    await recordFounderPortalReadyEvents({
      db,
      portalId,
      actorId: auth.context.user.id,
      actorType: "user",
      founderName,
      founderEmail,
      startupName,
      mode: "updated",
      portalReady,
    });

    if (settings.automation.autoAssignNewMembers) {
      const [index, registry] = await Promise.all([
        loadTenantPortfolioIndex({
          db,
          tenantId: auth.context.tenant.id,
        }),
        loadTenantMentorRegistry({
          db,
          tenantId: auth.context.tenant.id,
        }),
      ]);
      mentorRecommendation = await prepareAcceleratorMentorAssignmentRecommendation({
        db,
        tenantId: auth.context.tenant.id,
        portalId,
        actorUserId: auth.context.user.id,
        settings,
        index,
        mentors: registry.mentors,
        assignments: registry.assignments,
        source: "intake_review",
        rationale: "Top mentor candidates prepared after intake approval.",
      });
      if (mentorRecommendation) {
        await db.rpc("insert_engagement_event", {
          p_engagement_id: portalId,
          p_event_type: "accelerator_mentor_assignment_recommendation_created",
          p_payload: {
            recommendationId: mentorRecommendation.id,
            candidateCount: mentorRecommendation.recommendedMentors.length,
            mentorIds: mentorRecommendation.recommendedMentors.map((candidate) => candidate.mentorId),
          },
          p_actor_id: auth.context.user.id,
          p_actor_type: "user",
        });
      }
    }
  }

  await requestTenantIndexRefresh({
    db,
    tenantId: auth.context.tenant.id,
    portalId,
    reason: `accelerator_founder_intake_review_${review.status}`,
    triggerEventType: eventType,
    idempotencyKey: `accelerator.tenant-index.refresh:${portalId}:intake-review:${review.status}:${review.updatedAt ?? new Date().toISOString()}`,
  });

  return NextResponse.json({
    review,
    mentorRecommendation,
  });
}
