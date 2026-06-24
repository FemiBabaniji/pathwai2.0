import type {
  TenantPortfolioIndexLink,
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import { resolveAcceleratorFounderImageUrl } from "@/lib/accelerator/founder-image";
import { projectTenantPortfolioIndexRecordForDiscovery } from "@/lib/accelerator/trust-policy/discovery";
import type { AcceleratorNetworkDirectoryProfile } from "./types";
import { normalizeAcceleratorDirectoryLinks } from "./link-kinds";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(
  record: TenantPortfolioIndexRecord,
): AcceleratorNetworkDirectoryProfile {
  const projected = projectTenantPortfolioIndexRecordForDiscovery({
    record,
    audience: "tenant_member",
  });
  const links = normalizeAcceleratorDirectoryLinks(projected.links as readonly TenantPortfolioIndexLink[]);

  return {
    id: projected.portalId,
    slug: readString(projected.portalSlug) ?? projected.portalId,
    founderName: projected.founderName ?? projected.startupName ?? "Founder",
    founderRole: projected.founderRole,
    founderLocation: projected.founderLocation,
    founderBio: projected.founderBio,
    imageUrl: projected.rawDataPack ? resolveAcceleratorFounderImageUrl(projected.rawDataPack) : null,
    startupName: projected.startupName,
    headline: projected.headline,
    stage: projected.stage,
    industries: [...projected.industries],
    cohort: projected.cohort,
    openTo: [...projected.openTo],
    supportAreas: [...projected.supportAreas],
    mentorExpertise: [...projected.mentorExpertise],
    expertiseOffered: [...projected.expertiseOffered],
    peerTopics: [...projected.peerTopics],
    strengths: [...projected.strengths],
    growthAreas: [...projected.growthAreas],
    goals: [...projected.goals],
    qualitiesSought: [...projected.qualitiesSought],
    currentTools: [...projected.currentTools],
    links,
    updatedAt: projected.updatedAt,
    publishedAt: projected.publishedAt,
  };
}

export function hydrateAcceleratorNetworkDirectoryProfiles(
  records: readonly TenantPortfolioIndexRecord[],
) {
  return records.map((record) => mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record));
}
