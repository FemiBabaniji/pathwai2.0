import type { SupabaseClient } from "@supabase/supabase-js";
import { ANALYTICS_HEALTH_EVENT_TYPES } from "@/lib/accelerator/analytics-health";
import {
  buildUpdatedAcceleratorPortalStateWriteBundle,
  type AcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";
import type {
  PortfolioMatchFeedback,
  PortfolioMatchOutcome,
} from "./schema";
import {
  applyPortfolioMatchFeedbackMutation,
  getPortfolioMatchFeedback,
} from "./provenance";
import { applyAtomicAcceleratorPortalMutation } from "./apply-atomic-accelerator-portal-mutation";

export type DispatchFounderMatchFeedbackResult = {
  feedback: PortfolioMatchFeedback;
  portalState: unknown;
  updatedAt: string;
  eventId: string | null;
};

export async function dispatchFounderMatchFeedback(args: {
  db: SupabaseClient;
  context: AcceleratorPortalContext;
  actorId: string;
  sourcePortalId: string;
  targetPortalId: string;
  targetFounderName?: string | null;
  targetStartupName?: string | null;
  outcome: PortfolioMatchOutcome;
  note?: string | null;
  at?: string | null;
}) : Promise<DispatchFounderMatchFeedbackResult> {
  const updatedAt = args.at ?? new Date().toISOString();
  const nextPortfolioState = applyPortfolioMatchFeedbackMutation({
    storedState: args.context.snapshot.portfolioState ?? null,
    sourcePortalId: args.sourcePortalId,
    targetPortalId: args.targetPortalId,
    targetFounderName: args.targetFounderName ?? null,
    targetStartupName: args.targetStartupName ?? null,
    outcome: args.outcome,
    note: args.note ?? null,
    at: updatedAt,
  });
  const feedback = getPortfolioMatchFeedback({
    storedState: nextPortfolioState,
    sourcePortalId: args.sourcePortalId,
    targetPortalId: args.targetPortalId,
  });

  if (!feedback) {
    throw new Error("Failed to persist founder match feedback");
  }

  const portalStateBundle = buildUpdatedAcceleratorPortalStateWriteBundle({
    context: args.context,
    portalName: args.context.portal.name,
    updateSource: "founder_portal_update",
    portfolioState: nextPortfolioState,
  });
  const { portalState, portalStateGated } = portalStateBundle;
  const tenantId = typeof args.context.portal.tenant_id === "string"
    ? args.context.portal.tenant_id
    : null;
  if (!tenantId) {
    throw new Error("Portal tenant could not be resolved for founder match feedback");
  }

  const eventType = ANALYTICS_HEALTH_EVENT_TYPES.FOUNDER_NETWORK_OUTCOME_RECORDED;
  const mutationResult = await applyAtomicAcceleratorPortalMutation({
    db: args.db,
    engagementId: args.context.portal.id,
    tenantId,
    portalState,
    portalStateGated,
    events: [
      {
        eventType,
        payload: {
          sourcePortalId: args.sourcePortalId,
          targetPortalId: args.targetPortalId,
          targetFounderName: feedback.targetFounderName,
          targetStartupName: feedback.targetStartupName,
          outcome: args.outcome,
          note: feedback.note ?? null,
          feedback,
        },
        actorId: args.actorId,
        actorType: "user",
      },
    ],
    backgroundJobs: [
      {
        jobType: "accelerator.analytics-health.refresh",
        payload: {
          tenantId,
          portalId: args.context.portal.id,
          reason: eventType,
          triggerEventType: eventType,
        },
        tenantId,
        idempotencyKey: `accelerator.analytics-health.refresh:${args.context.portal.id}:${args.targetPortalId}:${args.outcome}:${updatedAt}`,
      },
    ],
  });

  return {
    feedback,
    portalState,
    updatedAt,
    eventId: mutationResult.eventIds[0] ?? null,
  };
}
