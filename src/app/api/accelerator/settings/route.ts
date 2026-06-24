import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorSettingsRequestRole } from "@/lib/accelerator/access";
import {
  applyAcceleratorAdminIntakeToSettings,
  buildAcceleratorAdminIntakeValues,
  clearAcceleratorAdminOnboardingTenantDraft,
  readAcceleratorAdminSettings,
  normalizeAcceleratorAdminSettings,
  validateAcceleratorAdminIntake,
  writeAcceleratorAdminOnboardingTenantDraft,
  writeAcceleratorAdminOnboardingUserDraft,
  writeAcceleratorAdminSettings,
  writeAcceleratorAdminUserProfile,
} from "@/lib/accelerator/admin-settings";
import { loadOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace/load";
import { buildAcceleratorOnboardingSetupSnapshot } from "@/lib/accelerator/operator-workspace/selectors";
import { revalidateAcceleratorTenantShellCaches } from "@/lib/server/next-data-cache";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type TenantSettingsRow = {
  name?: string | null;
  settings?: unknown;
};

type OnboardingProgressRow = {
  metadata?: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function mergeIntakeValues(
  current: ReturnType<typeof buildAcceleratorAdminIntakeValues>["values"],
  patch: Record<string, unknown>,
) {
  return {
    fullName: typeof patch.fullName === "string" ? patch.fullName : current.fullName,
    phone: typeof patch.phone === "string" ? patch.phone : current.phone,
    programName: typeof patch.programName === "string" ? patch.programName : current.programName,
    cohortLabel: typeof patch.cohortLabel === "string" ? patch.cohortLabel : current.cohortLabel,
    reviewBeforePublish:
      typeof patch.reviewBeforePublish === "boolean" ? patch.reviewBeforePublish : current.reviewBeforePublish,
    autoAssignNewMembers:
      typeof patch.autoAssignNewMembers === "boolean" ? patch.autoAssignNewMembers : current.autoAssignNewMembers,
  };
}

async function ensureOnboardingProgress(db: ReturnType<typeof getDemoAdminClient>, tenantId: string) {
  const { data, error } = await db!.rpc("tenant_onboarding_ensure_progress", {
    p_tenant_id: tenantId,
  });

  if (error) {
    throw new Error(error.message || "Failed to initialize onboarding progress");
  }

  const row = Array.isArray(data) ? data[0] : data;
  return (row ?? {}) as OnboardingProgressRow;
}

async function updateOnboardingMetadata(db: ReturnType<typeof getDemoAdminClient>, tenantId: string, metadata: unknown) {
  const { data, error } = await db!
    .from("tenant_onboarding_progress")
    .update({ metadata })
    .eq("tenant_id", tenantId)
    .select("metadata")
    .single();

  if (error) {
    throw new Error(error.message || "Failed to save onboarding draft");
  }

  return (data ?? {}) as OnboardingProgressRow;
}

export async function GET(request: NextRequest) {
  const auth = await requireAcceleratorSettingsRequestRole(request);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const [{ data, error }, progressRow, snapshot] = await Promise.all([
    db
      .from("tenants")
      .select("name, settings")
      .eq("id", auth.context.tenant.id)
      .maybeSingle(),
    ensureOnboardingProgress(db, auth.context.tenant.id),
    loadOperatorWorkspaceSnapshot({
      db,
      tenantId: auth.context.tenant.id,
      tenantRole: auth.context.tenantRole,
      includeAllScopes: auth.context.isPlatformAdmin,
    }),
  ]);

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to load settings." }, { status: 500 });
  }

  const tenantName = (data as TenantSettingsRow | null)?.name ?? auth.context.tenant.name;
  const tenantSettings = (data as TenantSettingsRow | null)?.settings;
  const intake = buildAcceleratorAdminIntakeValues({
    onboardingMetadata: progressRow.metadata,
    tenantName,
    tenantSettings,
    userEmail: auth.context.user.email ?? null,
    userMetadata: auth.context.user.user_metadata,
  });

  const row = (data ?? null) as TenantSettingsRow | null;
  return NextResponse.json({
    intake: {
      completedAt: intake.completedAt,
      email: auth.context.user.email ?? null,
      values: intake.values,
    },
    setup: buildAcceleratorOnboardingSetupSnapshot({
      founderDetails: snapshot.founderDetails,
      mentorAssignments: snapshot.mentorAssignments,
      mentors: snapshot.mentors,
      records: snapshot.records,
    }),
    settings: readAcceleratorAdminSettings(row?.settings, tenantName),
  });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAcceleratorSettingsRequestRole(request);
  if (!auth.success) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const { data: existingRow, error: existingError } = await db
    .from("tenants")
    .select("name, settings")
    .eq("id", auth.context.tenant.id)
    .maybeSingle();

  if (existingError) {
    return NextResponse.json(
      { error: existingError.message || "Failed to load current tenant settings." },
      { status: 500 },
    );
  }

  const current = (existingRow ?? null) as TenantSettingsRow | null;
  const tenantName = current?.name ?? auth.context.tenant.name;
  const progressRow = await ensureOnboardingProgress(db, auth.context.tenant.id);
  const currentIntake = buildAcceleratorAdminIntakeValues({
    onboardingMetadata: progressRow.metadata,
    tenantName,
    tenantSettings: current?.settings,
    userEmail: auth.context.user.email ?? null,
    userMetadata: auth.context.user.user_metadata,
  });

  if (isRecord(body.onboardingIntakeDraft)) {
    const mergedValues = mergeIntakeValues(currentIntake.values, body.onboardingIntakeDraft);
    const nextUserMetadata = writeAcceleratorAdminOnboardingUserDraft(auth.context.user.user_metadata, {
      fullName: mergedValues.fullName,
      phone: mergedValues.phone,
    });
    const nextOnboardingMetadata = writeAcceleratorAdminOnboardingTenantDraft(progressRow.metadata, {
      programName: mergedValues.programName,
      cohortLabel: mergedValues.cohortLabel,
      reviewBeforePublish: mergedValues.reviewBeforePublish,
      autoAssignNewMembers: mergedValues.autoAssignNewMembers,
    });

    const userUpdate = await db.auth.admin.updateUserById(auth.context.user.id, {
      user_metadata: nextUserMetadata,
    });

    if (userUpdate.error) {
      return NextResponse.json({ error: userUpdate.error.message || "Failed to save profile draft." }, { status: 500 });
    }

    const nextProgressRow = await updateOnboardingMetadata(db, auth.context.tenant.id, nextOnboardingMetadata);

    return NextResponse.json({
      intake: {
        ...buildAcceleratorAdminIntakeValues({
          onboardingMetadata: nextProgressRow.metadata,
          tenantName,
          tenantSettings: current?.settings,
          userEmail: auth.context.user.email ?? null,
          userMetadata: nextUserMetadata,
        }),
        email: auth.context.user.email ?? null,
      },
      settings: readAcceleratorAdminSettings(current?.settings, tenantName),
    });
  }

  if (isRecord(body.onboardingIntake)) {
    const nextValues = mergeIntakeValues(currentIntake.values, body.onboardingIntake);
    const errors = validateAcceleratorAdminIntake(nextValues);

    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        {
          error: Object.values(errors)[0] ?? "Please correct the highlighted fields.",
          errors,
        },
        { status: 400 },
      );
    }

    const completedAt = new Date().toISOString();
    const nextSettings = applyAcceleratorAdminIntakeToSettings({
      completedAt,
      tenantName,
      tenantSettings: current?.settings,
      values: {
        programName: nextValues.programName,
        cohortLabel: nextValues.cohortLabel,
        reviewBeforePublish: nextValues.reviewBeforePublish,
        autoAssignNewMembers: nextValues.autoAssignNewMembers,
      },
    });
    const mergedTenantSettings = writeAcceleratorAdminSettings(current?.settings, nextSettings);
    const nextUserMetadata = writeAcceleratorAdminUserProfile(auth.context.user.user_metadata, {
      fullName: nextValues.fullName,
      phone: nextValues.phone,
    });
    const nextOnboardingMetadata = clearAcceleratorAdminOnboardingTenantDraft(progressRow.metadata);

    const userUpdate = await db.auth.admin.updateUserById(auth.context.user.id, {
      user_metadata: nextUserMetadata,
    });

    if (userUpdate.error) {
      return NextResponse.json({ error: userUpdate.error.message || "Failed to save admin profile." }, { status: 500 });
    }

    const { data: tenantData, error: tenantError } = await db
      .from("tenants")
      .update({
        settings: mergedTenantSettings,
      })
      .eq("id", auth.context.tenant.id)
      .select("name, settings")
      .single();

    if (tenantError) {
      return NextResponse.json({ error: tenantError.message || "Failed to save settings." }, { status: 500 });
    }

    revalidateAcceleratorTenantShellCaches(auth.context.tenant.id);

    const nextProgressRow = await updateOnboardingMetadata(db, auth.context.tenant.id, nextOnboardingMetadata);
    const nextTenantRow = tenantData as TenantSettingsRow;
    return NextResponse.json({
      intake: {
        ...buildAcceleratorAdminIntakeValues({
          onboardingMetadata: nextProgressRow.metadata,
          tenantName: nextTenantRow.name ?? tenantName,
          tenantSettings: nextTenantRow.settings,
          userEmail: auth.context.user.email ?? null,
          userMetadata: nextUserMetadata,
        }),
        email: auth.context.user.email ?? null,
      },
      settings: readAcceleratorAdminSettings(nextTenantRow.settings, nextTenantRow.name ?? tenantName),
    });
  }

  const nextSettings = normalizeAcceleratorAdminSettings(
    body.settings,
    tenantName,
  );
  const mergedTenantSettings = writeAcceleratorAdminSettings(current?.settings, nextSettings);

  const { data, error } = await db
    .from("tenants")
    .update({
      settings: mergedTenantSettings,
    })
    .eq("id", auth.context.tenant.id)
    .select("name, settings")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to save settings." }, { status: 500 });
  }

  revalidateAcceleratorTenantShellCaches(auth.context.tenant.id);

  const row = data as TenantSettingsRow;
  return NextResponse.json({
    intake: {
      ...buildAcceleratorAdminIntakeValues({
        onboardingMetadata: progressRow.metadata,
        tenantName: row.name ?? tenantName,
        tenantSettings: row.settings,
        userEmail: auth.context.user.email ?? null,
        userMetadata: auth.context.user.user_metadata,
      }),
      email: auth.context.user.email ?? null,
    },
    settings: readAcceleratorAdminSettings(row.settings, row.name ?? auth.context.tenant.name),
  });
}
