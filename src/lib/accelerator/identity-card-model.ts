import type { FounderIdentityRenderEntry } from "@/lib/accelerator/portfolio/render-model";
import type { FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import type { AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";
import type { PortalControllerContext } from "@/lib/controller/types";
import {
  DEFAULT_ACCELERATOR_IDENTITY_TONE_KEY,
  resolveAcceleratorIdentityCardToneWithKey,
  resolveAcceleratorIdentityToneKey,
} from "./identity-card-tone";
import { buildAcceleratorPortalHref } from "./preview";
import {
  appendPortalAccessSearchParams,
  buildFounderIdentityTitle,
  hasOwn,
  inferFounderRoleFromCard,
  initialsFromName,
  readString,
} from "./identity-card-model-helpers";
export type {
  AcceleratorUnifiedPortalCardAction,
  AcceleratorUnifiedPortalCardMetric,
  AcceleratorUnifiedPortalCardModel,
  AcceleratorUnifiedPortalCardSocial,
} from "./identity-card-model-types";
import type { AcceleratorUnifiedPortalCardAction, AcceleratorUnifiedPortalCardModel } from "./identity-card-model-types";

export function buildCanonicalPortalAccessHref(args: {
  invite?: string | null;
  portalSlug?: string | null;
  portalHref?: string | null;
  token?: string | null;
}) {
  const baseHref = args.portalSlug
    ? buildAcceleratorPortalHref({
        portalSlug: args.portalSlug,
      })
    : args.portalHref ?? null;

  if (!baseHref) return null;
  return appendPortalAccessSearchParams(baseHref, args);
}

export function buildUnifiedPortalCardModelFromFounderIdentity(args: {
  controllerContext?: PortalControllerContext | null;
  draft?: Partial<FounderProfileDraft> | null;
  widget: FounderIdentityRenderEntry;
}) : AcceleratorUnifiedPortalCardModel {
  const portalHref = buildCanonicalPortalAccessHref({
    portalSlug: args.controllerContext?.portalSlug ?? null,
    token: args.controllerContext?.token ?? null,
    invite: args.controllerContext?.invite ?? null,
    portalHref: args.widget.defaultState.portalHref,
  });
  const toneSeed = `${args.widget.defaultState.founderName}:${args.widget.defaultState.startupName ?? args.widget.defaultState.founderTitle}`;
  const { tone, toneKey } = resolveAcceleratorIdentityCardToneWithKey(
    toneSeed,
    args.widget.defaultState.identityGradientKey,
  );

  const card: AcceleratorUnifiedPortalCardModel = {
    actions: portalHref
      ? [{
          external: false,
          href: portalHref,
          kind: "portal",
          label: "Portal link",
        }]
      : [],
    brandLabel: "Member card",
    cohort: args.widget.defaultState.cohort,
    contactItems: args.widget.defaultState.contactItems,
    contextChips: [],
    detailHighlight: null,
    footerMeta: [],
    founderName: args.widget.defaultState.founderName,
    heroMetrics: args.widget.defaultState.heroMetrics,
    imageUrl: args.widget.defaultState.imageUrl,
    identityGradientKey: toneKey,
    initials: args.widget.defaultState.initials,
    location: args.widget.defaultState.location,
    logoAlt: args.widget.defaultState.tenantLogoUrl ? "Program logo" : null,
    logoSrc: args.widget.defaultState.tenantLogoUrl ?? null,
    portalAccess: {
      helper: portalHref ? "Scan or share to open the member portal." : null,
      href: portalHref,
      label: "Portal access",
      qrValue: portalHref,
    },
    socials: args.widget.defaultState.socials,
    startupName: args.widget.defaultState.startupName,
    statusLabel: args.widget.defaultState.cohort,
    summary: args.widget.defaultState.summary,
    title: args.widget.defaultState.founderTitle,
    tone,
  };

  return applyFounderProfileDraftToUnifiedPortalCard(card, args.draft ?? null);
}

export function buildUnifiedPortalCardModelFromDirectoryProfile(args: {
  actions: readonly AcceleratorUnifiedPortalCardAction[];
  contextChips: readonly string[];
  detailHighlight: {
    body: string;
    label: string;
  } | null;
  footerMeta: readonly string[];
  headline: string;
  portalHref: string | null;
  profile: AcceleratorNetworkDirectoryProfile;
  statusLabel: string | null;
}) : AcceleratorUnifiedPortalCardModel {
  const toneKey = resolveAcceleratorIdentityToneKey(
    `${args.profile.founderName}:${args.profile.startupName}`,
    DEFAULT_ACCELERATOR_IDENTITY_TONE_KEY,
  );
  const { tone } = resolveAcceleratorIdentityCardToneWithKey(
    `${args.profile.founderName}:${args.profile.startupName}`,
    toneKey,
  );

  return {
    actions: args.actions,
    brandLabel: "Directory card",
    cohort: args.profile.cohort,
    contactItems: [],
    contextChips: args.contextChips,
    detailHighlight: args.detailHighlight,
    footerMeta: args.footerMeta,
    founderName: args.profile.founderName,
    heroMetrics: [],
    imageUrl: args.profile.imageUrl ?? null,
    identityGradientKey: toneKey,
    initials: args.profile.founderName
      .split(/\s+/g)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "BF",
    location: args.profile.founderLocation,
    logoAlt: null,
    logoSrc: null,
    portalAccess: {
      helper: args.portalHref ? "Open the member portal or save the pass for later." : null,
      href: args.portalHref,
      label: "Portal access",
      qrValue: args.portalHref,
    },
    socials: [],
    startupName: args.profile.startupName,
    statusLabel: args.statusLabel,
    summary: args.headline,
    title: args.profile.founderRole ?? "Founder profile",
    tone,
  };
}

export function applyFounderProfileDraftToUnifiedPortalCard(
  card: AcceleratorUnifiedPortalCardModel,
  draft: Partial<FounderProfileDraft> | null | undefined,
) : AcceleratorUnifiedPortalCardModel {
  if (!draft) return card;

  const startupNameProvided = hasOwn(draft, "startupName");
  const founderRoleProvided = hasOwn(draft, "founderRole");
  const founderImageProvided = hasOwn(draft, "founderImageUrl");
  const founderLocationProvided = hasOwn(draft, "founderLocation");
  const summaryProvided = hasOwn(draft, "pitchSummary");
  const founderName = readString(draft.founderName) ?? card.founderName;
  const startupName = readString(draft.startupName) ?? card.startupName;
  const identityGradientKey = resolveAcceleratorIdentityToneKey(
    `${founderName}:${startupName ?? card.title}`,
    readString(draft.founderIdentityGradientKey) ?? card.identityGradientKey,
  );
  const { tone } = resolveAcceleratorIdentityCardToneWithKey(
    `${founderName}:${startupName ?? card.title}`,
    identityGradientKey,
  );
  const nextTitle = founderRoleProvided || startupNameProvided
    ? buildFounderIdentityTitle({
        founderRole: founderRoleProvided ? draft.founderRole : inferFounderRoleFromCard(card),
        startupName,
        fallback: card.title,
      })
    : card.title;

  return {
    ...card,
    founderName,
    imageUrl: founderImageProvided ? readString(draft.founderImageUrl) : card.imageUrl,
    identityGradientKey,
    initials: initialsFromName(founderName),
    location: founderLocationProvided ? readString(draft.founderLocation) : card.location,
    startupName,
    summary: summaryProvided ? readString(draft.pitchSummary) : card.summary,
    tone,
    title: nextTitle,
  };
}
