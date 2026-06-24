export type CandidateLifecycleState =
  | "pending"
  | "approved_new"
  | "approved_merge"
  | "rejected"
  | "superseded"
  | "reverted";

export type RenderBuildLifecycleState =
  | "queued"
  | "building"
  | "fresh"
  | "stale"
  | "failed"
  | "archived";

export type PublishedRenderState =
  | "draft"
  | "ready"
  | "published"
  | "withdrawn";

const CANDIDATE_TRANSITIONS: Record<CandidateLifecycleState, CandidateLifecycleState[]> = {
  pending: ["approved_new", "approved_merge", "rejected", "superseded"],
  approved_new: ["reverted"],
  approved_merge: ["reverted"],
  rejected: ["reverted"],
  superseded: [],
  reverted: [],
};

const RENDER_TRANSITIONS: Record<Exclude<RenderBuildLifecycleState, "queued">, RenderBuildLifecycleState[]> = {
  building: ["fresh", "failed", "stale", "archived"],
  fresh: ["stale", "building", "failed", "archived"],
  stale: ["building", "failed", "archived", "fresh"],
  failed: ["building", "archived"],
  archived: [],
};

const PUBLISHED_RENDER_TRANSITIONS: Record<PublishedRenderState, PublishedRenderState[]> = {
  draft: ["ready", "published", "withdrawn"],
  ready: ["published", "withdrawn", "draft"],
  published: ["withdrawn", "ready"],
  withdrawn: ["draft", "ready", "published"],
};

export function assertCandidateTransition(
  from: CandidateLifecycleState | null | undefined,
  to: CandidateLifecycleState,
) {
  const current = from || "pending";
  if (!CANDIDATE_TRANSITIONS[current].includes(to)) {
    throw new Error(`Illegal candidate transition: ${current} -> ${to}`);
  }
}

export function assertRenderTransition(
  from: RenderBuildLifecycleState | null | undefined,
  to: RenderBuildLifecycleState,
) {
  const current = (from || "stale") as Exclude<RenderBuildLifecycleState, "queued">;
  if (!RENDER_TRANSITIONS[current].includes(to)) {
    throw new Error(`Illegal render transition: ${current} -> ${to}`);
  }
}

export function assertPublishedRenderTransition(
  from: PublishedRenderState | null | undefined,
  to: PublishedRenderState,
) {
  const current = from || "draft";
  if (!PUBLISHED_RENDER_TRANSITIONS[current].includes(to)) {
    throw new Error(`Illegal published render transition: ${current} -> ${to}`);
  }
}
