import type {
  AcceleratorPublishedSnapshot,
} from "@/lib/accelerator/published-snapshot";
import type {
  TenantPortfolioIndexFieldKey,
  TenantPortfolioIndexFieldSource,
  TenantPortfolioIndexLink,
} from "./schema";

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function dedupeLinks(links: TenantPortfolioIndexLink[]) {
  const seen = new Set<string>();

  return links.filter((link) => {
    const key = link.href.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function resolveLinkKind(args: {
  href: string;
  label?: string | null;
  fallback?: TenantPortfolioIndexLink["kind"];
}) : TenantPortfolioIndexLink["kind"] {
  const href = args.href.toLowerCase();
  const label = (args.label ?? "").toLowerCase();

  if (href.includes("calendly.com") || href.includes("cal.com") || label.includes("schedule")) {
    return "schedule";
  }
  if (href.includes("linkedin.com") || label.includes("linkedin")) {
    return "founder";
  }
  if (href === "" && args.fallback) {
    return args.fallback;
  }
  return args.fallback ?? "link";
}

export function buildIndexLinks(snapshot: AcceleratorPublishedSnapshot) {
  const dataPack = snapshot.acceleratorDataPack;
  const resourceLinks = dataPack.documents.resources
    .filter((resource) => typeof resource.href === "string" && resource.href.trim().length > 0)
    .map((resource) => ({
      label: resource.label,
      href: resource.href ?? "",
      kind: resolveLinkKind({
        href: resource.href ?? "",
        label: resource.label,
        fallback: resource.kind === "link" ? "link" : resource.kind === "deck" ? "demo" : "link",
      }),
    } satisfies TenantPortfolioIndexLink));

  return dedupeLinks([
    ...(dataPack.founder.link
      ? [{
          label: "Founder profile",
          href: dataPack.founder.link,
          kind: "founder" as const,
        }]
      : []),
    ...(dataPack.startup.website
      ? [{
          label: "Company website",
          href: dataPack.startup.website,
          kind: "website" as const,
        }]
      : []),
    ...(dataPack.startup.demoUrl
      ? [{
          label: "Product demo",
          href: dataPack.startup.demoUrl,
          kind: "demo" as const,
        }]
      : []),
    ...resourceLinks,
  ]);
}

const DEFAULT_FIELD_PATHS: Record<TenantPortfolioIndexFieldKey, string> = {
  founderName: "acceleratorDataPack.founder.name",
  founderEmail: "acceleratorDataPack.founder.email",
  founderRole: "acceleratorDataPack.founder.role",
  founderLocation: "acceleratorDataPack.founder.location",
  founderBio: "acceleratorDataPack.founder.bio",
  startupName: "acceleratorDataPack.startup.name",
  headline: "acceleratorDataPack.startup.oneLiner",
  stage: "acceleratorDataPack.startup.stage",
  revenueStatus: "acceleratorDataPack.traction.revenueStatus",
  industries: "acceleratorDataPack.startup.industries",
  cohort: "acceleratorDataPack.program.cohort",
  openTo: "acceleratorDataPack.networking.openTo",
  supportAreas: "acceleratorDataPack.networking.supportAreas",
  supportQuestions: "acceleratorDataPack.networking.supportQuestions",
  mentorExpertise: "acceleratorDataPack.networking.mentorExpertise",
  expertiseOffered: "acceleratorDataPack.networking.expertiseOffered",
  peerTopics: "acceleratorDataPack.networking.peerTopics",
  strengths: "acceleratorDataPack.networking.strengths",
  growthAreas: "acceleratorDataPack.networking.growthAreas",
  goals: "acceleratorDataPack.program.goals",
  qualitiesSought: "acceleratorDataPack.networking.qualitiesSought",
  currentTools: "acceleratorDataPack.networking.currentTools",
};

export function buildPublishedSnapshotFieldSources(args: {
  updatedAt: string | null;
  overridePaths?: Partial<Record<TenantPortfolioIndexFieldKey, string>>;
  source?: TenantPortfolioIndexFieldSource["source"];
}) {
  const fieldSources: Partial<Record<TenantPortfolioIndexFieldKey, TenantPortfolioIndexFieldSource>> = {};

  for (const [fieldKey, defaultPath] of Object.entries(DEFAULT_FIELD_PATHS) as Array<[TenantPortfolioIndexFieldKey, string]>) {
    fieldSources[fieldKey] = {
      path: args.overridePaths?.[fieldKey] ?? defaultPath,
      source: args.source ?? "published_snapshot",
      updatedAt: args.updatedAt,
    };
  }

  return fieldSources;
}
