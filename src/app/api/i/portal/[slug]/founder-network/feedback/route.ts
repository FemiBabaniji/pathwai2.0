import { dispatchFounderMatchFeedback } from "@/lib/immigration/portfolio/dispatch-founder-match-feedback";
import { loadFounderPortalEditingSession } from "@/lib/immigration/founder-portal-session";
import { loadTenantPortfolioIndex } from "@/lib/immigration/tenant-controller";
import { createFounderNetworkFeedbackPostHandler } from "@/lib/public-runtime/shared/founder-network-feedback-route";

export const POST = createFounderNetworkFeedbackPostHandler({
  loadFounderPortalEditingSession,
  loadTenantPortfolioIndex,
  dispatchFounderMatchFeedback,
});
