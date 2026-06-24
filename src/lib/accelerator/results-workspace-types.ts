import type {
  AcceleratorRequestCycle,
  AcceleratorRequestWorkspaceItem,
} from "@/lib/accelerator/request-workspace";
import type { AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";

export type JsonRecord = Record<string, unknown>;

export type OperatorFeedFilter =
  | "all"
  | "campaigns"
  | "requests"
  | "submissions"
  | "failures";

export type OperatorFeedItemCategory =
  | "campaign_sent"
  | "campaign_scheduled"
  | "delivery_failed"
  | "request_opened"
  | "request_draft_saved"
  | "submission_received"
  | "cycle_progress"
  | "cycle_closed"
  | "profile_updated_from_submission";

export type OperatorFeedItemLink = {
  href: string;
  label: string;
};

export type OperatorFeedItem = {
  id: string;
  at: string | null;
  category: OperatorFeedItemCategory;
  summary: string;
  detail: string | null;
  filterTags: readonly OperatorFeedFilter[];
  links: readonly OperatorFeedItemLink[];
  campaignId: string | null;
  requestSlug: string | null;
  cycleKey: string | null;
  founderPortalId: string | null;
  founderName: string | null;
  startupName: string | null;
};

export type SponsorReportMetric = {
  id: string;
  label: string;
  value: string;
  detail: string;
};

export type SponsorReportHighlight = {
  id: string;
  title: string;
  summary: string;
  tone: "neutral" | "positive" | "attention";
};

export type SponsorReportCycle = {
  id: string;
  title: string;
  responseLabel: string;
  detail: string;
  href: string | null;
  statusLabel: string;
};

export type SponsorReportSpotlight = {
  id: string;
  startupName: string;
  founderName: string | null;
  headline: string | null;
  detail: string;
  href: string | null;
  stage: string | null;
  cohort: string | null;
  tags: readonly string[];
};

export type AcceleratorSponsorReport = {
  metrics: readonly SponsorReportMetric[];
  highlights: readonly SponsorReportHighlight[];
  cycles: readonly SponsorReportCycle[];
  summary: string;
  spotlights: readonly SponsorReportSpotlight[];
};

export type ResultsPortfolioRecord = {
  cohort: string | null;
  directoryProfile: AcceleratorNetworkDirectoryProfile;
  founderName: string | null;
  goals: readonly string[];
  headline: string | null;
  lastActivityAt: string | null;
  portalId: string;
  portalSlug: string;
  readinessLabel: string | null;
  readinessScore: number | null;
  revenueStatus: string | null;
  stage: string | null;
  startupName: string;
  updatedAt: string | null;
};

export type AcceleratorResultsWorkspace = {
  founderCount: number;
  generatedAt: string;
  items: readonly OperatorFeedItem[];
  counts: Record<OperatorFeedFilter, number>;
  portfolioRecords: readonly ResultsPortfolioRecord[];
  requestCount: number;
  requests: readonly AcceleratorRequestWorkspaceItem[];
  sponsorReport: AcceleratorSponsorReport;
};

export type TelemetryEventRow = {
  engagement_id: string | null;
  event_type: string | null;
  payload: JsonRecord;
  created_at: string | null;
};

export type RequestCycleLookup = {
  request: AcceleratorRequestWorkspaceItem;
  cycle: AcceleratorRequestCycle;
};
