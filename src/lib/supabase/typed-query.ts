/**
 * Typed Supabase query helpers.
 *
 * The codebase doesn't yet ship generated DB types from `supabase gen types`.
 * Until it does, callers were sprinkling `(supabase as any).from(...)` and
 * `// eslint-disable-next-line @typescript-eslint/no-explicit-any` everywhere.
 *
 * This module concentrates that cast in one place and exposes a tiny set of
 * row types for the tables we touch from API routes most often. New tables
 * should be added here (one row-type plus an entry in `Tables`) rather than
 * getting their own per-route `as any` cast.
 *
 * When generated types land, this module becomes the single migration point
 * (replace `UntypedClient` with the real `Database` generic).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  RoomSemanticDB,
  RoomVisibilityDB,
  BlockTypeDB,
  Json,
} from "./types";

// ─── Row types for tables we mutate from API routes ─────────────────────────

export type StandaloneArtefactRow = {
  id: string;
  user_id: string | null;
  slug: string;
  identity: Json;
  created_at?: string;
  updated_at?: string;
};

export type StandaloneRoomRow = {
  id: string;
  artefact_id: string;
  key: string;
  label: string;
  prompt: string | null;
  semantic: RoomSemanticDB;
  visibility: RoomVisibilityDB;
  order_index: number;
};

export type StandaloneBlockRow = {
  id: string;
  room_id: string;
  block_type: BlockTypeDB;
  content: Json;
  metadata: Json | null;
  order_index: number;
};

// Add new table row types here as routes adopt the typed wrapper.

// ─── The single concentrated `as any` cast ──────────────────────────────────

// The Supabase JS SDK requires a `Database` generic to give you typed
// `from()` builders. We don't have that yet, so we cast once. Any future
// switch to generated types replaces this single line.
//
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type UntypedClient = SupabaseClient<any, any, any>;

/**
 * Returns the same Supabase client typed loosely. Use this to perform
 * queries against tables that don't yet have full generated types.
 *
 * Combine with the row-type accessors below to recover correctness:
 *
 *   const { data, error } = await db(supabase)
 *     .from("standalone_artefacts")
 *     .select("id, user_id")
 *     .eq("slug", baseSlug)
 *     .single();
 *   const row = artefactRow(data);
 */
export function db(supabase: SupabaseClient): UntypedClient {
  return supabase as unknown as UntypedClient;
}

// ─── Row accessors ──────────────────────────────────────────────────────────
//
// These are intentionally tiny — just well-named casts that document
// "the caller asserts the query selected this shape". A future Zod-based
// parser can drop in here without touching call sites.

export function artefactRow(value: unknown): StandaloneArtefactRow | null {
  return (value as StandaloneArtefactRow | null) ?? null;
}

export function roomRow(value: unknown): StandaloneRoomRow | null {
  return (value as StandaloneRoomRow | null) ?? null;
}

export function blockRow(value: unknown): StandaloneBlockRow | null {
  return (value as StandaloneBlockRow | null) ?? null;
}
