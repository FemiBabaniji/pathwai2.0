import type { FounderIdentityRenderEntry } from "@/lib/accelerator/portfolio/render-model";
import type {
  AcceleratorIdentityCardTone,
  AcceleratorIdentityToneKey,
} from "@/lib/accelerator/identity-card-tone";

export type AcceleratorUnifiedPortalCardAction = {
  external: boolean;
  href: string;
  kind: "portal" | "website" | "demo";
  label: string;
};

export type AcceleratorUnifiedPortalCardSocial =
  FounderIdentityRenderEntry["defaultState"]["socials"][number];

export type AcceleratorUnifiedPortalCardMetric = {
  label: string;
  value: string;
};

export type AcceleratorUnifiedPortalCardModel = {
  actions: readonly AcceleratorUnifiedPortalCardAction[];
  brandLabel: string;
  cohort: string | null;
  contactItems?: FounderIdentityRenderEntry["defaultState"]["contactItems"];
  contextChips: readonly string[];
  detailHighlight: {
    body: string;
    label: string;
  } | null;
  footerMeta: readonly string[];
  founderName: string;
  heroMetrics: readonly AcceleratorUnifiedPortalCardMetric[];
  imageUrl: string | null;
  identityGradientKey: AcceleratorIdentityToneKey;
  initials: string;
  location: string | null;
  logoAlt: string | null;
  logoSrc: string | null;
  portalAccess: {
    helper: string | null;
    href: string | null;
    label: string;
    qrValue: string | null;
  };
  socials: readonly AcceleratorUnifiedPortalCardSocial[];
  startupName: string | null;
  statusLabel: string | null;
  summary: string | null;
  title: string;
  tone: AcceleratorIdentityCardTone;
};
