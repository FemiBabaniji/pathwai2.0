import {
  buildPublishedSnapshotFieldSources,
  readString,
} from "./build-tenant-portfolio-index-record-helpers";
import type {
  TenantPortfolioIndexFieldKey,
  TenantPortfolioIndexFieldSource,
  TenantPortfolioIndexLink,
} from "./schema";

export { buildPublishedSnapshotFieldSources, readString };

export function humanizeKey(value: string | null | undefined) {
  const normalized = readString(value);
  if (!normalized) return null;
  return normalized
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

export function dedupeLinks(links: TenantPortfolioIndexLink[]) {
  const seen = new Set<string>();

  return links.filter((link) => {
    const key = link.href.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function buildImmigrationPublishedSnapshotFieldSources(args: {
  updatedAt: string | null;
  source?: TenantPortfolioIndexFieldSource["source"];
}) {
  return buildPublishedSnapshotFieldSources({
    updatedAt: args.updatedAt,
    source: args.source,
    overridePaths: {
      founderName: "workspace.people[0].displayName",
      founderEmail: "claimEmail",
      founderRole: "workspace.people[0].relationshipLabel",
      founderLocation: "workspace.people[0].residenceCountry",
      founderBio: "workspace.matter.summary",
      startupName: "workspace.matter.displayName",
      headline: "workspace.matter.summary",
      stage: "workspace.stageSummary.activeLabel",
      revenueStatus: "workspace.matter.verificationStatus",
      industries: "workspace.matter.pathway|stream|jurisdiction",
      cohort: "workspace.matter.currentMacroStage",
      supportAreas: "workspace.requests[*].title",
      supportQuestions: "workspace.requests[*].description",
      goals: "workspace.stageSummary|workspace.matter.deadlineAt",
    } satisfies Partial<Record<TenantPortfolioIndexFieldKey, string>>,
  });
}
