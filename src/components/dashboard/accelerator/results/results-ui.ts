export type ResultsWorkspaceUiConfig = {
  activitySummary: string;
  directoryTabLabel: string;
  emptyStateDescription: string;
  generatedPrefix: string;
  operatorSurfaceLabel: string;
  operatorSurfaceTitle: string;
  requestCountSuffix: string;
  resultsTabLabel: string;
};

export function buildResultsWorkspaceUiConfig(args: {
  workspaceLabel: string;
}): ResultsWorkspaceUiConfig {
  const workspaceLabel = args.workspaceLabel.trim() || "Accelerator workspace";
  return {
    activitySummary: "Live request activity, founder submissions, and operator follow-through stay visible in one shared surface.",
    directoryTabLabel: "Directory",
    emptyStateDescription: "New sends, opens, drafts, submissions, and follow-up events will appear here automatically.",
    generatedPrefix: "Generated",
    operatorSurfaceLabel: workspaceLabel,
    operatorSurfaceTitle: "Operator surface",
    requestCountSuffix: "active request definitions tracked",
    resultsTabLabel: "Results",
  };
}
