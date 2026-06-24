import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";

export type FounderHistoryPortalStateRecord = {
  portalId: string;
  portfolioState: PortfolioStoredState | null;
};

export type FounderHistoryEngagementEvent = {
  id: string;
  portalId: string;
  eventType: string | null;
  payload: unknown;
  createdAt: string | null;
};
