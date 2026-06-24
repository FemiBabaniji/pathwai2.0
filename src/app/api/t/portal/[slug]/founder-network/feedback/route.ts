import { dispatchFounderMatchFeedback } from "@/lib/accelerator/portfolio/dispatch-founder-match-feedback";
import { loadFounderPortalEditingSession } from "@/lib/accelerator/founder-portal-session";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import { createFounderNetworkFeedbackPostHandler } from "@/lib/public-runtime/shared/founder-network-feedback-route";

export const POST = createFounderNetworkFeedbackPostHandler({
  loadFounderPortalEditingSession,
  loadTenantPortfolioIndex,
  dispatchFounderMatchFeedback,
});
