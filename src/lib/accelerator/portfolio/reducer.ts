import {
  buildFounderPortalPatchFromDraft,
  buildFounderProfileDraft,
  mergeFounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import {
  compactPortfolioStrings,
} from "./schema";
import type {
  AcceleratorDataPack,
  AcceleratorPresentation,
} from "@/lib/accelerator/packet/types";
import type {
  PortfolioDraftMutationEvent,
  PortfolioMutationEvent,
  PortfolioVisibleFieldEditEvent,
} from "./event-types";
import type { PortfolioStoredState } from "./provenance";
import {
  FOUNDER_DRAFT_KEY_TO_CANONICAL_PATHS,
  buildChangedDraftKeys,
  buildVisibleFieldDraftUpdates,
  type DraftKey,
} from "./reducer-draft";

export { FOUNDER_DRAFT_KEY_TO_CANONICAL_PATHS } from "./reducer-draft";
export {
  buildPhaseOneOpenToItems,
  buildPortfolioDomainState,
} from "./reducer-domain-state";

function buildChangedCanonicalPaths(changedDraftKeys: readonly DraftKey[]) {
  return compactPortfolioStrings(
    changedDraftKeys.flatMap((key) => FOUNDER_DRAFT_KEY_TO_CANONICAL_PATHS[key] ?? []),
  );
}

export function applyPortfolioDraftMutation(args: {
  currentDraft: ReturnType<typeof buildFounderProfileDraft>;
  event: PortfolioDraftMutationEvent;
  storedState?: PortfolioStoredState | null;
}) {
  const changedDraftKeys = buildChangedDraftKeys(args.currentDraft, args.event.updates);
  const nextDraft = mergeFounderProfileDraft(args.currentDraft, args.event.updates);

  return {
    nextDraft,
    patch: buildFounderPortalPatchFromDraft(nextDraft),
    changedDraftKeys,
    changedCanonicalPaths: buildChangedCanonicalPaths(changedDraftKeys),
  };
}

export function applyPortfolioFieldEdit(args: {
  currentDraft: ReturnType<typeof buildFounderProfileDraft>;
  event: PortfolioVisibleFieldEditEvent;
}) {
  const updates = buildVisibleFieldDraftUpdates(args.event.path, args.event.value);
  const changedDraftKeys = buildChangedDraftKeys(args.currentDraft, updates);
  const nextDraft = mergeFounderProfileDraft(args.currentDraft, updates);

  return {
    updates,
    nextDraft,
    patch: buildFounderPortalPatchFromDraft(nextDraft),
    changedDraftKeys,
    changedCanonicalPaths: buildChangedCanonicalPaths(changedDraftKeys),
  };
}

export function reducePortfolioMutation(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  storedState?: PortfolioStoredState | null;
  event: PortfolioMutationEvent;
}) {
  const currentDraft = buildFounderProfileDraft(args.dataPack);
  if (args.event.kind === "field_edited") {
    return applyPortfolioFieldEdit({
      currentDraft,
      event: args.event,
    });
  }

  return applyPortfolioDraftMutation({
    currentDraft,
    event: args.event,
    storedState: args.storedState,
  });
}
