import type {
  TenantPortfolioIndex,
  TenantPortfolioIndexFieldKey,
  TenantPortfolioIndexLink,
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import { resolveTenantIndexFieldPolicyRule } from "./field-policy";

export type TenantDiscoveryAudience = "tenant_member" | "operator";

function normalizeDiscoverabilityConfirmation(record: TenantPortfolioIndexRecord) {
  // The current system publishes from a shared founder-portal truth layer. Until
  // per-field confirmation state exists, a published profile is the safe proxy
  // for founder-confirmed discovery fields.
  return record.founderClaimed || record.status === "published";
}

function isFieldDiscoverable(args: {
  record: TenantPortfolioIndexRecord;
  fieldKey: TenantPortfolioIndexFieldKey;
  audience: TenantDiscoveryAudience;
}) {
  const rule = resolveTenantIndexFieldPolicyRule(args.fieldKey);
  if (args.record.status === "archived") {
    return false;
  }

  switch (rule.tenantDiscoverySafety) {
    case "always_discoverable_if_present":
      return true;
    case "operator_only_discoverable":
      return args.audience === "operator";
    case "discoverable_after_founder_confirmation":
      return normalizeDiscoverabilityConfirmation(args.record);
    case "discoverable_after_operator_approval":
      return false;
    case "never_discoverable":
    default:
      return false;
  }
}

function filterDiscoverableLinks(args: {
  links: readonly TenantPortfolioIndexLink[];
  audience: TenantDiscoveryAudience;
}) {
  return args.links.filter((link) => {
    if (link.kind === "schedule") {
      return false;
    }

    if (link.kind === "founder" || link.kind === "website" || link.kind === "demo") {
      return true;
    }

    return args.audience === "operator";
  });
}

export function projectTenantPortfolioIndexRecordForDiscovery(args: {
  record: TenantPortfolioIndexRecord;
  audience?: TenantDiscoveryAudience;
}) : TenantPortfolioIndexRecord {
  const audience = args.audience ?? "tenant_member";
  const { record } = args;

  return {
    ...record,
    founderName: isFieldDiscoverable({ record, fieldKey: "founderName", audience }) ? record.founderName : null,
    founderEmail: isFieldDiscoverable({ record, fieldKey: "founderEmail", audience }) ? record.founderEmail : null,
    founderRole: isFieldDiscoverable({ record, fieldKey: "founderRole", audience }) ? record.founderRole : null,
    founderLocation: isFieldDiscoverable({ record, fieldKey: "founderLocation", audience }) ? record.founderLocation : null,
    founderBio: isFieldDiscoverable({ record, fieldKey: "founderBio", audience }) ? record.founderBio : null,
    headline: isFieldDiscoverable({ record, fieldKey: "headline", audience }) ? record.headline : null,
    stage: isFieldDiscoverable({ record, fieldKey: "stage", audience }) ? record.stage : null,
    revenueStatus: isFieldDiscoverable({ record, fieldKey: "revenueStatus", audience }) ? record.revenueStatus : null,
    industries: isFieldDiscoverable({ record, fieldKey: "industries", audience }) ? record.industries : [],
    cohort: isFieldDiscoverable({ record, fieldKey: "cohort", audience }) ? record.cohort : null,
    openTo: isFieldDiscoverable({ record, fieldKey: "openTo", audience }) ? record.openTo : [],
    supportAreas: isFieldDiscoverable({ record, fieldKey: "supportAreas", audience }) ? record.supportAreas : [],
    supportQuestions: isFieldDiscoverable({ record, fieldKey: "supportQuestions", audience }) ? record.supportQuestions : [],
    mentorExpertise: isFieldDiscoverable({ record, fieldKey: "mentorExpertise", audience }) ? record.mentorExpertise : [],
    expertiseOffered: isFieldDiscoverable({ record, fieldKey: "expertiseOffered", audience }) ? record.expertiseOffered : [],
    peerTopics: isFieldDiscoverable({ record, fieldKey: "peerTopics", audience }) ? record.peerTopics : [],
    strengths: isFieldDiscoverable({ record, fieldKey: "strengths", audience }) ? record.strengths : [],
    growthAreas: isFieldDiscoverable({ record, fieldKey: "growthAreas", audience }) ? record.growthAreas : [],
    goals: isFieldDiscoverable({ record, fieldKey: "goals", audience }) ? record.goals : [],
    qualitiesSought: isFieldDiscoverable({ record, fieldKey: "qualitiesSought", audience }) ? record.qualitiesSought : [],
    currentTools: isFieldDiscoverable({ record, fieldKey: "currentTools", audience }) ? record.currentTools : [],
    links: filterDiscoverableLinks({
      links: record.links,
      audience,
    }),
  };
}

export function projectTenantPortfolioIndexForDiscovery(args: {
  index: TenantPortfolioIndex;
  audience?: TenantDiscoveryAudience;
}) : TenantPortfolioIndex {
  return {
    ...args.index,
    records: args.index.records.map((record) => projectTenantPortfolioIndexRecordForDiscovery({
      record,
      audience: args.audience,
    })),
  };
}
