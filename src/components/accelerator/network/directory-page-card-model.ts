"use client";

import type { AcceleratorNetworkDirectoryData, AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import type { AcceleratorIdentityCardTone } from "@/lib/accelerator/identity-card-tone";
import { buildUnifiedPortalCardModelFromDirectoryProfile } from "@/lib/accelerator/identity-card-model";
import { formatDirectoryTimestamp } from "./format";
import { buildCardActions, buildProfilePortalHref } from "./directory-page-card-actions";
import {
  buildContextChips,
  buildMemberSignals,
  buildStatusLabel,
  readConnectionSummary,
  readHeadline,
} from "./directory-page-search-helpers";

const FLAT_DIRECTORY_CARD_TONE: AcceleratorIdentityCardTone = {
  shellBorder: "transparent",
  shellSurface: "#F4F4F1",
  widgetSurface: "#FFFFFF",
  text: "#1F2533",
  muted: "#6F7485",
  softText: "#8C92A3",
  avatarSurface: "#1F2533",
  avatarText: "#FFFFFF",
  avatarBorder: "transparent",
  chipSurface: "#FFFFFF",
  chipText: "#1F2533",
  chipBorder: "transparent",
  panelSurface: "rgba(255,255,255,0.82)",
  panelBorder: "transparent",
  actionSurface: "#FFFFFF",
  actionBorder: "transparent",
  actionText: "#1F2533",
};

export function buildResultRangeLabel(args: { currentPage: number; pageSize: number; total: number }) {
  if (args.total === 0) return "00–00 of 0";
  const start = (args.currentPage - 1) * args.pageSize + 1;
  const end = Math.min(args.currentPage * args.pageSize, args.total);
  const format = (value: number) => String(value).padStart(2, "0");
  return `${format(start)}–${format(end)} of ${args.total}`;
}

export function buildListSupportLabel(match: AcceleratorNetworkDirectoryMatch) {
  const profile = match.profile;
  return profile.supportAreas[0] || profile.openTo[0] || profile.expertiseOffered[0] || match.reasons[0] || "General member context";
}

export function buildDetailMeta(match: AcceleratorNetworkDirectoryMatch) {
  return [
    match.profile.founderLocation ? match.profile.founderLocation : null,
    buildStatusLabel(match.profile, match),
    `Updated ${formatDirectoryTimestamp(match.profile.updatedAt)}`,
  ].filter((value): value is string => Boolean(value));
}

export function buildUnifiedDirectoryCardModel(args: {
  accessPortalSlug?: string | null;
  accessToken?: string | null;
  accessiblePortalSlugs?: readonly string[] | null;
  allowCrossPortalNavigation?: boolean;
  defaultHeadline: string;
  inviteToken?: string | null;
  match: AcceleratorNetworkDirectoryMatch;
}) {
  const { match } = args;
  const profile = match.profile;
  const headline = readHeadline(profile, args.defaultHeadline);
  const portalHref = buildProfilePortalHref({
    accessPortalSlug: args.accessPortalSlug,
    accessToken: args.accessToken,
    accessiblePortalSlugs: args.accessiblePortalSlugs,
    allowCrossPortalNavigation: args.allowCrossPortalNavigation,
    inviteToken: args.inviteToken,
    profile,
  });
  const card = buildUnifiedPortalCardModelFromDirectoryProfile({
    actions: buildCardActions({ portalHref, profile }),
    contextChips: [...buildContextChips(profile), ...buildMemberSignals(match)].slice(0, 6),
    detailHighlight: {
      body: readConnectionSummary(match, "A strong warm-introduction angle is available for this member."),
      label: "Why this match",
    },
    footerMeta: buildDetailMeta(match),
    headline,
    portalHref,
    profile,
    statusLabel: buildStatusLabel(profile, match),
  });
  return { ...card, tone: FLAT_DIRECTORY_CARD_TONE };
}

export function buildDirectoryStats(data: AcceleratorNetworkDirectoryData) {
  const totalProfiles = data.stats?.totalProfiles ?? data.profiles.length;
  const openToIntroProfiles = data.stats?.openToIntroProfiles
    ?? data.profiles.filter((profile) => profile.openTo.length > 0).length;
  const supportProfiles = data.stats?.supportProfiles
    ?? data.profiles.filter((profile) => profile.supportAreas.length > 0).length;

  return [
    { label: "Members", value: String(totalProfiles) },
    { label: "Open to intros", value: String(openToIntroProfiles) },
    { label: "Seeking support", value: String(supportProfiles) },
  ];
}
