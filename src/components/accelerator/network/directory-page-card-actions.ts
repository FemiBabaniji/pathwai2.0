"use client";

import type {
  AcceleratorNetworkDirectoryLink,
  AcceleratorNetworkDirectoryMatch,
  AcceleratorNetworkDirectoryProfile,
} from "@/lib/accelerator/network-directory/types";
import { buildTenantPortalPath } from "@/lib/accelerator/portal-routes";
import type { AcceleratorUnifiedPortalCardAction } from "@/lib/accelerator/identity-card-model";

export function buildProfilePortalHref(args: {
  accessPortalSlug?: string | null;
  accessToken?: string | null;
  accessiblePortalSlugs?: readonly string[] | null;
  allowCrossPortalNavigation?: boolean;
  inviteToken?: string | null;
  profile: AcceleratorNetworkDirectoryProfile;
}) {
  if (!args.accessPortalSlug || args.profile.slug !== args.accessPortalSlug) {
    return null;
  }

  if (
    !args.allowCrossPortalNavigation
    && args.accessiblePortalSlugs
    && !args.accessiblePortalSlugs.includes(args.profile.slug)
  ) {
    return null;
  }

  if (args.profile.portalHref) {
    return args.profile.portalHref;
  }

  return buildTenantPortalPath({
    slug: args.profile.slug,
    token: args.accessToken,
    invite: args.inviteToken,
  });
}

function readVisibleLinks(links: readonly AcceleratorNetworkDirectoryLink[]) {
  return links.filter((link) => link.href.trim().length > 0).slice(0, 2);
}

function readLinkLabel(link: AcceleratorNetworkDirectoryLink) {
  switch (link.kind) {
    case "founder":
      return "Profile";
    case "demo":
      return "Demo";
    case "website":
      return "Website";
    default:
      return link.label;
  }
}

export function buildCardActions(args: {
  portalHref: string | null;
  profile: AcceleratorNetworkDirectoryProfile;
}) {
  const actions: AcceleratorUnifiedPortalCardAction[] = args.portalHref
    ? [{ external: false, href: args.portalHref, kind: "portal", label: "Portal" }]
    : [];
  const supplementalLinks = readVisibleLinks(args.profile.links)
    .filter((link) => link.kind === "website" || link.kind === "demo")
    .slice(0, 1);

  for (const link of supplementalLinks) {
    actions.push({
      external: true,
      href: link.href,
      kind: link.kind === "website" ? "website" : "demo",
      label: readLinkLabel(link),
    });
  }

  return actions;
}

function escapeCsvValue(value: string) {
  return `"${value.replace(/"/g, "\"\"")}"`;
}

export function buildExportHref(matches: readonly AcceleratorNetworkDirectoryMatch[]) {
  const header = ["Founder", "Startup", "Role", "Location", "Stage", "Cohort", "Open To", "Support Areas", "Links"];
  const rows = matches.map(({ profile }) => [
    profile.founderName,
    profile.startupName,
    profile.founderRole ?? "",
    profile.founderLocation ?? "",
    profile.stage ?? "",
    profile.cohort ?? "",
    profile.openTo.join(" | "),
    profile.supportAreas.join(" | "),
    profile.links.map((link) => link.href).join(" | "),
  ]);
  const csv = [header, ...rows]
    .map((row) => row.map((value) => escapeCsvValue(value)).join(","))
    .join("\n");
  return `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
}
