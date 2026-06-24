import type { SupabaseClient } from "@supabase/supabase-js";
import { recordPublishedClientPortalSolution, saveClientPortalSolutionDraftIfUnchanged } from "./repository";
import { validateClientPortalSolutionDraft } from "./validation";
import type { ClientPortalSolutionDraft, PublishClientPortalSolutionDraftResult } from "./types";

export function buildInstantiatedDraft(args: {
  actorUserId?: string | null;
  boundDraft: ClientPortalSolutionDraft;
  portalInstance: ClientPortalSolutionDraft["portalInstance"];
  published: PublishClientPortalSolutionDraftResult["published"];
  publishedAt: string;
  releaseGraph: ClientPortalSolutionDraft["releaseGraph"];
}) {
  const updatedDraft = {
    ...args.boundDraft,
    status: "published",
    blueprintRelease: args.published.release,
    portalInstance: args.portalInstance,
    releaseGraph: args.releaseGraph,
    publishedAt: args.publishedAt,
    updatedAt: args.publishedAt,
    updatedBy: args.actorUserId ?? args.boundDraft.updatedBy,
  } satisfies ClientPortalSolutionDraft;
  const validation = validateClientPortalSolutionDraft(updatedDraft, {
    requirePortalBinding: true,
    checkedAt: args.publishedAt,
  });
  return {
    ...updatedDraft,
    validation,
  } satisfies ClientPortalSolutionDraft;
}

export async function persistPublishedDraft(args: {
  actorUserId?: string | null;
  db: SupabaseClient | null;
  draft: ClientPortalSolutionDraft;
  expectedUpdatedAt: string | null;
  published: PublishClientPortalSolutionDraftResult["published"];
  publishedAt: string;
}) {
  if (!args.db) return;
  await recordPublishedClientPortalSolution({
    db: args.db,
    draft: args.draft,
    published: args.published,
    publishedAt: args.publishedAt,
  });
  await saveClientPortalSolutionDraftIfUnchanged({
    db: args.db,
    draft: args.draft,
    expectedUpdatedAt: args.expectedUpdatedAt,
    expectedStatus: "publishing",
    actorUserId: args.actorUserId ?? null,
  });
}
