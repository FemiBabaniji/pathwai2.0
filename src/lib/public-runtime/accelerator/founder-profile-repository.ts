import { type FounderEditableWidgetId, type FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import { loadFounderPortalEditingSession } from "@/lib/accelerator/founder-portal-session";
import {
  buildPortfolioContextSubmission,
  buildPortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio/contextualization";
import { dispatchFounderContextSubmission } from "@/lib/accelerator/portfolio/dispatch-founder-context-submission";
import { dispatchFounderProfileMutation } from "@/lib/accelerator/portfolio/dispatch-founder-profile-mutation";
import {
  buildPortfolioSourceMetadata,
  resolvePortfolioMutationPersistenceMode,
} from "@/lib/accelerator/portfolio/source-policy";
import { getPortalServiceRoleDb } from "@/lib/public-runtime/shared/boundary";

export type AcceleratorFounderProfileSessionResult = Awaited<ReturnType<typeof loadFounderPortalEditingSession>>;
export type AcceleratorFounderProfileMutationResult = Awaited<ReturnType<typeof dispatchFounderProfileMutation>>;

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function resolveStartupName(args: {
  currentDraft: FounderProfileDraft;
  context: Omit<Parameters<typeof dispatchFounderProfileMutation>[0], "db">["context"];
}) {
  return readString(args.currentDraft.startupName)
    ?? readString(args.context.portal?.name)
    ?? "Founder profile";
}

export async function loadAcceleratorFounderProfileEditingSession(args: Omit<Parameters<typeof loadFounderPortalEditingSession>[0], "db">) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    return {
      ok: false,
      status: 500,
      error: "Database not configured",
    } satisfies Extract<AcceleratorFounderProfileSessionResult, { ok: false }>;
  }

  return loadFounderPortalEditingSession({
    db,
    ...args,
  });
}

export async function dispatchAcceleratorFounderProfileMutationWithRepository(args: Omit<Parameters<typeof dispatchFounderProfileMutation>[0], "db">) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    throw new Error("Database not configured");
  }

  if (resolvePortfolioMutationPersistenceMode(args.source) === "proposal_required") {
    const sourceMetadata = buildPortfolioSourceMetadata(args.source);
    const submission = buildPortfolioContextSubmission({
      portalId: args.context.portal.id,
      actorId: args.actorId,
      actorType: "founder",
      kind: "update",
      widgetId: args.widgetId,
      text: args.summary,
      metadata: {
        visibilityScope: "publishable_to_portal",
        ...sourceMetadata,
        queuedFrom: "founder_profile_repository",
        requestedEventType: args.eventType,
      },
      at: args.at ?? null,
    });
    const proposal = buildPortfolioEnrichmentProposal({
      portalId: args.context.portal.id,
      submission,
      currentDraft: args.currentDraft,
      updates: args.updates,
      metadata: {
        visibilityScope: "publishable_to_portal",
        ...sourceMetadata,
        queuedFrom: "founder_profile_repository",
      },
    });
    const result = await dispatchFounderContextSubmission({
      db,
      context: args.context,
      submission,
      proposal,
      actorId: args.actorId,
    });

    return {
      nextProfile: args.currentDraft,
      portalState: result.portalState,
      startupName: resolveStartupName({
        currentDraft: args.currentDraft,
        context: args.context,
      }),
      changedCanonicalPaths: proposal.changes.map((change) => change.canonicalPath),
      updatedAt: result.updatedAt,
      eventId: result.proposalEventId ?? result.submissionEventId,
    } satisfies AcceleratorFounderProfileMutationResult;
  }

  return dispatchFounderProfileMutation({
    db,
    ...args,
  });
}

export type { FounderEditableWidgetId, FounderProfileDraft };
