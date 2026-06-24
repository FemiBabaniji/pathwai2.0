import type {
  OperatorSurfaceData,
  ResultRow,
} from "./results-workspace-model";

export function readResultRowSearchParts(row: ResultRow) {
  return [
    row.startupName,
    row.founderName,
    row.founderSubline,
    row.formTitle,
    row.answerPrompt,
    row.answerPreview,
    row.summary,
    row.statusDetail,
  ];
}

export function readDirectoryMatchSearchParts(match: OperatorSurfaceData["directoryMatches"][number]) {
  return [
    match.profile.founderName,
    match.profile.startupName,
    match.profile.founderRole,
    match.profile.headline,
    match.profile.stage,
    match.profile.cohort,
    match.profile.industries,
    match.profile.openTo,
    match.profile.supportAreas,
  ];
}
