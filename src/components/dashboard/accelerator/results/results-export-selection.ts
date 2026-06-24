import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import type { TableView, ResultRow } from "./results-workspace-model";
import type { ResultsExportCandidate } from "./results-export-ui";

export function buildResultsExportCandidates(args: {
  activeView: TableView;
  directoryMatches: readonly AcceleratorNetworkDirectoryMatch[];
  resultRows: readonly ResultRow[];
}): ResultsExportCandidate[] {
  if (args.activeView === "directory") {
    return buildDirectoryCandidates(args.directoryMatches);
  }

  return dedupeResultCandidates(args.resultRows, args.directoryMatches);
}

export function buildResultsExportSeedSelection(args: {
  activeSelectedDirectoryId: string | null;
  activeSelectedResultId: string | null;
  activeView: TableView;
  directoryMatches: readonly AcceleratorNetworkDirectoryMatch[];
  resultRows: readonly ResultRow[];
}) {
  if (args.activeView === "results") {
    const activeRow = args.resultRows.find((row) => row.id === args.activeSelectedResultId) ?? null;
    return activeRow ? new Set([activeRow.portalId]) : new Set<string>();
  }

  const activeMatch = args.directoryMatches.find((match) => (
    match.profile.id === args.activeSelectedDirectoryId
  )) ?? null;
  return activeMatch ? new Set([activeMatch.profile.id]) : new Set<string>();
}

export function readResultsExportSourceViewLabel(activeView: TableView) {
  return activeView === "results" ? "Results view" : "Directory view";
}

function buildDirectoryCandidates(directoryMatches: readonly AcceleratorNetworkDirectoryMatch[]) {
  return directoryMatches.map((match, index) => ({
    id: match.profile.id,
    label: match.profile.founderName || match.profile.startupName,
    meta: buildFounderMeta({
      cohort: match.profile.cohort,
      stage: match.profile.stage,
      startupName: match.profile.startupName,
    }),
    orderKey: `${index + 1}:${match.profile.id}`,
  }));
}

function dedupeResultCandidates(
  resultRows: readonly ResultRow[],
  directoryMatches: readonly AcceleratorNetworkDirectoryMatch[],
) {
  const seen = new Set<string>();
  const candidates: ResultsExportCandidate[] = [];
  const directoryByPortalId = new Map(directoryMatches.map((match) => [match.profile.id, match] as const));

  resultRows.forEach((row, index) => {
    if (seen.has(row.portalId)) return;
    seen.add(row.portalId);
    const match = directoryByPortalId.get(row.portalId);
    candidates.push({
      id: row.portalId,
      label: match?.profile.founderName || row.founderName || match?.profile.startupName || row.startupName,
      meta: buildFounderMeta({
        cohort: match?.profile.cohort ?? null,
        stage: match?.profile.stage ?? null,
        startupName: match?.profile.startupName ?? row.startupName,
      }),
      orderKey: `${index + 1}:${row.portalId}`,
    });
  });

  return candidates;
}

function buildFounderMeta(args: {
  cohort: string | null;
  stage: string | null;
  startupName: string;
}) {
  return [
    args.startupName,
    args.stage ?? args.cohort ?? "BFN founder",
  ].filter(Boolean).join(" · ");
}
