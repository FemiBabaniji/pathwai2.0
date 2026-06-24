import { NextResponse, type NextRequest } from "next/server";
import { recordImmigrationWorkspaceBookingAction } from "@/lib/immigration/workspace/write-service";
import { getPortalServiceRoleDb } from "@/lib/public-runtime/shared/boundary";
import { createClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ slug: string }>;
};

type BookingStatus =
  | "confirmed"
  | "reschedule_requested";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readBookingStatus(value: unknown): BookingStatus | null {
  return value === "confirmed" || value === "reschedule_requested"
    ? value
    : null;
}

export async function POST(request: NextRequest, { params }: Params) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const { slug } = await params;
  const supabase = await createClient(request.headers.get("host"));
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = readRecord(await request.json()) ?? {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const status = readBookingStatus(body.status);
  if (!status) {
    return NextResponse.json({ error: "status must be confirmed or reschedule_requested" }, { status: 400 });
  }

  const appointmentId = readString(body.appointmentId);
  const requestId = readString(body.requestId);
  if (!appointmentId && !requestId) {
    return NextResponse.json({ error: "appointmentId or requestId is required" }, { status: 400 });
  }

  const result = await recordImmigrationWorkspaceBookingAction({
    db,
    request,
    slug,
    user,
    appointmentId,
    requestId,
    status,
    startsAt: readString(body.startsAt),
    locationLabel: readString(body.locationLabel),
    hostName: readString(body.hostName),
    bookingUrl: readString(body.bookingUrl),
    token: readString(body.token) ?? readString(request.nextUrl.searchParams.get("token")),
    invite: readString(body.invite) ?? readString(request.nextUrl.searchParams.get("invite")),
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    success: true,
    appointmentId: result.result.appointmentId,
    requestId: result.result.requestId,
    status: result.result.status,
    scheduledAt: result.result.scheduledAt,
    portal: {
      id: "immigration-workspace",
      portalState: result.result.portalState,
    },
  });
}
