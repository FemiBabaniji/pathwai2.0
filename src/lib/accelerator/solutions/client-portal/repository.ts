import type { SupabaseClient } from "@supabase/supabase-js";
import { ACCELERATOR_PORTAL_SOLUTION_TYPES } from "./constants";
import { upsertClientPortalSolutionMetricContracts } from "./metric-contract-repository";
import { fromSolutionDesignRow, toSolutionDesignRow, type SolutionDesignRow } from "./row-codec";
import { normalizeSolutionSlug, readSupabaseErrorMessage } from "./utils";
import type { ClientPortalSolutionDraft, ClientPortalSolutionStatus } from "./types";

export { recordPublishedClientPortalSolution } from "./release-recording";

export async function saveClientPortalSolutionDraft(args: {
  db: SupabaseClient;
  draft: ClientPortalSolutionDraft;
  actorUserId?: string | null;
}) {
  const row = toSolutionDesignRow({
    ...args.draft,
    updatedBy: args.actorUserId ?? args.draft.updatedBy,
  });
  const { data, error } = await args.db
    .from("accelerator_solution_design_sessions")
    .upsert(row)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to save client portal solution draft: ${readSupabaseErrorMessage(error)}`);
  }

  await upsertClientPortalSolutionMetricContracts({
    db: args.db,
    draft: args.draft,
    updatedAt: args.draft.updatedAt ?? new Date().toISOString(),
  });

  return data ? fromSolutionDesignRow(data as SolutionDesignRow) : args.draft;
}

export async function saveClientPortalSolutionDraftIfUnchanged(args: {
  db: SupabaseClient;
  draft: ClientPortalSolutionDraft;
  actorUserId?: string | null;
  expectedStatus?: ClientPortalSolutionStatus | null;
  expectedUpdatedAt: string | null;
}) {
  const row = toSolutionDesignRow({
    ...args.draft,
    updatedBy: args.actorUserId ?? args.draft.updatedBy,
  });
  let query = args.db
    .from("accelerator_solution_design_sessions")
    .update(row)
    .eq("tenant_id", row.tenant_id)
    .eq("solution_id", row.solution_id);
  if (args.expectedStatus) query = query.eq("status", args.expectedStatus);
  query = args.expectedUpdatedAt
    ? query.eq("updated_at", args.expectedUpdatedAt)
    : query.is("updated_at", null);
  const { data, error } = await query
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to save client portal solution draft: ${readSupabaseErrorMessage(error)}`);
  }
  if (!data) {
    throw new Error("Solution changed before save completed. Reload the solution and repeat the signed review.");
  }

  await upsertClientPortalSolutionMetricContracts({
    db: args.db,
    draft: args.draft,
    updatedAt: args.draft.updatedAt ?? new Date().toISOString(),
  });

  return fromSolutionDesignRow(data as SolutionDesignRow);
}

export async function claimClientPortalSolutionDraftPublishIfUnchanged(args: {
  actorUserId: string;
  claimedAt: string;
  db: SupabaseClient;
  draft: ClientPortalSolutionDraft;
  expectedUpdatedAt: string | null;
  publishIntentEvidenceHash: string;
  publishIntentId: string;
}) {
  const claimedDraft = {
    ...args.draft,
    status: "publishing",
    metadata: {
      ...args.draft.metadata,
      signed_publish_claim: {
        schema: "accelerator.super_admin.client_portal_publish_claim",
        version: 1,
        publishIntentEvidenceHash: args.publishIntentEvidenceHash,
        publishIntentId: args.publishIntentId,
        claimedAt: args.claimedAt,
        claimedBy: args.actorUserId,
        previousStatus: args.draft.status,
        previousUpdatedAt: args.draft.updatedAt ?? null,
      },
    },
    updatedAt: args.claimedAt,
    updatedBy: args.actorUserId,
  } satisfies ClientPortalSolutionDraft;
  return saveClientPortalSolutionDraftIfUnchanged({
    actorUserId: args.actorUserId,
    db: args.db,
    draft: claimedDraft,
    expectedStatus: args.draft.status,
    expectedUpdatedAt: args.expectedUpdatedAt,
  });
}

export async function releaseClientPortalSolutionDraftPublishClaimIfUnchanged(args: {
  actorUserId: string;
  db: SupabaseClient;
  errorMessage: string;
  failedAt: string;
  previousStatus: "draft" | "validated";
  claimedDraft: ClientPortalSolutionDraft;
}) {
  const releasedDraft = {
    ...args.claimedDraft,
    status: args.previousStatus,
    metadata: {
      ...args.claimedDraft.metadata,
      signed_publish_claim_failed: {
        schema: "accelerator.super_admin.client_portal_publish_claim_failure",
        version: 1,
        failedAt: args.failedAt,
        failedBy: args.actorUserId,
        errorMessage: args.errorMessage.slice(0, 2000),
        claim: args.claimedDraft.metadata.signed_publish_claim ?? null,
      },
    },
    updatedAt: args.failedAt,
    updatedBy: args.actorUserId,
  } satisfies ClientPortalSolutionDraft;
  return saveClientPortalSolutionDraftIfUnchanged({
    actorUserId: args.actorUserId,
    db: args.db,
    draft: releasedDraft,
    expectedStatus: "publishing",
    expectedUpdatedAt: args.claimedDraft.updatedAt,
  });
}

export async function loadClientPortalSolutionDraft(args: {
  db: SupabaseClient;
  tenantId: string;
  solutionSlug: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_solution_design_sessions")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("solution_slug", normalizeSolutionSlug(args.solutionSlug))
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load client portal solution draft: ${readSupabaseErrorMessage(error)}`);
  }

  return data ? fromSolutionDesignRow(data as SolutionDesignRow) : null;
}

export async function listClientPortalSolutionDrafts(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_solution_design_sessions")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .in("solution_type", [...ACCELERATOR_PORTAL_SOLUTION_TYPES])
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to list client portal solution drafts: ${readSupabaseErrorMessage(error)}`);
  }

  return Array.isArray(data)
    ? data.map((row) => fromSolutionDesignRow(row as SolutionDesignRow))
    : [];
}
