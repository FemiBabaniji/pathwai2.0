import type { AcceleratorWorkspacePreviewBlock } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import type {
  PortalWidgetRow,
  PortalWidgetWorkspaceModel,
  PortalWidgetWorkspaceSection,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { PortalWidgetSurfaceDefinition, PortalWidgetSidebarSurfaceModel } from "./SolutionDesignPortalWidgetRegistry";

export const READINESS_SCORECARD_DEFINITION: PortalWidgetSurfaceDefinition = {
  compact: (block) => ({
    body: "{workflow.readiness.status}",
    caption: "{workflow.readiness.completeCount} of {workflow.readiness.totalCount} checks complete",
    id: block.id,
    kind: "metric",
    primitive: block.primitive,
    rows: readinessCompactRows(),
    size: "metric",
    title: "Readiness Scorecard",
    tone: "success",
    value: "{workflow.readiness.pct}%",
  }),
  sidebar: (block) => ({
    renderLabel: `${block.gridCell.contractLanguage.render} · readiness_scorecard`,
    tokenSchema: readinessTokens(),
    workspaceEnabled: true,
  }),
  tokenSchema: () => readinessTokens(),
  workspace: (block) => readinessWorkspaceModel(block),
};

function readinessWorkspaceModel(block: AcceleratorWorkspacePreviewBlock): PortalWidgetWorkspaceModel {
  return {
    avatar: "{}",
    body: "{workflow.readiness.summary}",
    eyebrow: "Readiness",
    metaRows: [
      { label: "complete", value: "{workflow.readiness.completeCount} of {workflow.readiness.totalCount} checks" },
      { label: "event", value: "{workflow.recognitionWeek.name}" },
      { label: "window", value: "{workflow.recognitionWeek.daysUntil} days" },
    ],
    sections: readinessWorkspaceSections(block),
    tags: [
      { label: "status", value: "{workflow.readiness.status}" },
      { label: "event", value: "{workflow.recognitionWeek.name}" },
      { label: "updated", value: "{projection.readiness.updatedAt}" },
    ],
    title: "{workflow.readiness.pct}% ready",
    tone: "success",
  };
}

function readinessWorkspaceSections(block: AcceleratorWorkspacePreviewBlock): PortalWidgetWorkspaceSection[] {
  return [
    {
      id: "required_checks",
      label: "Required checks",
      meta: "{workflow.readiness.completeCount}/{workflow.readiness.totalCount}",
      rows: readinessCheckRows(),
      variant: "timeline",
    },
    {
      id: "source_contract",
      label: "Runtime sources",
      rows: block.mappingItems ?? readinessSourceRows(),
      variant: "rows",
    },
    {
      id: "follow_up",
      label: "Follow-up actions",
      rows: readinessActionRows(),
      variant: "pills",
    },
  ];
}

function readinessCompactRows(): PortalWidgetRow[] {
  return [
    { label: "Complete", value: "{workflow.readiness.completeCount}" },
    { label: "Pending", value: "{workflow.readiness.pendingCount}" },
  ];
}

function readinessCheckRows(): PortalWidgetRow[] {
  return [
    { label: "Profile complete", value: "{workflow.readiness.checks.profileCompleteness.detail}" },
    { label: "Documents uploaded", value: "{workflow.readiness.checks.documentUploads.detail}" },
    { label: "Speaker info", value: "{workflow.readiness.checks.speakerInfo.detail}" },
    { label: "Event RSVP", value: "{workflow.readiness.checks.eventRsvp.detail}" },
    { label: "Media assets approved", value: "{workflow.readiness.checks.mediaAssetApproval.detail}" },
  ];
}

function readinessSourceRows(): PortalWidgetRow[] {
  return [
    { label: "Profile", value: "{datapack.member.profileCompleteness}" },
    { label: "Documents", value: "{workflow.documents.approvalStatus}" },
    { label: "Speaker", value: "{datapack.speaker.infoCompleteness}" },
    { label: "Event", value: "{workflow.event.rsvpStatus}" },
    { label: "Media", value: "{workflow.media.assetsApprovalStatus}" },
  ];
}

function readinessActionRows(): PortalWidgetRow[] {
  return [
    { label: "Open profile builder", value: "{action.readiness.openProfileBuilder}" },
    { label: "Open documents", value: "{action.readiness.openDocumentUploads}" },
    { label: "Open media review", value: "{action.readiness.openMediaReview}" },
  ];
}

function readinessTokens() {
  return tokenValues([
    "{workflow.readiness.pct}",
    "{workflow.readiness.status}",
    "{workflow.readiness.completeCount}",
    "{workflow.readiness.totalCount}",
    "{workflow.readiness.pendingCount}",
    "{workflow.readiness.summary}",
    "{workflow.recognitionWeek.name}",
    "{workflow.recognitionWeek.daysUntil}",
    "{projection.readiness.updatedAt}",
    ...readinessCheckRows().flatMap((row) => [row.label, row.value]),
    ...readinessSourceRows().flatMap((row) => [row.label, row.value]),
    ...readinessActionRows().flatMap((row) => [row.label, row.value]),
  ]);
}

function tokenValues(values: readonly (string | null | undefined)[]) {
  return [...new Set(values.flatMap((value) => [...(value ?? "").matchAll(/\{([^{}]+)\}/g)].map((match) => match[1] ?? "")))].filter(Boolean);
}

export type ReadinessScorecardSidebarSurfaceModel = PortalWidgetSidebarSurfaceModel;
