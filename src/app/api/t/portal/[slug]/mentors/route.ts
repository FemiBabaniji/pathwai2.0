import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { loadFounderPortalEditingSession } from "@/lib/accelerator/founder-portal-session";
import {
  FOUNDER_ASSIGNED_MENTOR_REQUEST_EVENT_TYPE,
  buildAssignedMentorPortalMentors,
  buildAssignedMentorRequestPayload,
  mapAssignedMentorRequestEvent,
} from "@/lib/accelerator/mentors/portal-requests";
import { loadTenantMentorRegistry } from "@/lib/accelerator/mentors";
import { getPortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { createClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ slug: string }>;
};

const mentorRequestSchema = z.object({
  mentorId: z.string().trim().min(1),
  topic: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(2000),
  token: z.string().trim().optional().nullable(),
  invite: z.string().trim().optional().nullable(),
});

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function buildRouteParams(request: NextRequest, body?: Record<string, unknown>) {
  return {
    token: readString(body?.token) ?? readString(request.nextUrl.searchParams.get("token")),
    invite: readString(body?.invite) ?? readString(request.nextUrl.searchParams.get("invite")),
    host: request.headers.get("x-forwarded-host") || request.headers.get("host"),
  };
}

async function loadAuthorizedMentorRouteState(args: {
  request: NextRequest;
  slug: string;
  body?: Record<string, unknown>;
  requireEdit?: boolean;
  requireUser?: boolean;
}) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    return { error: "Database not configured", status: 500 as const };
  }

  const supabase = await createClient(args.request.headers.get("host"));
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || (args.requireUser !== false && !user)) {
    return { error: "Authentication required", status: 401 as const };
  }

  const sessionResult = await loadFounderPortalEditingSession({
    db,
    slug: args.slug,
    user: user ?? null,
    ...buildRouteParams(args.request, args.body),
  });

  if (!sessionResult.ok) {
    return { error: sessionResult.error, status: sessionResult.status };
  }

  if (args.requireEdit !== false && !sessionResult.session.canEdit) {
    return {
      error: sessionResult.session.reason ?? "Only the portal owner account can access assigned mentors.",
      status: 403 as const,
    };
  }

  const tenantId = readString(sessionResult.session.context.portal.tenant_id);
  if (!tenantId) {
    return { error: "Portal tenant could not be resolved", status: 500 as const };
  }

  const registry = await loadTenantMentorRegistry({
    db,
    tenantId,
  });
  const assignedMentors = buildAssignedMentorPortalMentors({
    portalId: sessionResult.session.context.portal.id,
    registry,
  });

  return {
    status: 200 as const,
    db,
    registry,
    assignedMentors,
    session: sessionResult.session,
    user,
  };
}

export async function GET(request: NextRequest, { params }: Params) {
  const { slug } = await params;
  const state = await loadAuthorizedMentorRouteState({
    request,
    slug,
    requireEdit: false,
    requireUser: false,
  });

  if ("error" in state) {
    return NextResponse.json({ error: state.error }, { status: state.status });
  }

  let requests: ReturnType<typeof mapAssignedMentorRequestEvent>[] = [];
  if (state.session.canEdit) {
    const { data, error } = await state.db
      .from("engagement_events")
      .select("id, payload, created_at")
      .eq("engagement_id", state.session.context.portal.id)
      .eq("event_type", FOUNDER_ASSIGNED_MENTOR_REQUEST_EVENT_TYPE)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: error.message || "Failed to load assigned mentor requests." },
        { status: 500 },
      );
    }

    requests = Array.isArray(data)
      ? data
          .map((row) => mapAssignedMentorRequestEvent({
            id: String((row as Record<string, unknown>).id),
            payload: (row as Record<string, unknown>).payload,
            createdAt: readString((row as Record<string, unknown>).created_at),
          }))
      : [];
  }

  return NextResponse.json({
    assignedMentors: state.assignedMentors,
    requests: requests.filter((request): request is NonNullable<typeof request> => request !== null),
  });
}

export async function POST(request: NextRequest, { params }: Params) {
  const { slug } = await params;
  let body: z.infer<typeof mentorRequestSchema>;

  try {
    body = mentorRequestSchema.parse(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid mentor request payload." },
      { status: 400 },
    );
  }

  const state = await loadAuthorizedMentorRouteState({
    request,
    slug,
    body: body as Record<string, unknown>,
    requireEdit: true,
    requireUser: true,
  });

  if ("error" in state) {
    return NextResponse.json({ error: state.error }, { status: state.status });
  }
  if (!state.user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const mentor = state.registry.mentors.find((entry) => entry.id === body.mentorId) ?? null;
  const isAssignedMentor = state.assignedMentors.some((entry) => entry.mentorId === body.mentorId);

  if (!mentor || !isAssignedMentor) {
    return NextResponse.json(
      { error: "That mentor is not assigned to this portal." },
      { status: 404 },
    );
  }

  const createdAt = new Date().toISOString();
  const founderName = state.session.profile?.founderName ?? null;
  const startupName = state.session.profile?.startupName ?? state.session.context.portal.name ?? null;
  const payload = buildAssignedMentorRequestPayload({
    mentor,
    topic: body.topic,
    message: body.message,
    founderName,
    startupName,
    createdAt,
  });

  const { data: eventId, error } = await state.db.rpc("insert_engagement_event", {
    p_engagement_id: state.session.context.portal.id,
    p_event_type: FOUNDER_ASSIGNED_MENTOR_REQUEST_EVENT_TYPE,
    p_payload: payload,
    p_actor_id: state.user.id,
    p_actor_type: "user",
  });

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to submit assigned mentor request." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    request: {
      id: typeof eventId === "string" && eventId.trim().length > 0 ? eventId : crypto.randomUUID(),
      mentorId: mentor.id,
      mentorName: mentor.name,
      topic: body.topic,
      message: body.message,
      status: "requested" as const,
      createdAt,
      founderName,
      startupName,
    },
  }, { status: 201 });
}
