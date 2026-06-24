import { type FounderEditableWidgetId, type FounderProfileDraft } from "@/lib/immigration/founder-profile-draft";
import { loadFounderPortalEditingSession } from "@/lib/immigration/founder-portal-session";
import { dispatchFounderProfileMutation } from "@/lib/immigration/portfolio";
import { getPortalServiceRoleDb } from "@/lib/public-runtime/shared/boundary";

export type ImmigrationFounderProfileSessionResult = Awaited<ReturnType<typeof loadFounderPortalEditingSession>>;
export type ImmigrationFounderProfileMutationResult = Awaited<ReturnType<typeof dispatchFounderProfileMutation>>;

export async function loadImmigrationFounderProfileEditingSession(args: Omit<Parameters<typeof loadFounderPortalEditingSession>[0], "db">) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    return {
      ok: false,
      status: 500,
      error: "Database not configured",
    } satisfies Extract<ImmigrationFounderProfileSessionResult, { ok: false }>;
  }

  return loadFounderPortalEditingSession({
    db,
    ...args,
  });
}

export async function dispatchImmigrationFounderProfileMutationWithRepository(args: Omit<Parameters<typeof dispatchFounderProfileMutation>[0], "db">) {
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
