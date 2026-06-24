export const FOUNDER_SUPPORT_AREA_OPTIONS = [
  "Product Development/Tech Strategy",
  "Go-to-Market/Sales Strategy",
  "Marketing/Branding/PR",
  "Business Model/Pricing",
  "Financial Planning/Fundraising",
  "Legal",
  "Team Building/HR",
  "Operations/Project Management",
  "Market Research",
  "Pitching/Storytelling",
  "Other",
] as const;

export const APPAREL_SIZE_OPTIONS = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "2XL",
  "3XL",
] as const;

export const STARTUP_STAGE_OPTIONS = [
  "Idea",
  "Prototype",
  "MVP",
  "Pilot",
  "Revenue-generating",
  "Scaling",
] as const;

export const REVENUE_STATUS_OPTIONS = [
  "Pre-revenue",
  "Pilot revenue",
  "Early recurring revenue",
  "Growing revenue",
] as const;

export const FOUNDER_INTAKE_REQUIRED_KEYS = [
  "firstName",
  "lastName",
  "email",
  "contactPhoneNumber",
  "mailingAddress",
  "cohortAcceptedInto",
  "uoftStudentNumberAndAffiliation",
  "founderBio",
  "founderStrengths",
  "founderGrowthAreas",
  "startupName",
  "industryAffiliation",
  "incorporated",
  "startupMailingAddress",
  "companyVisionMission",
  "companyBioElevatorPitch",
  "businessModel",
  "externalFunding",
  "startupStage",
  "revenueStatus",
  "topGoals",
  "milestones",
  "challenges",
  "supportRanking",
  "biggestHurdle",
  "supportQuestions",
  "technicalSupportNeeded",
  "mentorExpertiseNeeded",
  "learningPreference",
  "resourceGaps",
  "legalCounselStatus",
  "legalSupportType",
  "expertiseAreas",
  "peerAdviceTopics",
  "giveHelpStyle",
  "openToSelections",
  "founderQualitiesSought",
  "founderQualitiesDetails",
  "workingStyle",
  "personalDevelopmentGoals",
  "wellbeingSupport",
  "feedbackApproach",
  "successfulProgramExperience",
  "programExpectations",
  "priorAcceleratorPrograms",
  "hoursPerWeek",
  "absences",
  "virtualDays",
  "virtualTimes",
  "virtualAccessibility",
  "inPersonDays",
  "inPersonTimes",
  "inPersonAccessibility",
  "currentTools",
  "shirtSize",
  "crewneckSize",
  "dietaryRestrictions",
] as const;

export type FounderIntakeRequiredKey = (typeof FOUNDER_INTAKE_REQUIRED_KEYS)[number];

export type AcceleratorIntakePayload = {
  startupName?: unknown;
  oneLiner?: unknown;
  overview?: unknown;
  problem?: unknown;
  solution?: unknown;
  market?: unknown;
  stage?: unknown;
  startupStage?: unknown;
  location?: unknown;
  founded?: unknown;
  teamSize?: unknown;
  website?: unknown;
  demoUrl?: unknown;
  founderName?: unknown;
  founderEmail?: unknown;
  founderRole?: unknown;
  founderBio?: unknown;
  founderLocation?: unknown;
  founderLink?: unknown;
  pitchSummary?: unknown;
  ask?: unknown;
  traction?: unknown;
  revenueStatus?: unknown;
  deckUrl?: unknown;
  deckLabel?: unknown;
  metrics?: unknown;
  founders?: unknown;
  teamMembers?: unknown;
  advisors?: unknown;
  resources?: unknown;
  fleetId?: unknown;
  firstName?: unknown;
  lastName?: unknown;
  email?: unknown;
  contactPhoneNumber?: unknown;
  mailingAddress?: unknown;
  personalSocialMediaHandles?: unknown;
  cohortAcceptedInto?: unknown;
  uoftStudentNumberAndAffiliation?: unknown;
  founderStrengthsAndGaps?: unknown;
  founderStrengths?: unknown;
  founderGrowthAreas?: unknown;
  companyName?: unknown;
  industryAffiliation?: unknown;
  companyWebsite?: unknown;
  companySocialMediaHandles?: unknown;
  incorporated?: unknown;
  startupMailingAddress?: unknown;
  companyVisionMission?: unknown;
  companyBioElevatorPitch?: unknown;
  businessModel?: unknown;
  externalFunding?: unknown;
  topGoals?: unknown;
  milestones?: unknown;
  challenges?: unknown;
  supportRanking?: unknown;
  biggestHurdle?: unknown;
  supportQuestions?: unknown;
  technicalSupportNeeded?: unknown;
  mentorExpertiseNeeded?: unknown;
  learningPreference?: unknown;
  resourceGaps?: unknown;
  legalCounselStatus?: unknown;
  legalSupportType?: unknown;
  expertiseAreas?: unknown;
  peerAdviceTopics?: unknown;
  giveHelpStyle?: unknown;
  openToSelections?: unknown;
  openTo?: unknown;
  founderQualitiesSought?: unknown;
  founderQualitiesDetails?: unknown;
  workingStyle?: unknown;
  personalDevelopmentGoals?: unknown;
  wellbeingSupport?: unknown;
  feedbackApproach?: unknown;
  successfulProgramExperience?: unknown;
  programExpectations?: unknown;
  priorAcceleratorPrograms?: unknown;
  hoursPerWeek?: unknown;
  absences?: unknown;
  virtualDays?: unknown;
  virtualTimes?: unknown;
  virtualAccessibility?: unknown;
  inPersonDays?: unknown;
  inPersonTimes?: unknown;
  inPersonAccessibility?: unknown;
  currentTools?: unknown;
  shirtSize?: unknown;
  crewneckSize?: unknown;
  dietaryRestrictions?: unknown;
};
