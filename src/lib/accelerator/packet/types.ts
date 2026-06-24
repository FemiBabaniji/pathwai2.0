import type {
  AcceleratorMetricCard,
  AcceleratorRenderableSection,
  AcceleratorResourceCard,
  AcceleratorTeamCard,
} from "@/lib/accelerator/sections/types";
import type { FounderBackgroundEntry } from "@/lib/accelerator/founder-background";
import type {
  PortfolioContextSubmissionKind,
  PortfolioContextVisibilityScope,
  PortfolioEnrichmentProposalStatus,
  FounderQuestionnaireDraft,
  FounderQuestionnaireResponse,
} from "@/lib/accelerator/portfolio/schema";

export type AcceleratorFounderProfile = {
  name: string | null;
  role: string | null;
  email: string | null;
  phone: string | null;
  bio: string | null;
  experience: FounderBackgroundEntry[];
  education: FounderBackgroundEntry[];
  location: string | null;
  link: string | null;
  imageUrl: string | null;
  identityGradientKey: string | null;
};

export type AcceleratorStartupProfile = {
  name: string;
  companyName: string | null;
  oneLiner: string | null;
  overview: string | null;
  problem: string | null;
  solution: string | null;
  market: string | null;
  stage: string | null;
  location: string | null;
  founded: string | null;
  teamSize: string | null;
  website: string | null;
  demoUrl: string | null;
  logoUrl: string | null;
  vision: string | null;
  businessModel: string | null;
  industries: string[];
  socialHandles: string[];
  incorporated: string | null;
  externalFunding: string | null;
};

export type AcceleratorPitchProfile = {
  summary: string | null;
  ask: string | null;
  deckSummary: string | null;
};

export type AcceleratorTractionProfile = {
  summary: string | null;
  revenueStatus: string | null;
  metrics: AcceleratorMetricCard[];
};

export type AcceleratorDocumentsProfile = {
  deck: AcceleratorResourceCard | null;
  resources: AcceleratorResourceCard[];
};

export type AcceleratorProgramProfile = {
  cohort: string | null;
  goals: string[];
  milestones: string[];
  challenges: string | null;
  successDefinition: string | null;
  expectations: string | null;
};

export type AcceleratorNetworkingProfile = {
  openTo: string[];
  supportAreas: string[];
  supportQuestions: string[];
  biggestHurdle: string | null;
  mentorExpertise: string[];
  learningPreference: string | null;
  resourceGaps: string | null;
  strengths: string[];
  growthAreas: string[];
  expertiseOffered: string[];
  peerTopics: string[];
  giveHelpStyle: string | null;
  qualitiesSought: string[];
  qualitiesContext: string | null;
  workingStyle: string | null;
  personalDevelopmentGoals: string[];
  feedbackApproach: string | null;
  currentTools: string[];
};

export type AcceleratorFleetContext = {
  id: string | null;
  slug: string | null;
  name: string | null;
  cohort: string | null;
  program: string | null;
};

export type AcceleratorBrandingContext = {
  tenantName: string | null;
  accentColor: string | null;
  logoUrl: string | null;
};

export type AcceleratorQuestionnaireProfile = {
  drafts: FounderQuestionnaireDraft[];
  responses: FounderQuestionnaireResponse[];
};

export type AcceleratorContextLedgerEntryKind = PortfolioContextSubmissionKind | "summary";

export type AcceleratorContextLedgerEntry = {
  submissionId: string;
  proposalId: string | null;
  createdAt: string;
  kind: AcceleratorContextLedgerEntryKind;
  visibilityScope: PortfolioContextVisibilityScope;
  proposalStatus: PortfolioEnrichmentProposalStatus | null;
  widgetLabel: string | null;
  note: string | null;
  fileRef: string | null;
  proposalSummary: string | null;
  proposedFields: string[];
  blockStream?: {
    version: number;
    streamKind: string;
    headHash: string | null;
    tokenCount: number;
    lines: string[];
  } | null;
};

export type AcceleratorConflictMarker = {
  kind: "operator_override";
  canonicalPath: string;
  fieldLabel: string;
  widgetLabel: string | null;
  currentSourceLabel: string;
  updatedAt: string | null;
};

export type AcceleratorDataPack = {
  founder: AcceleratorFounderProfile;
  startup: AcceleratorStartupProfile;
  pitch: AcceleratorPitchProfile;
  traction: AcceleratorTractionProfile;
  program: AcceleratorProgramProfile;
  networking: AcceleratorNetworkingProfile;
  team: {
    founders: AcceleratorTeamCard[];
    members: AcceleratorTeamCard[];
    advisors: AcceleratorTeamCard[];
  };
  documents: AcceleratorDocumentsProfile;
  fleet: AcceleratorFleetContext;
  branding: AcceleratorBrandingContext;
  questionnaires?: AcceleratorQuestionnaireProfile;
  contextLedger?: AcceleratorContextLedgerEntry[];
  conflictMarkers?: AcceleratorConflictMarker[];
};

export type AcceleratorPresentation = {
  title: string;
  subtitle: string | null;
  readinessScore: number;
  readinessLabel: string;
  sections: AcceleratorRenderableSection[];
};
