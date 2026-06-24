import "client-only";
import type { AcceleratorNetworkDirectoryTenant } from "@/lib/accelerator/network-directory/types";
import { resolveAcceleratorAiHighlightTokens } from "@/lib/accelerator/ai-highlight";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import {
  applyAcceleratorTerminologyText,
  getAcceleratorTerminologyPhrase,
  getAcceleratorTerminologyProfile,
} from "@/lib/accelerator/productization/terminology-profiles";
import {
  isBfnStyledAcceleratorPresetKey,
} from "@/lib/accelerator/productization/tenant-presets";
import { bfnUoftDirectoryTheme } from "./directory-branding-theme";
import type { NetworkDirectoryBranding } from "./directory-branding-types";

export type { NetworkDirectoryBranding } from "./directory-branding-types";

function usesEditorialDirectoryBranding(tenant: AcceleratorNetworkDirectoryTenant) {
  return tenant.themePresetKey === "accelerator_editorial"
    || isBfnStyledAcceleratorPresetKey(tenant.productPresetKey);
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function resolveNetworkDirectoryBranding(
  tenant: AcceleratorNetworkDirectoryTenant,
): NetworkDirectoryBranding {
  const terminologyProfile = getAcceleratorTerminologyProfile(
    tenant.terminologyProfileKey ?? "default_founder_networking_v1",
  ) ?? getAcceleratorTerminologyProfile("default_founder_networking_v1")!;
  const t = (text: string) => applyAcceleratorTerminologyText({ profile: terminologyProfile, text });
  const aiSearchPlaceholder = tenant.productPresetKey === "bfn_networking"
    ? t("Ask anything — “seed-stage climate founders open to a U of T pilot”")
    : t("Ask anything — “seed-stage climate founders open to a pilot”");
  const searchSuggestions = (tenant.productPresetKey === "bfn_networking"
    ? [
        "seed founders open to pilot partners",
        "climate tech needing branding help",
        "mentor-ready teams in U of T cohort",
        "founders who could help with my fundraise",
      ]
    : [
        "seed founders open to pilot partners",
        "members needing fundraising support",
        "operators strong in GTM storytelling",
        "recently active mentor-ready teams",
      ]).map((suggestion) => t(suggestion));
  const startupLabel = terminologyProfile.roles.startup;
  const directoryTitle = `${tenant.name} ${getAcceleratorTerminologyPhrase({
    profile: terminologyProfile,
    phrase: "directory_title",
  })}`;
  const aiHighlight = resolveAcceleratorAiHighlightTokens({
    configuredColor: tenant.aiHighlightColor,
    fallbackAccent: "#5B3FCC",
  });
  const configuredLogoSrc = readString(tenant.brandLogoSrc);
  const configuredLogoAlt = readString(tenant.brandLogoAlt) ?? (configuredLogoSrc ? tenant.name : null);
  const resolvedLogoSrc = configuredLogoSrc ?? (tenant.productPresetKey === "bfn_networking" ? "/brand/bfn-logo-colour.png" : null);
  const resolvedLogoAlt = configuredLogoAlt ?? (resolvedLogoSrc ? tenant.name : null);

  if (tenant.productPresetKey === "bfn_networking") {
    return {
      aiHighlight,
      aiSearchPlaceholder,
      body: "A quieter member directory for Black founders at the University of Toronto, built for warmer introductions, sharper support discovery, and clearer founder context across the BFN network.",
      contextBody: (profile) => `Recommendations prioritize founders who can help with ${profile.supportAreas[0] ?? "your active support priorities"}, share U of T or cohort context, or look like strong reciprocal introductions across the BFN network.`,
      contextEyebrow: "UofT contextual recommendations",
      contextTitle: (profile) => `Showing introductions relative to ${profile.startupName}`,
      defaultHeadline: "Founder profile is live in the BFN network with enough context for warm discovery, operator support, and peer introductions.",
      directoryIntro: "Find members by what they need or what they can offer.",
      emptyStateBody: "Try a broader search around support needs, sector language, or introduction type. The UofT network view will reopen as soon as founders match the current query.",
      emptyStateTitle: "No UofT founders matched that search yet",
      eyebrow: "BFN Incubator UofT directory",
      hostnameLabel: "Member access",
      isBfnUoft: true,
      logoAlt: resolvedLogoAlt,
      logoSrc: resolvedLogoSrc,
      ribbonDetail: "University of Toronto founder network",
      ribbonLabel: "Institutional launch partner",
      searchDetail: "Describe the introduction, support angle, or expertise you want. The rail reads founder headlines, open-to intent, support asks, and shared U of T or cohort context.",
      searchPlaceholder: "Search UofT founders, investors, mentors, pilot partners, or support needs...",
      searchSuggestions,
      startupLabel,
      theme: bfnUoftDirectoryTheme,
      terminologyProfileKey: terminologyProfile.key,
      title: directoryTitle,
    };
  }

  if (usesEditorialDirectoryBranding(tenant)) {
    return {
      aiHighlight,
      aiSearchPlaceholder,
      body: t(`A quieter member directory built for warmer introductions, sharper support discovery, and clearer founder context across the shared ${tenant.name} network.`),
      contextBody: (profile) => t(`Recommendations prioritize founders who can help with ${profile.supportAreas[0] ?? "your active support priorities"}, share cohort context, or look like strong reciprocal introductions across the ${tenant.name} network.`),
      contextEyebrow: "Contextual recommendations",
      contextTitle: (profile) => `Showing introductions relative to ${profile.startupName}`,
      defaultHeadline: t(`Founder profile is live in the ${tenant.name} network with enough context for warm discovery, operator support, and peer introductions.`),
      directoryIntro: t("Find members by what they need or what they can offer."),
      emptyStateBody: t("Try a broader search around support needs, sector language, or introduction type. The network view will reopen as soon as founders match the current query."),
      emptyStateTitle: t("No founders matched that search yet"),
      eyebrow: `${tenant.name} directory`,
      hostnameLabel: "Member access",
      isBfnUoft: false,
      logoAlt: resolvedLogoAlt,
      logoSrc: resolvedLogoSrc,
      ribbonDetail: null,
      ribbonLabel: null,
      searchDetail: t("Describe the introduction, support angle, or expertise you want. The rail reads founder headlines, open-to intent, support asks, and shared cohort context."),
      searchPlaceholder: t("Search founders, investors, mentors, pilot partners, or support needs..."),
      searchSuggestions,
      startupLabel,
      theme: bfnUoftDirectoryTheme,
      terminologyProfileKey: terminologyProfile.key,
      title: directoryTitle,
    };
  }

  return {
    aiHighlight,
    aiSearchPlaceholder,
    body: t("A quieter founder directory that turns shared portfolio context into clearer intros, support discovery, and higher-signal member search."),
    contextBody: (profile) => t(`Recommendations prioritize founders who may help with ${profile.supportAreas[0] ?? "your current support priorities"}, share industry or cohort context, or look like reciprocal connections based on both profiles.`),
    contextEyebrow: "Contextual recommendations",
    contextTitle: (profile) => `Showing matches relative to ${profile.startupName}`,
    defaultHeadline: t("Founder profile is live in this accelerator network, with networking signals ready for tenant discovery."),
    directoryIntro: t("Find members by what they need or what they can offer."),
    emptyStateBody: t("Try a broader industry, a support area like fundraising or branding, or one of the suggested searches above."),
    emptyStateTitle: t("No founders matched that search yet"),
    eyebrow: "Networking directory",
    hostnameLabel: "Directory host",
    isBfnUoft: false,
    logoAlt: resolvedLogoAlt,
    logoSrc: resolvedLogoSrc,
    ribbonDetail: null,
    ribbonLabel: null,
    searchDetail: t("Describe the introduction, support angle, or expertise you want. Search reads open-to intent, support asks, goals, and founder context from the shared network index."),
    searchPlaceholder: t("Search for investors, mentorship, healthtech founders, GTM support..."),
    searchSuggestions,
    startupLabel,
    theme: pathwaiStyle,
    terminologyProfileKey: terminologyProfile.key,
    title: directoryTitle,
  };
}
