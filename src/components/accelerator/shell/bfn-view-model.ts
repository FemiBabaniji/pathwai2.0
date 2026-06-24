import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import type {
  AcceleratorDocumentContentOrigin,
  AcceleratorDocumentPortalGroup,
} from "@/lib/accelerator/document-metadata";
import { defaultFounderOpenToDescription } from "@/lib/accelerator/open-to";
import {
  pickStartupDisplayName,
  readFounderDisplayString,
} from "@/lib/accelerator/display";
import { resolveAcceleratorFounderImageUrl } from "@/lib/accelerator/founder-image";

export type BfnSocialLink = {
  label: string;
  href: string;
  kind: "linkedin" | "instagram" | "twitter" | "link";
};

export type BfnMetricItem = {
  label: string;
  value: string;
};

export type BfnGoalRow = {
  label: string;
  progress: number;
  target: string;
};

export type BfnOpenToItem = {
  title: string;
  body: string;
};

export type BfnContactItem = {
  label: string;
  value: string;
  kind: "email" | "phone" | "linkedin" | "schedule" | "website" | "link";
  href?: string | null;
};

export type BfnWebsiteAsset = {
  href: string | null;
  domain: string | null;
  headline: string;
  subheadline: string | null;
  meta: Array<{ label: string; value: string }>;
};

export type BfnDocumentAsset = {
  label: string;
  description: string | null;
  href: string | null;
  thumbnailUrl?: string | null;
  kind: "deck" | "document" | "resource" | "link";
  documentClassification?: FounderDocumentClassification | null;
  portalGroup?: AcceleratorDocumentPortalGroup | null;
  contentOrigin?: AcceleratorDocumentContentOrigin | null;
  contentType?: string | null;
};

export type BfnVideoAsset = {
  label: string;
  description: string | null;
  href: string | null;
};

export type BfnPortfolioViewModel = {
  founder: {
    name: string;
    initials: string;
    title: string;
    location: string | null;
    cohort: string | null;
    summary: string | null;
    imageUrl: string | null;
    identityGradientKey: string | null;
    socials: BfnSocialLink[];
  };
  metrics: BfnMetricItem[];
  snapshot: {
    bio: string | null;
    strengths: string | null;
    growingAreas: string | null;
  };
  venture: {
    name: string;
    pitch: string | null;
    pitchSource: "startup_one_liner" | "startup_overview" | "startup_vision" | "none";
    industry: string[];
    businessModel: string | null;
    stage?: string | null;
    teamSize?: string | null;
  };
  meta?: {
    readinessLabel?: string | null;
    readinessScore?: number | null;
    tenantLogoUrl?: string | null;
  };
  goals: BfnGoalRow[];
  openTo: BfnOpenToItem[];
  contact: BfnContactItem[];
  assets: {
    website: BfnWebsiteAsset | null;
    documents: BfnDocumentAsset[];
    introVideo: BfnVideoAsset | null;
  };
};

function compact<T>(values: Array<T | null | undefined | false>) {
  return values.filter(Boolean) as T[];
}

function dedupeByKey<T>(items: T[], getKey: (item: T) => string) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = getKey(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function initialsFromName(name: string | null) {
  const parts = (name ?? "")
    .split(/\s+/g)
    .filter(Boolean)
    .slice(0, 2);
  const initials = parts.map((part) => part.charAt(0).toUpperCase()).join("");
  return initials || "BF";
}

function lower(value: string | null | undefined) {
  return (value ?? "").toLowerCase();
}

function resolveSocialKind(value: string, label?: string | null): BfnSocialLink["kind"] {
  const normalized = `${lower(value)} ${lower(label)}`;
  if (normalized.includes("linkedin")) return "linkedin";
  if (normalized.includes("instagram")) return "instagram";
  if (normalized.includes("twitter") || normalized.includes("x.com")) return "twitter";
  return "link";
}

function titleCaseWords(value: string) {
  return value
    .split(/\s+/g)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function socialLabel(kind: BfnSocialLink["kind"], fallback?: string | null) {
  if (kind === "linkedin") return "LinkedIn";
  if (kind === "instagram") return "Instagram";
  if (kind === "twitter") return "Twitter";
  return fallback?.trim() || "Profile";
}

function buildSocialLinks(dataPack: AcceleratorDataPack) {
  const founderLink = dataPack.founder.link
    ? [{
        label: "Founder profile",
        href: dataPack.founder.link,
      }]
    : [];
  const startupHandles = dataPack.startup.socialHandles.map((href, index) => ({
    label: `Startup social ${index + 1}`,
    href,
  }));
  const resourceLinks = dataPack.documents.resources
    .filter((resource) => resource.kind === "link" && Boolean(resource.href))
    .map((resource) => ({
      label: resource.label,
      href: resource.href ?? "",
    }));

  return dedupeByKey([
    ...founderLink,
    ...startupHandles,
    ...resourceLinks,
  ]
    .filter((item) => item.href.trim().length > 0)
    .map((item) => {
      const kind = resolveSocialKind(item.href, item.label);
      return {
        label: socialLabel(kind, item.label),
        href: item.href,
        kind,
      } satisfies BfnSocialLink;
    }), (item) => `${item.kind}:${item.href.toLowerCase()}`).slice(0, 3);
}

function buildMetricItems(dataPack: AcceleratorDataPack, presentation: AcceleratorPresentation) {
  return compact<BfnMetricItem>([
    dataPack.traction.revenueStatus
      ? { label: "Revenue", value: dataPack.traction.revenueStatus }
      : null,
    dataPack.program.cohort
      ? { label: "Program", value: dataPack.program.cohort }
      : null,
    dataPack.startup.stage
      ? { label: "Stage", value: dataPack.startup.stage }
      : null,
    presentation.readinessLabel
      ? { label: "Profile Status", value: presentation.readinessLabel }
      : null,
  ]);
}

function buildGoalRows(dataPack: AcceleratorDataPack) {
  const goals = dataPack.program.goals.slice(0, 4);
  const milestones = dataPack.program.milestones;

  return goals.map((goal, index) => ({
    label: goal,
    target: milestones[index] ?? milestones[0] ?? "This cohort",
    progress: Math.max(28, 82 - (index * 16)),
  }));
}

function buildOpenToItems(dataPack: AcceleratorDataPack) {
  const openTo = dataPack.networking.openTo;
  const supportAreas = dataPack.networking.supportAreas;
  const supportQuestions = dataPack.networking.supportQuestions;
  const mentorExpertise = dataPack.networking.mentorExpertise;
  const qualitiesSought = dataPack.networking.qualitiesSought;
  const personalGoals = dataPack.networking.personalDevelopmentGoals;

  if (openTo.length > 0) {
    return openTo.slice(0, 4).map((selection) => ({
      title: selection,
      body: defaultFounderOpenToDescription(selection),
    }));
  }

  return compact<BfnOpenToItem>([
    supportAreas[0]
      ? {
          title: supportAreas[0],
          body: supportQuestions[0] ?? "Looking for practical support in this area during the cohort.",
        }
      : null,
    mentorExpertise[0]
      ? {
          title: mentorExpertise[0],
          body: "Would benefit from a mentor or advisor with direct experience here.",
        }
      : null,
    qualitiesSought[0]
      ? {
          title: qualitiesSought[0],
          body: dataPack.networking.qualitiesContext ?? "Open to aligned introductions and collaborative conversations.",
        }
      : null,
    personalGoals[0]
      ? {
          title: personalGoals[0],
          body: "An active founder-development theme for this stage of the program.",
        }
      : null,
  ]).slice(0, 4);
}

function buildContactItems(dataPack: AcceleratorDataPack) {
  const scheduleResource = dataPack.documents.resources.find((resource) => (
    resource.kind === "link"
    && Boolean(resource.href)
    && (
      lower(resource.href).includes("calendly.com")
      || lower(resource.href).includes("cal.com")
      || lower(resource.label).includes("schedule")
      || lower(resource.description).includes("schedule")
    )
  ));

  return compact<BfnContactItem>([
    dataPack.founder.email
      ? { label: "Email", value: dataPack.founder.email, kind: "email", href: `mailto:${dataPack.founder.email}` }
      : null,
    dataPack.founder.phone
      ? { label: "Phone", value: dataPack.founder.phone, kind: "phone", href: `tel:${dataPack.founder.phone.replace(/\s+/g, "")}` }
      : null,
    scheduleResource?.href
      ? { label: "Schedule", value: scheduleResource.href.replace(/^https?:\/\//, ""), kind: "schedule", href: scheduleResource.href }
      : null,
    dataPack.startup.website
      ? { label: "Website", value: dataPack.startup.website.replace(/^https?:\/\//, ""), kind: "website", href: dataPack.startup.website }
      : null,
  ]);
}

function domainLabel(value: string) {
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return value.replace(/^https?:\/\//, "");
  }
}

function isVideoHref(value: string | null | undefined) {
  const normalized = lower(value);
  return normalized.includes("youtube.com")
    || normalized.includes("youtu.be")
    || normalized.includes("vimeo.com")
    || normalized.includes("loom.com");
}

function buildWebsiteAsset(dataPack: AcceleratorDataPack): BfnWebsiteAsset | null {
  if (!dataPack.startup.website) return null;

  const focus = dataPack.startup.industries[0] ?? dataPack.startup.market ?? null;

  return {
    href: dataPack.startup.website,
    domain: domainLabel(dataPack.startup.website),
    headline: dataPack.startup.oneLiner ?? dataPack.startup.overview ?? dataPack.startup.vision ?? dataPack.startup.name,
    subheadline: dataPack.startup.overview ?? dataPack.pitch.summary ?? null,
    meta: compact([
      dataPack.startup.name ? { label: "Venture", value: dataPack.startup.name } : null,
      dataPack.startup.stage ? { label: "Stage", value: dataPack.startup.stage } : null,
      focus ? { label: "Focus", value: focus } : null,
    ]).slice(0, 3),
  };
}

function isDocumentResource(resource: AcceleratorDataPack["documents"]["resources"][number]) {
  const href = lower(resource.href);
  const label = `${lower(resource.label)} ${lower(resource.description)}`;

  return Boolean(resource.documentClassification)
    || resource.kind === "deck"
    || resource.kind === "document"
    || href.endsWith(".pdf")
    || href.endsWith(".doc")
    || href.endsWith(".docx")
    || href.endsWith(".ppt")
    || href.endsWith(".pptx")
    || label.includes("deck")
    || label.includes("one pager")
    || label.includes("one-pager")
    || label.includes("brief")
    || label.includes("pdf");
}

function buildDocumentAssets(dataPack: AcceleratorDataPack): BfnDocumentAsset[] {
  const resources = compact<BfnDocumentAsset>([
    dataPack.documents.deck
      ? {
          label: dataPack.documents.deck.label,
          description: dataPack.documents.deck.description ?? null,
          href: dataPack.documents.deck.href ?? null,
          ...(typeof dataPack.documents.deck.thumbnailUrl === "string"
            ? {
                thumbnailUrl: dataPack.documents.deck.thumbnailUrl,
              }
            : {}),
          kind: dataPack.documents.deck.kind,
          ...(dataPack.documents.deck.documentClassification
            ? {
                documentClassification: dataPack.documents.deck.documentClassification,
              }
            : {}),
          ...(dataPack.documents.deck.portalGroup
            ? {
                portalGroup: dataPack.documents.deck.portalGroup,
              }
            : {}),
          ...(dataPack.documents.deck.contentOrigin
            ? {
                contentOrigin: dataPack.documents.deck.contentOrigin,
              }
            : {}),
          ...(typeof dataPack.documents.deck.contentType === "string"
            ? {
                contentType: dataPack.documents.deck.contentType,
              }
            : {}),
        }
      : null,
    ...dataPack.documents.resources
      .filter((resource) => isDocumentResource(resource))
      .map((resource) => ({
        label: resource.label,
        description: resource.description ?? null,
        href: resource.href ?? null,
        ...(typeof resource.thumbnailUrl === "string"
          ? {
              thumbnailUrl: resource.thumbnailUrl,
            }
          : {}),
        kind: resource.kind,
        ...(resource.documentClassification
          ? {
              documentClassification: resource.documentClassification,
            }
          : {}),
        ...(resource.portalGroup
          ? {
              portalGroup: resource.portalGroup,
            }
          : {}),
        ...(resource.contentOrigin
          ? {
              contentOrigin: resource.contentOrigin,
            }
          : {}),
        ...(typeof resource.contentType === "string"
          ? {
              contentType: resource.contentType,
            }
          : {}),
      })),
  ]);

  return dedupeByKey(resources, (resource) => `${lower(resource.label)}:${lower(resource.href)}`).slice(0, 3);
}

function buildIntroVideoAsset(dataPack: AcceleratorDataPack): BfnVideoAsset | null {
  const resourceVideo = dataPack.documents.resources.find((resource) => {
    const label = `${lower(resource.label)} ${lower(resource.description)}`;
    return isVideoHref(resource.href)
      || label.includes("video")
      || label.includes("demo");
  });

  if (resourceVideo) {
    return {
      label: resourceVideo.label,
      description: resourceVideo.description ?? null,
      href: resourceVideo.href ?? null,
    };
  }

  if (isVideoHref(dataPack.startup.demoUrl)) {
    return {
      label: "Intro video",
      description: dataPack.pitch.summary ?? dataPack.startup.oneLiner ?? null,
      href: dataPack.startup.demoUrl,
    };
  }

  return null;
}

export function isBfnBrandShell(dataPack: AcceleratorDataPack) {
  const tenantName = lower(dataPack.branding.tenantName);
  return tenantName.includes("black founders network")
    || tenantName.includes("bfn")
    || (tenantName.includes("toronto") && tenantName.includes("entrepreneurship"));
}

export function buildBfnPortfolioViewModel(
  dataPack: AcceleratorDataPack,
  presentation: AcceleratorPresentation,
): BfnPortfolioViewModel {
  const socials = buildSocialLinks(dataPack);
  const startupDisplayName = pickStartupDisplayName(dataPack.startup.name);
  const founderTitle = compact([
    readFounderDisplayString(dataPack.founder.role),
    startupDisplayName ? `, ${startupDisplayName}` : null,
  ]).join("");
  const founderName = readFounderDisplayString(dataPack.founder.name) ?? startupDisplayName ?? "Founder";

  return {
    founder: {
      name: founderName,
      initials: initialsFromName(founderName),
      title: founderTitle || "Founder",
      location: dataPack.founder.location ?? dataPack.startup.location,
      cohort: dataPack.program.cohort,
      summary: dataPack.pitch.summary ?? dataPack.startup.overview ?? dataPack.startup.vision,
      imageUrl: resolveAcceleratorFounderImageUrl(dataPack),
      identityGradientKey: dataPack.founder.identityGradientKey,
      socials,
    },
    metrics: buildMetricItems(dataPack, presentation),
    snapshot: {
      bio: dataPack.founder.bio,
      strengths: dataPack.networking.strengths.length > 0
        ? dataPack.networking.strengths.join(", ")
        : null,
      growingAreas: dataPack.networking.growthAreas.length > 0
        ? dataPack.networking.growthAreas.join(", ")
        : null,
    },
    venture: {
      name: startupDisplayName ?? "Venture",
      pitch: dataPack.startup.oneLiner ?? dataPack.startup.overview ?? dataPack.startup.vision,
      pitchSource: dataPack.startup.oneLiner
        ? "startup_one_liner"
        : dataPack.startup.overview
          ? "startup_overview"
          : dataPack.startup.vision
            ? "startup_vision"
            : "none",
      industry: dataPack.startup.industries.length > 0
        ? dataPack.startup.industries.slice(0, 4)
        : compact([dataPack.startup.market]).map((item) => titleCaseWords(item)),
      businessModel: dataPack.startup.businessModel,
      stage: dataPack.startup.stage,
      teamSize: dataPack.startup.teamSize,
    },
    meta: {
      readinessLabel: presentation.readinessLabel,
      readinessScore: presentation.readinessScore,
      tenantLogoUrl: dataPack.branding.logoUrl,
    },
    goals: buildGoalRows(dataPack),
    openTo: buildOpenToItems(dataPack),
    contact: buildContactItems(dataPack),
    assets: {
      website: buildWebsiteAsset(dataPack),
      documents: buildDocumentAssets(dataPack),
      introVideo: buildIntroVideoAsset(dataPack),
    },
  };
}
