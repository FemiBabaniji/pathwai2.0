import type {
  TenantControllerCapability,
  TenantControllerDispatchableEventKind,
  TenantControllerEventActor,
  TenantControllerInsight,
  TenantControllerRecommendation,
  TenantControllerWritePolicy,
  TenantFounderMatchEdge,
  TenantPortfolioIndex,
  TenantPortfolioIndexTenant,
} from "./schema-base";

export type TenantIndexRefreshRequestedPayload = {
  reason: string;
};

export type TenantMatchesRecomputedPayload = {
  matchCount: number;
  recordCount: number;
};

export type TenantInsightProposedPayload = {
  capability: TenantControllerCapability;
  title: string;
  summary: string;
  priority: TenantControllerInsight["priority"];
};

export type TenantPortalEnrichmentRequestedPayload = {
  capability: TenantControllerCapability;
  action: string;
  rationale: string;
  targetPortalId: string;
  targetWidgetId?: string | null;
};

type TenantControllerEventRequestBase = {
  tenantId: string;
  kind: TenantControllerDispatchableEventKind;
  actor: TenantControllerEventActor;
  summary: string;
  relatedPortalIds: readonly string[];
  targetPortalIds: readonly string[];
  generatedAt: string | null;
  writePolicy: TenantControllerWritePolicy;
};

export type TenantIndexRefreshRequestedEventRequest = TenantControllerEventRequestBase & {
  kind: "TENANT_INDEX_REFRESH_REQUESTED";
  payload: TenantIndexRefreshRequestedPayload;
};

export type TenantMatchesRecomputedEventRequest = TenantControllerEventRequestBase & {
  kind: "TENANT_MATCHES_RECOMPUTED";
  payload: TenantMatchesRecomputedPayload;
};

export type TenantInsightProposedEventRequest = TenantControllerEventRequestBase & {
  kind: "TENANT_INSIGHT_PROPOSED";
  payload: TenantInsightProposedPayload;
};

export type TenantPortalEnrichmentRequestedEventRequest = TenantControllerEventRequestBase & {
  kind: "TENANT_PORTAL_ENRICHMENT_REQUESTED";
  payload: TenantPortalEnrichmentRequestedPayload;
};

export type TenantControllerEventRequest =
  | TenantIndexRefreshRequestedEventRequest
  | TenantMatchesRecomputedEventRequest
  | TenantInsightProposedEventRequest
  | TenantPortalEnrichmentRequestedEventRequest;

export type TenantControllerEventDispatchResult =
  | {
      ok: true;
      tenantId: string;
      kind: TenantControllerDispatchableEventKind;
      writePolicy: TenantControllerWritePolicy;
      applied: boolean;
      proposed: boolean;
      eventIds: readonly string[];
      relatedPortalIds: readonly string[];
      targetPortalIds: readonly string[];
    }
  | {
      ok: false;
      status: number;
      error: string;
      tenantId: string;
      kind: TenantControllerDispatchableEventKind;
      writePolicy: TenantControllerWritePolicy;
    };

export type TenantControllerCapabilitySnapshot = {
  capability: TenantControllerCapability;
  status: "idle" | "ready" | "stale" | "failed";
  refreshedAt: string | null;
  recordCount: number;
};

export type TenantControllerSnapshot = {
  tenant: TenantPortfolioIndexTenant;
  index: TenantPortfolioIndex;
  capabilities: readonly TenantControllerCapabilitySnapshot[];
  matches: readonly TenantFounderMatchEdge[];
  insights: readonly TenantControllerInsight[];
  recommendations: readonly TenantControllerRecommendation[];
};
