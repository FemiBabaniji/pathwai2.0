import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  FounderQuestionnaireDefinition,
  PortfolioFounderRequest,
} from "@/lib/accelerator/portfolio/schema";
import { applyAtomicAcceleratorPortalMutation } from "@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation";
import {
  buildUpdatedAcceleratorPortalStateWriteBundle,
  type AcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";

export async function dispatchFounderRequestOpened(args: {
  db: SupabaseClient;
  context: AcceleratorPortalContext;
  request: PortfolioFounderRequest;
  questionnaire: FounderQuestionnaireDefinition | null;
  actorId: string | null;
  actorType?: "user" | "system";
  at?: string | null;
  metadata?: Record<string, unknown>;
}) {
  const tenantId = typeof args.context.portal.tenant_id === "string"
    ? args.context.portal.tenant_id
    : null;
  if (!tenantId) {
    throw new Error("Portal tenant could not be resolved for founder request open tracking");
  }

  const openedAt = args.at ?? new Date().toISOString();
  const portalStateBundle = buildUpdatedAcceleratorPortalStateWriteBundle({
    context: args.context,
    updateSource: "founder_portal_update",
  });
  const { portalState, portalStateGated } = portalStateBundle;

  await applyAtomicAcceleratorPortalMutation({
    db: args.db,
    engagementId: args.context.portal.id,
    tenantId,
    portalName: args.context.portal.name,
    portalState,
    portalStateGated,
    events: [
      {
        eventType: "founder_request_opened",
        payload: {
          requestId: args.request.id,
          campaignId: args.request.campaignId,
          questionnaireId: args.questionnaire?.id ?? args.request.questionnaireId ?? null,
          requestTitle: args.request.title,
          questionnaireTitle: args.questionnaire?.title ?? null,
          targetWidgetId: args.request.targetWidgetId ?? null,
          openedAt,
          summary: `Founder opened ${args.request.title}.`,
          metadata: args.metadata ?? {},
        },
        actorId: args.actorId,
        actorType: args.actorType ?? "user",
      },
    ],
  });

  return {
    openedAt,
  };
}
