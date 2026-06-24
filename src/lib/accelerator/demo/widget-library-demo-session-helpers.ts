import { cookies } from "next/headers";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import { normalizeAcceleratorDataPack } from "@/lib/accelerator/packet/build-packet";
import { getDemoAdminClient } from "@/lib/supabase/admin";

export const SESSION_COOKIE = "widget_library_demo_session";
export const SESSION_SLUG = "widget-library-demo";
export const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 14;
export const DEMO_ASSET_BUCKET = "widget-library-demo-assets";
export const DEMO_ASSET_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/ogg",
] as const;

export type WidgetLibraryDemoSessionRow = {
  id: string;
  slug: string;
  token: string;
  packet: unknown;
  updated_at: string;
  created_at: string;
  last_interaction_at?: string | null;
};

export type WidgetLibraryDemoInteractionRow = {
  id: string;
  interaction: string;
  payload: Record<string, unknown> | null;
  created_at: string;
};

export type WidgetLibraryDemoSession = {
  id: string;
  slug: string;
  token: string;
  dataPack: AcceleratorDataPack;
  updatedAt: string;
  createdAt: string;
  lastInteractionAt?: string | null;
};

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function buildSessionToken() {
  return crypto.randomUUID().replace(/-/g, "");
}

export function readSessionCookieValue() {
  return cookies().then((store) => store.get(SESSION_COOKIE)?.value ?? null);
}

export async function writeSessionCookieValue(token: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE_SECONDS,
  });
}

export function normalizePacket(packet: unknown) {
  return normalizeAcceleratorDataPack(packet, buildBfnSamplePortalDataPack().startup.name);
}

export async function ensureDemoAssetBucket(
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>,
) {
  const existing = await db.storage.getBucket(DEMO_ASSET_BUCKET);
  if (existing.data) {
    return DEMO_ASSET_BUCKET;
  }

  const { error } = await db.storage.createBucket(DEMO_ASSET_BUCKET, {
    public: true,
    fileSizeLimit: 25 * 1024 * 1024,
    allowedMimeTypes: [...DEMO_ASSET_MIME_TYPES],
  });

  if (error && !/already exists/i.test(error.message ?? "")) {
    throw new Error(error.message || "Failed to create demo asset bucket.");
  }

  return DEMO_ASSET_BUCKET;
}

export function buildWidgetLibraryDemoInteractionSummary(row: WidgetLibraryDemoInteractionRow) {
  if (row.interaction === "open_to_connection_requested") {
    const connectionLabel = readString(row.payload?.connectionLabel);
    const connectionValue = readString(row.payload?.connectionValue);
    const requesterName = readString(row.payload?.requesterName);
    const target = connectionLabel || connectionValue || "this connection area";

    return requesterName
      ? `${requesterName} requested a connection around ${target}.`
      : `A member requested a connection around ${target}.`;
  }

  return null;
}

export function mapWidgetLibraryDemoSession(row: WidgetLibraryDemoSessionRow): WidgetLibraryDemoSession {
  return {
    id: row.id,
    slug: row.slug,
    token: row.token,
    dataPack: normalizePacket(row.packet),
    updatedAt: row.updated_at,
    createdAt: row.created_at,
    lastInteractionAt: row.last_interaction_at ?? null,
  };
}
