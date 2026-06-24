import type {
  ImmigrationWorkspaceMacroStageKey,
  ImmigrationPortalWidgetId,
  ImmigrationWorkspaceStageKey,
} from "./types";

export const IMMIGRATION_STAGE_DEFINITIONS: ReadonlyArray<{
  key: ImmigrationWorkspaceStageKey;
  macroStageKey: ImmigrationWorkspaceMacroStageKey;
  label: string;
  ownerSummary: string;
}> = [
  { key: "eligibility_assessment", macroStageKey: "assessment", label: "Eligibility assessment", ownerSummary: "We are confirming pathway fit and missing facts." },
  { key: "profile_preparation", macroStageKey: "assessment", label: "Profile preparation", ownerSummary: "We are preparing the case profile and personal details." },
  { key: "pool_active", macroStageKey: "assessment", label: "Pool active", ownerSummary: "The profile is active and we are monitoring the pool." },
  { key: "ita_received", macroStageKey: "documents", label: "ITA received", ownerSummary: "An invitation to apply has landed and evidence collection is underway." },
  { key: "eapr_preparation", macroStageKey: "documents", label: "eAPR preparation", ownerSummary: "We are finalizing documents and declarations." },
  { key: "submitted_to_ircc", macroStageKey: "submission", label: "Submitted to IRCC", ownerSummary: "The application package has been filed." },
  { key: "aor_received", macroStageKey: "submission", label: "AOR received", ownerSummary: "Acknowledgement of receipt has been recorded." },
  { key: "medicals_and_biometrics", macroStageKey: "aftercare", label: "Medicals and biometrics", ownerSummary: "Follow-on appointment steps are being coordinated." },
  { key: "background_processing", macroStageKey: "aftercare", label: "Background processing", ownerSummary: "We are tracking IRCC processing and any follow-up." },
  { key: "decision_received", macroStageKey: "aftercare", label: "Decision received", ownerSummary: "We are reviewing the decision package." },
  { key: "copr_and_landing", macroStageKey: "aftercare", label: "COPR and landing", ownerSummary: "Final landing preparation is underway." },
  { key: "closed", macroStageKey: "aftercare", label: "Closed", ownerSummary: "The matter has been closed." },
];

export const IMMIGRATION_DEFAULT_WIDGET_LAYOUT: ReadonlyArray<{
  type: ImmigrationPortalWidgetId;
  key: string;
  span: 2 | 3 | 4 | 6;
  order: number;
  stageKey: ImmigrationWorkspaceStageKey;
  summary: string;
}> = [
  { type: "consultant_note", key: "note_from_consultant", span: 6, order: 1, stageKey: "eligibility_assessment", summary: "Consultant note pinned to the workspace top row." },
  { type: "case_summary", key: "your_case", span: 4, order: 2, stageKey: "eligibility_assessment", summary: "Matter summary and current case posture." },
  { type: "action_items", key: "for_you_to_do", span: 2, order: 3, stageKey: "eligibility_assessment", summary: "Action registry for open client requests." },
  { type: "stage_overview", key: "application_stages", span: 3, order: 4, stageKey: "eligibility_assessment", summary: "Stage engine overview and blockers." },
  { type: "document_list", key: "documents", span: 3, order: 5, stageKey: "eligibility_assessment", summary: "Required and uploaded evidence." },
  { type: "glance_metrics", key: "at_a_glance", span: 2, order: 6, stageKey: "eligibility_assessment", summary: "Compact case metrics." },
  { type: "appointment_scheduler", key: "book_a_call", span: 2, order: 7, stageKey: "eligibility_assessment", summary: "Booking flow for calls and appointments." },
  { type: "family_checklist", key: "family_checklist", span: 2, order: 8, stageKey: "eligibility_assessment", summary: "Family member completeness and switching." },
  { type: "activity_feed", key: "recent_activity", span: 3, order: 9, stageKey: "submitted_to_ircc", summary: "Recent activity log." },
  { type: "journey_timeline", key: "journey_timeline", span: 6, order: 10, stageKey: "submitted_to_ircc", summary: "End-to-end immigration timeline." },
];

export function macroStageLabel(value: ImmigrationWorkspaceMacroStageKey) {
  switch (value) {
    case "assessment":
      return "Assessment";
    case "documents":
      return "Documents";
    case "submission":
      return "Submission";
    case "aftercare":
      return "Aftercare";
    default:
      return "Stage";
  }
}

export function findImmigrationStageDefinition(stageKey: ImmigrationWorkspaceStageKey) {
  return IMMIGRATION_STAGE_DEFINITIONS.find((stage) => stage.key === stageKey) ?? IMMIGRATION_STAGE_DEFINITIONS[0];
}

export function immigrationStageSortOrder(stageKey: ImmigrationWorkspaceStageKey | null | undefined) {
  if (!stageKey) return Number.MAX_SAFE_INTEGER;
  const index = IMMIGRATION_STAGE_DEFINITIONS.findIndex((stage) => stage.key === stageKey);
  return index >= 0 ? index + 1 : Number.MAX_SAFE_INTEGER;
}
