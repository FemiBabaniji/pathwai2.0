import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type { PortfolioMutationSource } from "@/lib/accelerator/portfolio/schema";
import type { AcceleratorPortalIntakeReviewStatus } from "@/lib/accelerator/intake-review";

export type TenantControllerCapability =
  | "founder_matching"
  | "mentor_matching"
  | "cohort_gap_analysis"
  | "portfolio_search"
  | "operator_alerts"
  | "investor_shortlists";

export type TenantControllerEventKind =
  | "TENANT_INDEX_REFRESH_REQUESTED"
  | "TENANT_INDEX_RECORD_UPSERTED"
  | "TENANT_MATCHES_RECOMPUTED"
  | "TENANT_INSIGHT_PROPOSED"
  | "TENANT_PORTAL_ENRICHMENT_REQUESTED";

export type TenantControllerDispatchableEventKind =
  | "TENANT_INDEX_REFRESH_REQUESTED"
  | "TENANT_MATCHES_RECOMPUTED"
  | "TENANT_INSIGHT_PROPOSED"
  | "TENANT_PORTAL_ENRICHMENT_REQUESTED";

export type TenantControllerWritePolicy =
  | "read_only"
  | "propose_only"
  | "apply_via_portal_event";

export type TenantControllerEventActorType = "operator" | "system" | "ai";

export type TenantControllerEventActor = {
  type: TenantControllerEventActorType;
  id?: string | null;
};

export type TenantPortfolioIndexRecordStatus =
  | "draft"
  | "published"
  | "stale"
  | "archived";

export type TenantPortfolioInferenceMode = "rules" | "ai" | "hybrid";

export type TenantPortfolioIndexLink = {
  label: string;
  href: string;
  kind: "founder" | "website" | "demo" | "schedule" | "link";
};

export type TenantPortfolioIndexFieldKey =
  | "founderName"
  | "founderEmail"
  | "founderRole"
  | "founderLocation"
  | "founderBio"
  | "startupName"
  | "headline"
  | "stage"
  | "revenueStatus"
  | "industries"
  | "cohort"
  | "openTo"
  | "supportAreas"
  | "supportQuestions"
  | "mentorExpertise"
  | "expertiseOffered"
  | "peerTopics"
  | "strengths"
  | "growthAreas"
  | "goals"
  | "qualitiesSought"
  | "currentTools";

export type TenantPortfolioIndexFieldSource = {
  path: string;
  source: PortfolioMutationSource | "published_snapshot";
  updatedAt: string | null;
  confidence?: number | null;
};

export type TenantPortfolioIndexRecord = {
  tenantId: string;
  portalId: string;
  portalSlug: string;
  packetId?: string | null;
  portalSource?: string | null;
  founderName: string | null;
  founderEmail: string | null;
  founderRole: string | null;
  founderLocation: string | null;
  founderBio: string | null;
  startupName: string;
  headline: string | null;
  stage: string | null;
  revenueStatus: string | null;
  industries: readonly string[];
  cohort: string | null;
  openTo: readonly string[];
  supportAreas: readonly string[];
  supportQuestions: readonly string[];
  mentorExpertise: readonly string[];
  expertiseOffered: readonly string[];
  peerTopics: readonly string[];
  strengths: readonly string[];
  growthAreas: readonly string[];
  goals: readonly string[];
  qualitiesSought: readonly string[];
  currentTools: readonly string[];
  links: readonly TenantPortfolioIndexLink[];
  readinessScore: number | null;
  readinessLabel: string | null;
  founderClaimed: boolean;
  status: TenantPortfolioIndexRecordStatus;
  updatedAt: string | null;
  publishedAt: string | null;
  lastActivityAt: string | null;
  intakeReviewStatus?: AcceleratorPortalIntakeReviewStatus | null;
  fieldSources?: Partial<Record<TenantPortfolioIndexFieldKey, TenantPortfolioIndexFieldSource>>;
  rawDataPack?: AcceleratorDataPack | null;
};

export type TenantPortfolioIndexTenant = {
  id: string;
  slug: string;
  name: string;
  hostname: string | null;
};

export type TenantPortfolioIndexStalenessSignal = {
  kind: "projection_published_runtime_gap";
  thresholdMs: number;
  projectionGeneratedAt: string | null;
  latestPublishedRuntimeUpdatedAt: string | null;
  gapMs: number | null;
  exceededThreshold: boolean;
  fallbackToPublishedRuntime: boolean;
};

export type TenantPortfolioIndex = {
  tenant: TenantPortfolioIndexTenant;
  generatedAt: string | null;
  source: "published_snapshot" | "controller_projection";
  records: readonly TenantPortfolioIndexRecord[];
  recordCount: number;
  stalenessSignal?: TenantPortfolioIndexStalenessSignal | null;
};

export type TenantFounderMatchEdge = {
  tenantId: string;
  sourcePortalId: string;
  targetPortalId: string;
  score: number;
  matchedSignals: readonly string[];
  reasons: readonly string[];
  generatedAt: string | null;
  inferenceMode: TenantPortfolioInferenceMode;
  inferenceProvider?: string | null;
  inferenceModel?: string | null;
  confidence?: number | null;
};

export type TenantMentorAvailability = "available" | "limited" | "paused";

export type TenantMentorProfile = {
  tenantId: string;
  mentorId: string;
  mentorName: string;
  headline: string | null;
  industries: readonly string[];
  expertise: readonly string[];
  strengths: readonly string[];
  topics: readonly string[];
  compatibleStages: readonly string[];
  availability: TenantMentorAvailability;
  capacity: number | null;
  updatedAt: string | null;
};

export type TenantMentorMatchEdge = {
  tenantId: string;
  founderPortalId: string;
  mentorId: string;
  score: number;
  matchedSignals: readonly string[];
  reasons: readonly string[];
  generatedAt: string | null;
  inferenceMode: TenantPortfolioInferenceMode;
  confidence?: number | null;
};

export type TenantControllerInsight = {
  tenantId: string;
  capability: TenantControllerCapability;
  title: string;
  summary: string;
  priority: "low" | "medium" | "high";
  relatedPortalIds: readonly string[];
  generatedAt: string | null;
  inferenceMode: TenantPortfolioInferenceMode;
};

export type TenantControllerRecommendation = {
  tenantId: string;
  capability: TenantControllerCapability;
  action: string;
  rationale: string;
  relatedPortalIds: readonly string[];
  targetWidgetId?: string | null;
  generatedAt: string | null;
  writePolicy: TenantControllerWritePolicy;
  confidence?: number | null;
};
