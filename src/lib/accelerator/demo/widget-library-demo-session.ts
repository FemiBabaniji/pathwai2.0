import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";
import { mergeAcceleratorDataPack } from "@/lib/accelerator/packet/build-packet";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import {
  buildSessionToken,
  buildWidgetLibraryDemoInteractionSummary,
  ensureDemoAssetBucket,
  mapWidgetLibraryDemoSession,
  readSessionCookieValue,
  type WidgetLibraryDemoInteractionRow,
  type WidgetLibraryDemoSessionRow,
  SESSION_SLUG,
  writeSessionCookieValue,
} from "@/lib/accelerator/demo/widget-library-demo-session-helpers";
export type { WidgetLibraryDemoSession } from "@/lib/accelerator/demo/widget-library-demo-session-helpers";

export async function loadOrCreateWidgetLibraryDemoSession() {
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured");
  }

  const existingToken = await readSessionCookieValue();
  if (existingToken) {
    const { data } = await db
      .from("widget_library_demo_sessions")
      .select("id, slug, token, packet, updated_at, created_at, last_interaction_at")
      .eq("token", existingToken)
      .maybeSingle<WidgetLibraryDemoSessionRow>();

    if (data) {
      await writeSessionCookieValue(data.token);
      return mapWidgetLibraryDemoSession(data);
    }
  }

  const token = buildSessionToken();
  const seedPacket = buildBfnSamplePortalDataPack();
  const { data, error } = await db
    .from("widget_library_demo_sessions")
    .insert({
      slug: SESSION_SLUG,
      token,
      packet: seedPacket,
    })
    .select("id, slug, token, packet, updated_at, created_at, last_interaction_at")
    .single<WidgetLibraryDemoSessionRow>();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create widget library demo session.");
  }

  await writeSessionCookieValue(data.token);
  return mapWidgetLibraryDemoSession(data);
}

export async function updateWidgetLibraryDemoSession(args: {
  patch: unknown;
}) {
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured");
  }

  const session = await loadOrCreateWidgetLibraryDemoSession();
  const nextPacket = mergeAcceleratorDataPack(session.dataPack, args.patch, session.dataPack.startup.name);

  const { data, error } = await db
    .from("widget_library_demo_sessions")
    .update({
      packet: nextPacket,
      updated_at: new Date().toISOString(),
    })
    .eq("id", session.id)
    .select("id, slug, token, packet, updated_at, created_at, last_interaction_at")
    .single<WidgetLibraryDemoSessionRow>();

  if (error || !data) {
    throw new Error(error?.message || "Failed to update widget library demo session.");
  }

  return mapWidgetLibraryDemoSession(data);
}

export async function resetWidgetLibraryDemoSession() {
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured");
  }

  const session = await loadOrCreateWidgetLibraryDemoSession();
  const seedPacket = buildBfnSamplePortalDataPack();

  const { data, error } = await db
    .from("widget_library_demo_sessions")
    .update({
      packet: seedPacket,
      updated_at: new Date().toISOString(),
      last_interaction_at: null,
    })
    .eq("id", session.id)
    .select("id, slug, token, packet, updated_at, created_at, last_interaction_at")
    .single<WidgetLibraryDemoSessionRow>();

  if (error || !data) {
    throw new Error(error?.message || "Failed to reset demo session.");
  }

  await db
    .from("widget_library_demo_interactions")
    .delete()
    .eq("session_id", session.id);

  return mapWidgetLibraryDemoSession(data);
}

export async function recordWidgetLibraryDemoInteraction(args: {
  interaction: string;
  payload?: Record<string, unknown>;
}) {
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured");
  }

  const session = await loadOrCreateWidgetLibraryDemoSession();
  const now = new Date().toISOString();

  const { data, error } = await db
    .from("widget_library_demo_interactions")
    .insert({
      session_id: session.id,
      interaction: args.interaction,
      payload: args.payload ?? {},
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !data) {
    throw new Error(error?.message || "Failed to record widget library demo interaction.");
  }

  await db
    .from("widget_library_demo_sessions")
    .update({
      updated_at: now,
      last_interaction_at: now,
    })
    .eq("id", session.id);

  return {
    session,
    eventId: data.id,
  };
}

export async function listWidgetLibraryDemoRecentActivity(sessionId: string) {
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured");
  }

  const { data, error } = await db
    .from("widget_library_demo_interactions")
    .select("id, interaction, payload, created_at")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: false })
    .limit(12);

  if (error) {
    throw new Error(error.message || "Failed to load widget library demo interactions.");
  }

  return ((data ?? []) as WidgetLibraryDemoInteractionRow[])
    .map((row) => buildWidgetLibraryDemoInteractionSummary(row))
    .filter((item): item is string => Boolean(item));
}

export async function uploadWidgetLibraryDemoAsset(file: File) {
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured");
  }

  const session = await loadOrCreateWidgetLibraryDemoSession();
  const bucket = await ensureDemoAssetBucket(db);
  const timestamp = Date.now();
  const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
  const storagePath = `widget-library-demo/${session.token}/${timestamp}-${sanitizedFileName}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await db.storage
    .from(bucket)
    .upload(storagePath, buffer, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || "Failed to upload demo asset.");
  }

  const { data } = db.storage.from(bucket).getPublicUrl(storagePath);

  return {
    session,
    url: data.publicUrl,
    bucket,
    storagePath,
    contentType: file.type,
    fileName: file.name,
    size: file.size,
  };
}
