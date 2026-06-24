import type { DirectoryScope } from "./search-state";

export type AcceleratorNetworkDirectoryLink = {
  label: string;
  href: string;
  kind: AcceleratorNetworkDirectoryLinkKind;
};

export type AcceleratorNetworkDirectoryLinkKind =
  | "demo"
  | "facebook"
  | "founder"
  | "github"
  | "instagram"
  | "link"
  | "linkedin"
  | "schedule"
  | "threads"
  | "twitter"
  | "website"
  | "x"
  | "youtube";

export type AcceleratorNetworkDirectoryProfile = {
  id: string;
  slug: string;
  founderName: string;
  founderRole: string | null;
  founderLocation: string | null;
  founderBio: string | null;
  imageUrl?: string | null;
  startupName: string;
  headline: string | null;
  stage: string | null;
  industries: string[];
  cohort: string | null;
  openTo: string[];
  supportAreas: string[];
  mentorExpertise: string[];
  expertiseOffered: string[];
  peerTopics: string[];
  strengths: string[];
  growthAreas: string[];
  goals: string[];
  qualitiesSought: string[];
  currentTools: string[];
  links: AcceleratorNetworkDirectoryLink[];
  portalHref?: string | null;
  updatedAt: string | null;
  publishedAt: string | null;
};

export type AcceleratorNetworkDirectoryTenant = {
  aiHighlightColor?: string | null;
  brandLogoAlt?: string | null;
  brandLogoSrc?: string | null;
  id: string;
  slug: string;
  name: string;
  hostname: string | null;
  productPresetKey: string | null;
  publicRouteStyle: "default_host" | "tenant_slug" | null;
  terminologyProfileKey?: string | null;
  themePresetKey?: string | null;
};

export type DirectoryScopeCounts = Record<DirectoryScope, number>;

export type AcceleratorNetworkDirectoryStats = {
  totalProfiles: number;
  openToIntroProfiles: number;
  expertiseProfiles: number;
  supportProfiles: number;
  scopeCounts: DirectoryScopeCounts;
};

export type AcceleratorNetworkDirectoryData = {
  tenant: AcceleratorNetworkDirectoryTenant;
  stats: AcceleratorNetworkDirectoryStats;
  profiles: AcceleratorNetworkDirectoryProfile[];
  sourceProfile: AcceleratorNetworkDirectoryProfile | null;
};

export type AcceleratorNetworkDirectoryInferenceMode = "rules" | "ai" | "hybrid";

export type AcceleratorNetworkDirectoryMatch = {
  profile: AcceleratorNetworkDirectoryProfile;
  score: number;
  reasons: string[];
  relationshipSummary: string | null;
  matchedSignals: string[];
  inferenceMode: AcceleratorNetworkDirectoryInferenceMode;
  inferenceProvider?: string | null;
  inferenceModel?: string | null;
  confidence?: number | null;
};
