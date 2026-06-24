import { type FounderEditableWidgetId, type FounderProfileDraft } from "@/lib/immigration/founder-profile-draft";
import { loadImmigrationPortalEditingSession } from "@/lib/immigration/portal-editing-session";
import { dispatchFounderProfileMutation } from "@/lib/immigration/portfolio";
import { getPortalServiceRoleDb } from "@/lib/public-runtime/shared/boundary";

export type ImmigrationProfileSessionResult = Awaited<ReturnType<typeof loadImmigrationPortalEditingSession>>;
export type ImmigrationProfileMutationResult = Awaited<ReturnType<typeof dispatchFounderProfileMutation>>;

export async function loadImmigrationProfileEditingSession(args: Omit<Parameters<typeof loadImmigrationPortalEditingSession>[0], "db">) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    return {
      ok: false,
      status: 500,
      error: "Database not configured",
    } satisfies Extract<ImmigrationProfileSessionResult, { ok: false }>;
  }

  return loadImmigrationPortalEditingSession({
    db,
    ...args,
  });
}

export async function dispatchImmigrationProfileMutationWithRepository(args: Omit<Parameters<typeof dispatchFounderProfileMutation>[0], "db">) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    throw new Error("Database not configured");
  }

  return dispatchFounderProfileMutation({
    db,
    ...args,
  });
}

export type { FounderEditableWidgetId, FounderProfileDraft };
