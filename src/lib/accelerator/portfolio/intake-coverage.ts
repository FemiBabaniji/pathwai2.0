import type { FounderIntakeRequiredKey } from "@/lib/accelerator/intake/mapping";
import { FOUNDER_INTAKE_REQUIRED_KEYS } from "@/lib/accelerator/intake/mapping";
import { PHASE_ONE_WIDGET_DEFINITIONS } from "./widget-definitions";

export type PortfolioIntakeCoverageStatus =
  | "rendered_in_portfolio"
  | "stored_for_operator_only"
  | "stored_for_automation_only"
  | "intentionally_not_supported";

export const PORTFOLIO_INTAKE_COVERAGE = {
  firstName: "rendered_in_portfolio",
  lastName: "rendered_in_portfolio",
  email: "rendered_in_portfolio",
  contactPhoneNumber: "rendered_in_portfolio",
  mailingAddress: "rendered_in_portfolio",
  cohortAcceptedInto: "rendered_in_portfolio",
  uoftStudentNumberAndAffiliation: "stored_for_operator_only",
  founderBio: "rendered_in_portfolio",
  founderStrengths: "rendered_in_portfolio",
  founderGrowthAreas: "rendered_in_portfolio",
  startupName: "rendered_in_portfolio",
  industryAffiliation: "rendered_in_portfolio",
  incorporated: "stored_for_operator_only",
  startupMailingAddress: "stored_for_operator_only",
  companyVisionMission: "stored_for_operator_only",
  companyBioElevatorPitch: "rendered_in_portfolio",
  businessModel: "rendered_in_portfolio",
  externalFunding: "stored_for_operator_only",
  startupStage: "rendered_in_portfolio",
  revenueStatus: "rendered_in_portfolio",
  topGoals: "rendered_in_portfolio",
  milestones: "rendered_in_portfolio",
  challenges: "stored_for_operator_only",
  supportRanking: "rendered_in_portfolio",
  biggestHurdle: "stored_for_operator_only",
  supportQuestions: "rendered_in_portfolio",
  technicalSupportNeeded: "stored_for_operator_only",
  mentorExpertiseNeeded: "rendered_in_portfolio",
  learningPreference: "stored_for_operator_only",
  resourceGaps: "stored_for_operator_only",
  legalCounselStatus: "stored_for_operator_only",
  legalSupportType: "stored_for_operator_only",
  expertiseAreas: "stored_for_operator_only",
  peerAdviceTopics: "stored_for_operator_only",
  giveHelpStyle: "stored_for_operator_only",
  openToSelections: "rendered_in_portfolio",
  founderQualitiesSought: "rendered_in_portfolio",
  founderQualitiesDetails: "rendered_in_portfolio",
  workingStyle: "stored_for_operator_only",
  personalDevelopmentGoals: "rendered_in_portfolio",
  wellbeingSupport: "stored_for_operator_only",
  feedbackApproach: "stored_for_operator_only",
  successfulProgramExperience: "stored_for_operator_only",
  programExpectations: "stored_for_operator_only",
  priorAcceleratorPrograms: "stored_for_operator_only",
  hoursPerWeek: "stored_for_operator_only",
  absences: "stored_for_operator_only",
  virtualDays: "stored_for_operator_only",
  virtualTimes: "stored_for_operator_only",
  virtualAccessibility: "stored_for_operator_only",
  inPersonDays: "stored_for_operator_only",
  inPersonTimes: "stored_for_operator_only",
  inPersonAccessibility: "stored_for_operator_only",
  currentTools: "stored_for_automation_only",
  shirtSize: "stored_for_operator_only",
  crewneckSize: "stored_for_operator_only",
  dietaryRestrictions: "stored_for_operator_only",
} as const satisfies Record<FounderIntakeRequiredKey, PortfolioIntakeCoverageStatus>;

export function getPortfolioIntakeCoverageStatus(key: FounderIntakeRequiredKey) {
  return PORTFOLIO_INTAKE_COVERAGE[key];
}

export function listUnclassifiedPortfolioIntakeFields() {
  return FOUNDER_INTAKE_REQUIRED_KEYS.filter((key) => !(key in PORTFOLIO_INTAKE_COVERAGE));
}

export function listPilotWidgetCoverageGaps() {
  const renderedFields = new Set<FounderIntakeRequiredKey>(
    PHASE_ONE_WIDGET_DEFINITIONS.flatMap((definition) => [...definition.intakeFields] as unknown as FounderIntakeRequiredKey[]),
  );

  return [...renderedFields].filter((field) => PORTFOLIO_INTAKE_COVERAGE[field] !== "rendered_in_portfolio");
}
