import type {
  TenantPortfolioIndexFieldKey,
  TenantPortfolioIndexFieldSource,
  TenantMentorProfile,
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
  TenantPortfolioIndexRecordStatus,
} from "@/lib/accelerator/tenant-controller";
import {
  buildTenantPortfolioIndex,
  normalizeTenantPortfolioStrings,
} from "@/lib/accelerator/tenant-controller";

const TENANT = {
  id: "tenant-1",
  slug: "bfn-uoft",
  name: "BFN Incubator UofT",
  hostname: "bfn-uoft.coarray.com",
} as const;

const DEFAULT_TIMESTAMP = "2026-05-04T12:00:00.000Z";

export const TENANT_MATCH_SOURCE_PORTAL_ID = "portal-atlas";
export const TENANT_NO_MATCH_SOURCE_PORTAL_ID = "portal-solo";

export function buildTenantCapabilityRecord(args: {
  portalId: string;
  portalSlug?: string;
  startupName: string;
  founderName?: string | null;
  founderEmail?: string | null;
  founderRole?: string | null;
  founderLocation?: string | null;
  founderBio?: string | null;
  headline?: string | null;
  stage?: string | null;
  cohort?: string | null;
  industries?: string[];
  openTo?: string[];
  supportAreas?: string[];
  supportQuestions?: string[];
  mentorExpertise?: string[];
  expertiseOffered?: string[];
  peerTopics?: string[];
  strengths?: string[];
  growthAreas?: string[];
  goals?: string[];
  qualitiesSought?: string[];
  currentTools?: string[];
  readinessScore?: number | null;
  readinessLabel?: string | null;
  status?: TenantPortfolioIndexRecordStatus;
  updatedAt?: string | null;
  fieldSources?: Partial<Record<TenantPortfolioIndexFieldKey, TenantPortfolioIndexFieldSource>>;
}) : TenantPortfolioIndexRecord {
  const updatedAt = args.updatedAt ?? DEFAULT_TIMESTAMP;

  return {
    tenantId: TENANT.id,
    portalId: args.portalId,
    portalSlug: args.portalSlug ?? args.portalId,
    packetId: args.portalId,
    founderName: args.founderName ?? `${args.startupName} Founder`,
    founderEmail: args.founderEmail ?? null,
    founderRole: args.founderRole ?? "Founder",
    founderLocation: args.founderLocation ?? null,
    founderBio: args.founderBio ?? null,
    startupName: args.startupName,
    headline: args.headline ?? null,
    stage: args.stage ?? null,
    revenueStatus: null,
    industries: normalizeTenantPortfolioStrings(args.industries ?? []),
    cohort: args.cohort ?? "BFN 2026",
    openTo: normalizeTenantPortfolioStrings(args.openTo ?? []),
    supportAreas: normalizeTenantPortfolioStrings(args.supportAreas ?? []),
    supportQuestions: normalizeTenantPortfolioStrings(args.supportQuestions ?? []),
    mentorExpertise: normalizeTenantPortfolioStrings(args.mentorExpertise ?? []),
    expertiseOffered: normalizeTenantPortfolioStrings(args.expertiseOffered ?? []),
    peerTopics: normalizeTenantPortfolioStrings(args.peerTopics ?? []),
    strengths: normalizeTenantPortfolioStrings(args.strengths ?? []),
    growthAreas: normalizeTenantPortfolioStrings(args.growthAreas ?? []),
    goals: normalizeTenantPortfolioStrings(args.goals ?? []),
    qualitiesSought: normalizeTenantPortfolioStrings(args.qualitiesSought ?? []),
    currentTools: normalizeTenantPortfolioStrings(args.currentTools ?? []),
    links: [],
    readinessScore: args.readinessScore ?? null,
    readinessLabel: args.readinessLabel ?? null,
    founderClaimed: true,
    status: args.status ?? "published",
    updatedAt,
    publishedAt: updatedAt,
    lastActivityAt: updatedAt,
    fieldSources: args.fieldSources,
    rawDataPack: undefined,
  };
}

export function buildTenantCapabilityFixtureIndex(records: ReadonlyArray<TenantPortfolioIndexRecord>) {
  return buildTenantPortfolioIndex({
    tenant: TENANT,
    records,
    source: "controller_projection",
    generatedAt: DEFAULT_TIMESTAMP,
  });
}

export function buildMultiFounderTenantIndexFixture() : TenantPortfolioIndex {
  return buildTenantCapabilityFixtureIndex([
    buildTenantCapabilityRecord({
      portalId: TENANT_MATCH_SOURCE_PORTAL_ID,
      portalSlug: "atlas-health",
      startupName: "Atlas Health",
      founderName: "Alicia Stone",
      founderEmail: "alicia@atlashealth.example.com",
      founderRole: "CEO",
      founderLocation: "Toronto",
      founderBio: "Building a care navigation platform for newcomer families.",
      headline: "Care navigation for newcomer families",
      stage: "MVP",
      industries: ["Health Tech", "Community Care", "Health Tech"],
      openTo: ["Peer Mentorship", "Investors", "Peer Mentorship"],
      supportAreas: ["Fundraising", "Brand Partners", "Fundraising"],
      mentorExpertise: ["Go-to-market"],
      expertiseOffered: ["Product Strategy"],
      strengths: ["Community Design"],
      growthAreas: ["Fundraising"],
      goals: ["Hospital pilots"],
      currentTools: ["HubSpot"],
    }),
    buildTenantCapabilityRecord({
      portalId: "portal-beacon",
      portalSlug: "beacon-care",
      startupName: "Beacon Care",
      founderName: "Bianca Reed",
      founderEmail: "bianca@beaconcare.example.com",
      founderRole: "Co-founder",
      founderLocation: "Toronto",
      founderBio: "Improving family care coordination with AI.",
      headline: "Family care coordination with an AI assistant",
      stage: "MVP",
      industries: ["Health Tech"],
      openTo: ["Peer Mentorship"],
      supportAreas: ["Fundraising"],
      mentorExpertise: ["Fundraising"],
      expertiseOffered: ["Clinical Operations"],
      strengths: ["Product Strategy"],
      growthAreas: ["Hiring"],
      goals: ["Provider pilots"],
    }),
    buildTenantCapabilityRecord({
      portalId: "portal-north",
      portalSlug: "north-loop",
      startupName: "North Loop",
      founderName: "Noah Kim",
      founderEmail: "noah@northloop.example.com",
      founderRole: "Founder",
      founderLocation: "Toronto",
      founderBio: "Helping care teams keep patients engaged.",
      headline: "Patient engagement workflows for care teams",
      stage: "Pre-seed",
      industries: ["Health Tech"],
      openTo: ["Peer Mentorship"],
      supportAreas: ["Customer Discovery"],
      mentorExpertise: ["Operations"],
      expertiseOffered: ["Product Strategy"],
      strengths: ["User Research"],
      goals: ["Design partners"],
    }),
    buildTenantCapabilityRecord({
      portalId: "portal-orbit",
      portalSlug: "orbit-stack",
      startupName: "Orbit Stack",
      founderName: "Olivia Marsh",
      founderEmail: "olivia@orbitstack.example.com",
      founderRole: "Founder",
      founderLocation: "Toronto",
      founderBio: "Workflow tooling for community health organizations.",
      headline: "Workflow tooling for community health programs",
      stage: "Series A",
      industries: ["Health Tech"],
      openTo: ["Peer Mentorship"],
      supportAreas: ["Operations"],
      mentorExpertise: ["Revenue"],
      expertiseOffered: ["Product Strategy"],
      strengths: ["Workflow Design"],
      goals: ["Channel partnerships"],
    }),
    buildTenantCapabilityRecord({
      portalId: "portal-drift",
      portalSlug: "drift-works",
      startupName: "Drift Works",
      founderName: "Derrick Hall",
      founderEmail: "derrick@driftworks.example.com",
      founderRole: "Founder",
      founderLocation: "Calgary",
      founderBio: "Climate tooling for industrial retrofits.",
      headline: "Climate retrofit planning tools",
      stage: "Seed",
      industries: ["Climate Tech"],
      openTo: ["Hiring"],
      supportAreas: ["Manufacturing"],
      mentorExpertise: ["Procurement"],
      expertiseOffered: ["Hardware"],
      strengths: ["Distribution"],
      goals: ["Factory deployment"],
    }),
    buildTenantCapabilityRecord({
      portalId: "portal-sparrow",
      portalSlug: "sparrow-labs",
      startupName: "Sparrow Labs",
      founderName: "Sara Pope",
      founderEmail: "sara@sparrowlabs.example.com",
      founderRole: "Founder",
      founderLocation: "Montreal",
      founderBio: null,
      headline: null,
      stage: null,
      industries: ["", " "],
      openTo: ["Investors", "Investors"],
      supportAreas: ["Fundraising", " "],
      mentorExpertise: [],
      expertiseOffered: [],
      strengths: [],
      goals: [],
    }),
  ]);
}

export function buildNoMatchTenantIndexFixture() : TenantPortfolioIndex {
  return buildTenantCapabilityFixtureIndex([
    buildTenantCapabilityRecord({
      portalId: TENANT_NO_MATCH_SOURCE_PORTAL_ID,
      portalSlug: "solo-health",
      startupName: "Solo Health",
      founderName: "Sam Lee",
      founderEmail: "sam@solohealth.example.com",
      founderLocation: "Toronto",
      founderBio: "A solo workflow for patient reminders.",
      headline: "Patient reminders for small clinics",
      stage: "MVP",
      industries: ["Health Tech"],
      openTo: ["Investors"],
      supportAreas: ["Fundraising"],
      expertiseOffered: ["Operations"],
      strengths: ["Community Design"],
      goals: ["Clinic pilots"],
    }),
    buildTenantCapabilityRecord({
      portalId: "portal-summit",
      portalSlug: "summit-climate",
      startupName: "Summit Climate",
      founderName: "Sonia West",
      founderEmail: "sonia@summitclimate.example.com",
      founderLocation: "Vancouver",
      founderBio: "Decarbonization analytics for logistics fleets.",
      headline: "Logistics decarbonization analytics",
      stage: "Seed",
      industries: ["Climate Tech"],
      openTo: ["Hiring"],
      supportAreas: ["Manufacturing"],
      expertiseOffered: ["Hardware"],
      strengths: ["Distribution"],
      goals: ["Pilot customers"],
    }),
  ]);
}

export function buildComplementaryFounderTenantIndexFixture() : TenantPortfolioIndex {
  return buildTenantCapabilityFixtureIndex([
    buildTenantCapabilityRecord({
      portalId: "portal-ember",
      portalSlug: "ember-finance",
      startupName: "Ember Finance",
      founderName: "Eden Brooks",
      founderLocation: "Toronto",
      headline: "Financial tooling for immigrant founders",
      stage: "Seed",
      industries: ["Fintech"],
      openTo: ["Peer Mentorship", "Investors"],
      supportAreas: ["Pricing", "Fundraising"],
      mentorExpertise: ["Go-to-market"],
      growthAreas: ["Pricing"],
      goals: ["Enterprise pilots"],
      readinessScore: 78,
      readinessLabel: "launch_ready",
    }),
    buildTenantCapabilityRecord({
      portalId: "portal-harbor",
      portalSlug: "harbor-ops",
      startupName: "Harbor Ops",
      founderName: "Hana Doyle",
      founderLocation: "Toronto",
      headline: "RevOps support for scaling B2B teams",
      stage: "Seed",
      industries: ["Fintech", "SaaS"],
      openTo: ["Peer Mentorship"],
      supportAreas: ["Hiring"],
      expertiseOffered: ["Pricing", "Go-to-market"],
      strengths: ["Revenue Operations"],
      peerTopics: ["Enterprise pilots"],
      readinessScore: 84,
      readinessLabel: "launch_ready",
    }),
    buildTenantCapabilityRecord({
      portalId: "portal-lattice",
      portalSlug: "lattice-growth",
      startupName: "Lattice Growth",
      founderName: "Lena Ruiz",
      founderLocation: "Vancouver",
      headline: "Growth experiments for SaaS teams",
      stage: "Series A",
      industries: ["SaaS"],
      openTo: ["Hiring"],
      supportAreas: ["Demand generation"],
      expertiseOffered: ["Branding"],
      strengths: ["Growth"],
      readinessScore: 66,
      readinessLabel: "building",
    }),
  ]);
}

export function buildTenantMentorFixtureSet() : TenantMentorProfile[] {
  return [
    {
      tenantId: TENANT.id,
      mentorId: "mentor-fundraising",
      mentorName: "Jordan Lee",
      headline: "Seed fundraising advisor for health and fintech founders",
      industries: ["Health Tech", "Fintech"],
      expertise: ["Fundraising", "Investor Strategy"],
      strengths: ["Pitch Narrative"],
      topics: ["Pricing"],
      compatibleStages: ["MVP", "Seed", "Pre-seed"],
      availability: "available",
      capacity: 3,
      updatedAt: DEFAULT_TIMESTAMP,
    },
    {
      tenantId: TENANT.id,
      mentorId: "mentor-ops",
      mentorName: "Maya Chen",
      headline: "Operator for clinical and care delivery rollouts",
      industries: ["Health Tech"],
      expertise: ["Clinical Operations", "Hospital pilots"],
      strengths: ["Partnerships"],
      topics: ["Go-to-market"],
      compatibleStages: ["MVP", "Seed", "Series A"],
      availability: "limited",
      capacity: 1,
      updatedAt: DEFAULT_TIMESTAMP,
    },
    {
      tenantId: TENANT.id,
      mentorId: "mentor-brand",
      mentorName: "Nina Alvarez",
      headline: "Brand advisor for mission-led consumer startups",
      industries: ["Consumer", "SaaS"],
      expertise: ["Branding"],
      strengths: ["Storytelling"],
      topics: ["Community Design"],
      compatibleStages: ["Pre-seed", "Seed"],
      availability: "paused",
      capacity: 0,
      updatedAt: DEFAULT_TIMESTAMP,
    },
  ];
}
