import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  requireAcceleratorWriteRequestRole,
  requireAcceleratorWriteSlugRequestRole,
} from "@/lib/accelerator/access";
import {
  deleteAcceleratorMentor,
  updateAcceleratorMentor,
} from "@/lib/accelerator/mentors";
import { getDemoAdminClient } from "@/lib/supabase/admin";

const mentorUpdateSchema = z.object({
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

const tenantSlugBodySchema = z.object({
  tenantSlug: z.string().trim().min(1).optional(),
});

async function authorizeMentorRequest(request: NextRequest, tenantSlug?: string | null) {
  if (tenantSlug && tenantSlug.trim().length > 0) {
    return requireAcceleratorWriteSlugRequestRole(request, tenantSlug.trim());
  }

  return requireAcceleratorWriteRequestRole(request);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ mentorId: string }> },
) {
  const { mentorId } = await params;
  let body: z.infer<typeof mentorUpdateSchema>;
  try {
    body = mentorUpdateSchema.parse(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid mentor update payload." },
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
    const mentor = await updateAcceleratorMentor({
      db,
      tenantId: auth.context.tenant.id,
      mentorId,
      actorUserId: auth.context.user.id,
      input: body,
    });

    return NextResponse.json({ mentor });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update mentor." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ mentorId: string }> },
) {
  const { mentorId } = await params;
  let tenantSlug: string | undefined;
  try {
    const body = await request.json().catch(() => null);
    if (body) {
      tenantSlug = tenantSlugBodySchema.parse(body).tenantSlug;
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid delete payload." },
      { status: 400 },
    );
  }

  const auth = await authorizeMentorRequest(request, tenantSlug);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  try {
    await deleteAcceleratorMentor({
      db,
      tenantId: auth.context.tenant.id,
      mentorId,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete mentor." },
      { status: 500 },
    );
  }
}
