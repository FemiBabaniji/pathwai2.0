import { createHash } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

type QueueCandidateInput = {
  engagementId: string;
  integrationId?: string | null;
  sourceItemRevisionId: string;
  suggestedRoomKey?: string | null;
  suggestedBlockType?: string | null;
  proposedTitle?: string | null;
  proposedSummary?: string | null;
  proposedPayload?: Record<string, unknown>;
};

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const object = value as Record<string, unknown>;
  return `{${Object.keys(object).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(object[key])}`).join(",")}}`;
}

function candidateHash(input: QueueCandidateInput) {
  return createHash("sha256")
    .update(
      [
        input.sourceItemRevisionId,
        input.suggestedRoomKey ?? "",
        input.suggestedBlockType ?? "",
        input.proposedTitle ?? "",
        input.proposedSummary ?? "",
        stableStringify(input.proposedPayload ?? {}),
      ].join("|"),
    )
    .digest("hex");
}

export async function ensureCandidate(
  supabase: SupabaseClient,
  input: QueueCandidateInput,
) {
  const hash = candidateHash(input);
  const payload = {
    engagement_id: input.engagementId,
    integration_id: input.integrationId ?? null,
    source_item_revision_id: input.sourceItemRevisionId,
    candidate_hash: hash,
    suggested_room_key: input.suggestedRoomKey ?? null,
    suggested_block_type: input.suggestedBlockType ?? null,
    proposed_title: input.proposedTitle ?? null,
    proposed_summary: input.proposedSummary ?? null,
    proposed_payload: input.proposedPayload ?? {},
  };

  const { data: existing, error: existingError } = await supabase
    .from("extraction_candidates")
    .select("*")
    .eq("engagement_id", input.engagementId)
    .eq("source_item_revision_id", input.sourceItemRevisionId)
    .eq("candidate_hash", hash)
    .maybeSingle();

  if (existingError) throw existingError;
  if (existing) return existing;

  const { data: candidate, error: insertError } = await supabase
    .from("extraction_candidates")
    .insert(payload)
    .select("*")
    .single();

  if (insertError || !candidate) throw insertError ?? new Error("Failed to create candidate");
  return candidate;
}

export async function appendCandidateEvent(
  supabase: SupabaseClient,
  params: {
    candidateId: string;
    eventType: string;
    actorId?: string | null;
    payload?: Record<string, unknown>;
  },
) {
  const { error } = await supabase
    .from("candidate_events")
    .insert({
      candidate_id: params.candidateId,
      event_type: params.eventType,
      actor_id: params.actorId ?? null,
      payload: params.payload ?? {},
    });

  if (error) throw error;
}
