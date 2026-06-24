import { projectAcceleratorRecordSnapshotForViewer } from "@/lib/accelerator/portfolio/viewer-state";
import {
  buildAcceleratorRecordCanonicalSummary,
  buildAcceleratorRecordEvidenceSummary,
  loadAcceleratorRecordSnapshotByFounderId,
  searchAcceleratorRecordSnapshots,
} from "@/lib/accelerator/records/service";
import type { AcceleratorRecordAggregateSnapshot } from "@/lib/accelerator/records/types";
import type {
  AcceleratorWorkspaceRouteSearchParams,
  EnabledAcceleratorWorkspaceContext,
} from "@/lib/accelerator/workspace-page";
import { readFirstStringParam } from "./search-params";

export type AcceleratorRecordSearchResults = Awaited<ReturnType<typeof searchAcceleratorRecordSnapshots>>;
export type AcceleratorRecordDetail = AcceleratorRecordAggregateSnapshot | null;

export function buildAcceleratorRecordDetailViewModel(detail: AcceleratorRecordDetail) {
  return {
    canonicalSummary: detail
      ? buildAcceleratorRecordCanonicalSummary(detail)
      : "",
    evidenceSummary: detail
      ? buildAcceleratorRecordEvidenceSummary({
          snapshot: detail,
          includeProvisional: true,
          maxEvidence: 6,
          maxProposals: 4,
        })
      : "",
  };
}

export function loadAcceleratorRecordsWorkspacePageData(args: {
  searchParams: AcceleratorWorkspaceRouteSearchParams;
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  const searchQuery = readFirstStringParam(args.searchParams.q);
  const selectedRecordId = readFirstStringParam(args.searchParams.recordId)
    ?? readFirstStringParam(args.searchParams.founderId);
  const projectDetail = (detail: AcceleratorRecordDetail): AcceleratorRecordDetail => projectAcceleratorRecordSnapshotForViewer({
    snapshot: detail,
    tenantRole: args.workspace.tenantRole,
  }).snapshot as AcceleratorRecordDetail;
  const resultsPromise = searchAcceleratorRecordSnapshots({
    db: args.workspace.db,
    tenantId: args.workspace.tenant.id,
    query: searchQuery,
    tenantRole: args.workspace.tenantRole,
  });
  const detailPromise: Promise<AcceleratorRecordDetail> = selectedRecordId
    ? loadAcceleratorRecordSnapshotByFounderId({
        db: args.workspace.db,
        tenantId: args.workspace.tenant.id,
        founderId: selectedRecordId,
      }).then(projectDetail)
    : resultsPromise.then((results): AcceleratorRecordDetail => (
        (results[0]?.snapshot ?? null) as AcceleratorRecordDetail
      ));

  return {
    detailPromise,
    resultsPromise,
    searchQuery,
    selectedFounderIdPromise: selectedRecordId
      ? Promise.resolve(selectedRecordId)
      : detailPromise.then((detail) => detail?.founder?.id ?? null),
  };
}

export type AcceleratorRecordsWorkspacePageData = ReturnType<typeof loadAcceleratorRecordsWorkspacePageData>;
