import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  requireAcceleratorWriteRequestRole,
  requireAcceleratorWriteSlugRequestRole,
} from "@/lib/accelerator/access";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import {
  createAcceleratorMentor,
  loadTenantMentorRegistry,
} from "@/lib/accelerator/mentors";
import { sendAcceleratorMentorInvitationEmail } from "@/lib/accelerator/mentors/notifications";
import { getDemoAdminClient } from "@/lib/supabase/admin";

const mentorSchema = z.object({
  tenantSlug: z.string().trim().min(1).optional(),
  name: z.string().trim().min(1),
  headline: z.string().trim().optional().nullable(),
  email: z.string().trim().optional().nullable(),
  linkedinUrl: z.string().trim().optional().nullable(),
  industries: z.array(z.string()).optional(),
  expertise: z.array(z.string()).optional(),
  strengths: z.array(z.string()).optional(),
  topics: z.array(z.string()).optional(),
  compatibleStages: z.array(z.string()).optional(),
  availability: z.enum(["available", "limited", "paused"]).optional(),
  capacity: z.number().int().min(0).optional().nullable(),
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

    return NextResponse.json(registry);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load mentor registry." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  let body: z.infer<typeof mentorSchema>;
  try {
    body = mentorSchema.parse(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid mentor payload." },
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
    const mentor = await createAcceleratorMentor({
      db,
      tenantId: auth.context.tenant.id,
      actorUserId: auth.context.user.id,
      input: body,
    });

    if (mentor.email) {
      try {
        const settings = await loadAcceleratorAdminSettingsForTenant({
          db,
          tenantId: auth.context.tenant.id,
          tenantName: auth.context.tenant.name ?? auth.context.tenant.slug ?? auth.context.tenant.id,
        });

        if (settings.notifications.mentorInvitationEmails) {
          const sendResult = await sendAcceleratorMentorInvitationEmail({
            tenantId: auth.context.tenant.id,
            programName: settings.programName,
            cohortLabel: settings.cohortLabel,
            mentorName: mentor.name,
            mentorEmail: mentor.email,
          });

          if (!sendResult.success) {
            console.error("[accelerator-mentors] mentor invitation email failed:", {
              mentorId: mentor.id,
              mentorEmail: mentor.email,
              error: sendResult.error,
            });
          }
        }
      } catch (error) {
        console.error("[accelerator-mentors] mentor invitation email dispatch failed:", error);
      }
    }

    return NextResponse.json({ mentor }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create mentor." },
      { status: 500 },
    );
  }
}
