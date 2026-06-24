import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAcceleratorWriteRequestRole, requireAcceleratorWriteSlugRequestRole } from "@/lib/accelerator/access";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import { deleteAcceleratorMentorAssignment, ensureAcceleratorMentorWorkspaceAccess, loadAcceleratorMentorWorkspaceAccessSummaries, loadTenantMentorRegistry, upsertAcceleratorMentorAssignment } from "@/lib/accelerator/mentors";
import { sendAcceleratorMentorAssignmentEmail } from "@/lib/accelerator/mentors/notifications";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import { getCanonicalAppOrigin } from "@/lib/tenant/url";
import { getDemoAdminClient } from "@/lib/supabase/admin";

const assignmentSchema = z.object({
  tenantSlug: z.string().trim().min(1).optional(),
  mentorId: z.string().trim().min(1),
  portalId: z.string().trim().min(1),
  notes: z.string().trim().optional().nullable(),
});

async function authorizeMentorRequest(request: NextRequest, tenantSlug?: string | null) {
  if (tenantSlug && tenantSlug.trim().length > 0) {
    return requireAcceleratorWriteSlugRequestRole(request, tenantSlug.trim());
  }

  return requireAcceleratorWriteRequestRole(request);
}

export async function GET(request: NextRequest) {
  const tenantSlug = request.nextUrl.searchParams.get("tenantSlug");
  const auth = await authorizeMentorRequest(request, tenantSlug);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  try {
    const registry = await loadTenantMentorRegistry({
      db,
      tenantId: auth.context.tenant.id,
    });

    return NextResponse.json({ assignments: registry.assignments });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load mentor assignments." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  let body: z.infer<typeof assignmentSchema>;
  try {
    body = assignmentSchema.parse(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid mentor assignment payload." },
      { status: 400 },
    );
  }

  const auth = await authorizeMentorRequest(request, body.tenantSlug);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  try {
    const settings = await loadAcceleratorAdminSettingsForTenant({
      db,
      tenantId: auth.context.tenant.id,
      tenantName: auth.context.tenant.name ?? auth.context.tenant.slug ?? auth.context.tenant.id,
    });

    let shouldSendAssignmentNotification = false;
    let mentorEmail: string | null = null;
    let mentorName = "Mentor";
    let registry = null as Awaited<ReturnType<typeof loadTenantMentorRegistry>> | null;

    if (settings.notifications.assignmentNotifications) {
      try {
        registry = await loadTenantMentorRegistry({
          db,
          tenantId: auth.context.tenant.id,
        });

        shouldSendAssignmentNotification = !registry.assignments.some((assignment) => (
          assignment.mentorId === body.mentorId
          && assignment.portalId === body.portalId
        ));

        const mentor = registry.mentors.find((entry) => entry.id === body.mentorId) ?? null;
        mentorEmail = mentor?.email ?? null;
        mentorName = mentor?.name ?? mentorName;
      } catch (error) {
        console.error("[accelerator-mentors] failed to prepare assignment notification context:", error);
      }
    }

    const assignment = await upsertAcceleratorMentorAssignment({
      db,
      tenantId: auth.context.tenant.id,
      mentorId: body.mentorId,
      portalId: body.portalId,
      actorUserId: auth.context.user.id,
      notes: body.notes,
    });

    if (settings.notifications.assignmentNotifications && shouldSendAssignmentNotification && mentorEmail) {
      try {
        const index = await loadTenantPortfolioIndex({
          db,
          tenantId: auth.context.tenant.id,
        });
        const founderRecord = index?.records.find((record) => record.portalId === body.portalId) ?? null;

        const sendResult = await sendAcceleratorMentorAssignmentEmail({
          tenantId: auth.context.tenant.id,
          programName: settings.programName,
          cohortLabel: settings.cohortLabel,
          mentorName,
          mentorEmail,
          founderName: founderRecord?.founderName ?? null,
          startupName: founderRecord?.startupName ?? "a founder company in the program",
        });

        if (!sendResult.success) {
          console.error("[accelerator-mentors] mentor assignment notification failed:", {
            assignmentId: assignment.id,
            mentorId: body.mentorId,
            mentorEmail,
            error: sendResult.error,
          });
        }
      } catch (error) {
        console.error("[accelerator-mentors] mentor assignment notification dispatch failed:", error);
      }
    }

    let mentorAccess = null;
    let mentorAccessError: string | null = null;
    try {
      const registryForAccess = registry ?? await loadTenantMentorRegistry({
        db,
        tenantId: auth.context.tenant.id,
      });
      const mentor = registryForAccess.mentors.find((entry) => entry.id === body.mentorId) ?? null;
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
          registry: registryForAccess,
        });
      }
    } catch (error) {
      mentorAccessError = error instanceof Error ? error.message : "Failed to prepare mentor workspace access.";
      console.error("[accelerator-mentors] mentor workspace access sync failed:", {
        mentorId: body.mentorId,
        portalId: body.portalId,
        error: mentorAccessError,
      });
    }

    return NextResponse.json({
      assignment,
      mentorAccess,
      mentorAccessError,
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save mentor assignment." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  let body: z.infer<typeof assignmentSchema>;
  try {
    body = assignmentSchema.parse(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid mentor assignment payload." },
      { status: 400 },
    );
  }

  const auth = await authorizeMentorRequest(request, body.tenantSlug);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  try {
    await deleteAcceleratorMentorAssignment({
      db,
      tenantId: auth.context.tenant.id,
      mentorId: body.mentorId,
      portalId: body.portalId,
    });

    let mentorAccess = null;
    let mentorAccessError: string | null = null;
    try {
      const registry = await loadTenantMentorRegistry({
        db,
        tenantId: auth.context.tenant.id,
      });
      const summaries = await loadAcceleratorMentorWorkspaceAccessSummaries({
        db,
        tenantId: auth.context.tenant.id,
        registry,
      });
      mentorAccess = summaries.find((entry) => entry.mentorId === body.mentorId) ?? null;
    } catch (error) {
      mentorAccessError = error instanceof Error ? error.message : "Failed to refresh mentor workspace access.";
      console.error("[accelerator-mentors] mentor workspace access refresh failed after delete:", {
        mentorId: body.mentorId,
        portalId: body.portalId,
        error: mentorAccessError,
      });
    }

    return NextResponse.json({ ok: true, mentorAccess, mentorAccessError });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to remove mentor assignment." },
      { status: 500 },
    );
  }
}
