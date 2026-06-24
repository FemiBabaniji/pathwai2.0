import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorRequestRole } from "@/lib/accelerator/access";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import { readPortfolioFieldScopeArray } from "@/lib/accelerator/portfolio/field-scopes";
import { normalizePortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import { readPortfolioSourceTrustTier, type PortfolioSourceTrustTier } from "@/lib/accelerator/portfolio/source-policy";
import type { PortfolioMutationSource } from "@/lib/accelerator/portfolio/schema";
import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import type { TenantRole } from "@/lib/tenant/auth";

const ADMIN_ROLES: TenantRole[] = ["owner", "admin"];

type EngagementRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  portal_state?: unknown;
  portal_state_gated?: unknown;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function maxTimestamp(values: ReadonlyArray<string | null>) {
  let latest: string | null = null;
  let latestMs = Number.NEGATIVE_INFINITY;

  for (const value of values) {
    if (!value) continue;
    const parsed = Date.parse(value);
    if (!Number.isFinite(parsed) || parsed <= latestMs) continue;
    latest = value;
    latestMs = parsed;
  }

  return latest;
}

function resolvePortfolioStoredState(value: unknown) {
  const snapshot = parseAcceleratorPublishedSnapshot(value);
  if (snapshot?.portfolioState) {
    return snapshot.portfolioState;
  }

  return normalizePortfolioStoredState(asRecord(value).portfolioState) ?? null;
}

function readStoredGatedMetadata(metadata: unknown) {
  const record = asRecord(metadata);
  return {
    trustTier: readPortfolioSourceTrustTier(record.sourceTrustTier, null),
    requiredScopes: readPortfolioFieldScopeArray(record.requiredScopes),
    visibilityScope: readString(record.visibilityScope),
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAcceleratorRequestRole({
    request,
    allowedRoles: ADMIN_ROLES,
  });
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  const { data, error } = await db
    .from("engagements")
    .select("id, slug, name, portal_state, portal_state_gated")
    .eq("tenant_id", auth.context.tenant.id);

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to load tenant portals." },
      { status: 500 },
    );
  }

  const items = ((data ?? []) as EngagementRow[])
    .flatMap((portal) => {
      const storedState = resolvePortfolioStoredState(loadPortalStateForViewer({
        portalState: portal.portal_state,
        portalStateGated: portal.portal_state_gated,
        viewer: {
          actorClass: "operator_owner",
        },
      }));
      if (!storedState) return [];

      const submissionById = new Map(
        storedState.contextSubmissions.map((submission) => [submission.id, submission] as const),
      );

      return storedState.proposals
        .filter((proposal) => readStoredGatedMetadata(proposal.metadata).trustTier === "stored_gated")
        .map((proposal) => {
          const metadata = readStoredGatedMetadata(proposal.metadata);
          const submission = typeof proposal.sourceSubmissionId === "string"
            ? submissionById.get(proposal.sourceSubmissionId) ?? null
            : null;
          const changedCanonicalPaths = [...new Set(
            proposal.changes
              .map((change) => readString(change.canonicalPath))
              .filter((path): path is string => Boolean(path)),
          )];
          const provenance = changedCanonicalPaths
            .map((path) => {
              const entry = storedState.provenance[path];
              if (!entry) return null;
              return {
                canonicalPath: path,
                source: entry.source,
                trustTier: entry.trustTier ?? null,
                requiredScopes: entry.requiredScopes,
                updatedAt: entry.updatedAt,
              };
            })
            .filter((entry): entry is {
              canonicalPath: string;
              source: PortfolioMutationSource;
              trustTier: PortfolioSourceTrustTier | null;
              requiredScopes: ReturnType<typeof readPortfolioFieldScopeArray>;
              updatedAt: string | null;
            } => Boolean(entry));

          return {
            portalId: portal.id,
            portalSlug: readString(portal.slug),
            portalName: readString(portal.name),
            proposalId: proposal.id,
            submissionId: submission?.id ?? proposal.sourceSubmissionId ?? null,
            submissionKind: submission?.kind ?? proposal.inputKind,
            visibilityScope: metadata.visibilityScope,
            summary: proposal.summary,
            note: submission?.text ?? null,
            requiredScopes: metadata.requiredScopes,
            changedCanonicalPaths,
            provenance,
            createdAt: proposal.createdAt,
            updatedAt: maxTimestamp([
              proposal.confirmedAt ?? null,
              proposal.createdAt,
              submission?.createdAt ?? null,
              ...provenance.map((entry) => entry.updatedAt),
            ]),
          };
        });
    })
    .sort((left, right) => {
      const leftTime = left.updatedAt ? Date.parse(left.updatedAt) : 0;
      const rightTime = right.updatedAt ? Date.parse(right.updatedAt) : 0;
      const portalNameCompare = (left.portalName ?? "").localeCompare(right.portalName ?? "");
      return rightTime - leftTime
        || portalNameCompare
        || left.proposalId.localeCompare(right.proposalId);
    });

  return NextResponse.json({
    items,
  });
}
