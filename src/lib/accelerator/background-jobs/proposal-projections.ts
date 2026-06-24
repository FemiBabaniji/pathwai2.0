import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  PortfolioContextSubmission,
  PortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio/schema";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import {
  normalizeProjectionRow,
  sortProjectionRows,
  type PersistedPortfolioProposalProjection,
  type ProposalProjectionRow,
} from "./proposal-projections-shared";
export { mergePortfolioProposalLifecycle } from "./proposal-projections-shared";
export type {
  MergedPortfolioProposalLifecycle,
  PersistedPortfolioProposalProjection,
} from "./proposal-projections-shared";

export async function loadPersistedPortfolioProposalProjection(args: {
  db: SupabaseClient;
  tenantId: string;
  portalId: string;
  proposalId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_portfolio_proposal_projections")
    .select("proposal_id, tenant_id, portal_id, source_submission_id, status, widget_ids, summary, input_kind, proposal_json, source_submission_json, proposal_created_at, proposal_confirmed_at, projected_at, last_reason, last_trigger_event_type")
    .eq("tenant_id", args.tenantId)
    .eq("portal_id", args.portalId)
    .eq("proposal_id", args.proposalId)
    .maybeSingle();

  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_portfolio_proposal_projections")) {
      warnSupabaseMissingRelation({
        error,
        table: "accelerator_portfolio_proposal_projections",
        fallback: "stored portfolio proposal state",
      });
      return null;
    }

    throw new Error(error.message || "Failed to load accelerator portfolio proposal projection");
  }

  return normalizeProjectionRow((data as ProposalProjectionRow | null) ?? null);
}

export async function loadPersistedPortfolioProposalProjectionsForPortal(args: {
  db: SupabaseClient;
  tenantId: string;
  portalId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_portfolio_proposal_projections")
    .select("proposal_id, tenant_id, portal_id, source_submission_id, status, widget_ids, summary, input_kind, proposal_json, source_submission_json, proposal_created_at, proposal_confirmed_at, projected_at, last_reason, last_trigger_event_type")
    .eq("tenant_id", args.tenantId)
    .eq("portal_id", args.portalId)
    .order("proposal_created_at", { ascending: false });

  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_portfolio_proposal_projections")) {
      warnSupabaseMissingRelation({
        error,
        table: "accelerator_portfolio_proposal_projections",
        fallback: "stored portfolio proposal state",
      });
      return [] as PersistedPortfolioProposalProjection[];
    }

    throw new Error(error.message || "Failed to load accelerator portfolio proposal projections");
  }

  return sortProjectionRows(
    ((data ?? []) as ProposalProjectionRow[])
      .map((row) => normalizeProjectionRow(row))
      .filter((row): row is PersistedPortfolioProposalProjection => Boolean(row)),
  );
}

export async function loadPersistedPortfolioProposalProjectionsForPortals(args: {
  db: SupabaseClient;
  tenantId: string;
  portalIds: readonly string[];
}) {
  if (args.portalIds.length === 0) {
    return [] as PersistedPortfolioProposalProjection[];
  }

  const { data, error } = await args.db
    .from("accelerator_portfolio_proposal_projections")
    .select("proposal_id, tenant_id, portal_id, source_submission_id, status, widget_ids, summary, input_kind, proposal_json, source_submission_json, proposal_created_at, proposal_confirmed_at, projected_at, last_reason, last_trigger_event_type")
    .eq("tenant_id", args.tenantId)
    .in("portal_id", [...args.portalIds])
    .order("proposal_created_at", { ascending: false });

  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_portfolio_proposal_projections")) {
      warnSupabaseMissingRelation({
        error,
        table: "accelerator_portfolio_proposal_projections",
        fallback: "stored portfolio proposal state",
      });
      return [] as PersistedPortfolioProposalProjection[];
    }

    throw new Error(error.message || "Failed to load accelerator portfolio proposal projections");
  }

  return sortProjectionRows(
    ((data ?? []) as ProposalProjectionRow[])
      .map((row) => normalizeProjectionRow(row))
      .filter((row): row is PersistedPortfolioProposalProjection => Boolean(row)),
  );
}

export function groupPersistedPortfolioProposalProjectionsByPortalId(
  projections: readonly PersistedPortfolioProposalProjection[],
) {
  const grouped = new Map<string, PersistedPortfolioProposalProjection[]>();

  for (const projection of projections) {
    const bucket = grouped.get(projection.portalId) ?? [];
    bucket.push(projection);
    grouped.set(projection.portalId, bucket);
  }

  for (const [portalId, portalProjections] of grouped.entries()) {
    grouped.set(portalId, sortProjectionRows(portalProjections));
  }

  return grouped as ReadonlyMap<string, readonly PersistedPortfolioProposalProjection[]>;
}

export async function persistPortfolioProposalProjection(args: {
  db: SupabaseClient;
  tenantId: string;
  portalId: string;
  proposal: PortfolioEnrichmentProposal;
  sourceSubmission?: PortfolioContextSubmission | null;
  reason?: string | null;
  triggerEventType?: string | null;
}) {
  const projectedAt = new Date().toISOString();
  const { error } = await args.db
    .from("accelerator_portfolio_proposal_projections")
    .upsert({
      proposal_id: args.proposal.id,
      tenant_id: args.tenantId,
      portal_id: args.portalId,
      source_submission_id: args.proposal.sourceSubmissionId ?? null,
      status: args.proposal.status,
      widget_ids: [...args.proposal.widgetIds],
      summary: args.proposal.summary,
      input_kind: args.proposal.inputKind,
      proposal_json: args.proposal,
      source_submission_json: args.sourceSubmission ?? null,
      proposal_created_at: args.proposal.createdAt,
      proposal_confirmed_at: args.proposal.confirmedAt ?? null,
      projected_at: projectedAt,
      last_reason: args.reason ?? null,
      last_trigger_event_type: args.triggerEventType ?? null,
    }, {
      onConflict: "proposal_id",
    });

  if (error) {
    throw new Error(error.message || "Failed to persist accelerator portfolio proposal projection");
  }

  return {
    proposalId: args.proposal.id,
    portalId: args.portalId,
    tenantId: args.tenantId,
    projectedAt,
    status: args.proposal.status,
  };
}
