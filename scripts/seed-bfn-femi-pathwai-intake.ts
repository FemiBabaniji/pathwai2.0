import { loadLocalEnvFiles } from "./_load-env";
import type { AcceleratorIntakePayload } from "@/lib/accelerator/intake/mapping";
import { submitFounderIntake } from "@/lib/accelerator/intake/submit-founder-intake";
import { loadTenantPortfolioIndexFromPublishedPortals } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { resolveTenantBySlug } from "@/lib/tenant/resolve";

loadLocalEnvFiles();

type JsonRecord = Record<string, unknown>;

type CliOptions = {
  tenantSlug: string;
  startupName: string;
  companyName: string;
  email: string;
  allowExisting: boolean;
};

const DEFAULT_TENANT_SLUG = "bfn-uoft";
const FOUNDER_NAME = "Femi Babs";
const CANONICAL_STARTUP_NAME = "Pathwai";
const SOURCE_DOCUMENT = "Green Simple Company Project Proposal.pdf";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readFlag(flag: string) {
  return process.argv.includes(flag);
}

function readStringFlag(flag: string) {
  const index = process.argv.indexOf(flag);
  if (index < 0) return null;
  return readString(process.argv[index + 1]);
}

function printHelp() {
  console.log(
    [
      "Usage: node --import tsx scripts/seed-bfn-femi-pathwai-intake.ts [options]",
      "",
      "Options:",
      "  --tenant-slug <slug>    Tenant slug to submit against. Default: bfn-uoft",
      "  --startup-name <name>   Override the submitted startup name. Default: Pathwai",
      "  --company-name <name>   Override the submitted company name. Default: same as startup name",
      "  --email <email>         Override the founder email. Default: femi@pathwai.com",
      "  --allow-existing        Allow creating another submission even if the same founder/startup pair already exists",
      "  --help                  Show this help message",
      "",
      "Examples:",
      "  node --import tsx scripts/seed-bfn-femi-pathwai-intake.ts",
      "  node --import tsx scripts/seed-bfn-femi-pathwai-intake.ts --startup-name \"Pathwai Test\" --email \"femi+pathwai-test@pathwai.com\"",
    ].join("\n"),
  );
}

function parseCliOptions(): CliOptions | null {
  if (readFlag("--help")) {
    printHelp();
    return null;
  }

  const startupName = readStringFlag("--startup-name") ?? CANONICAL_STARTUP_NAME;

  return {
    tenantSlug: readStringFlag("--tenant-slug") ?? DEFAULT_TENANT_SLUG,
    startupName,
    companyName: readStringFlag("--company-name") ?? startupName,
    email: readStringFlag("--email") ?? "femi@pathwai.com",
    allowExisting: readFlag("--allow-existing"),
  };
}

function withStartupName(text: string, startupName: string) {
  if (startupName === CANONICAL_STARTUP_NAME) return text;
  return text.replaceAll(CANONICAL_STARTUP_NAME, startupName);
}

function buildPathwaiIntakePayload(options: CliOptions) {
  return {
    tenantSlug: options.tenantSlug,
    firstName: "Femi",
    lastName: "Babs",
    founderName: FOUNDER_NAME,
    email: options.email,
    founderEmail: options.email,
    contactPhoneNumber: "+1 416 555 0131",
    mailingAddress: "140 College Street, Toronto, ON",
    personalSocialMediaHandles: [
      "https://www.linkedin.com/in/femi-babs",
      "https://pathwai.com",
    ],
    cohortAcceptedInto: "BFN Cohort Fall 2026",
    uoftStudentNumberAndAffiliation: "100245030 · Computer Science + Entrepreneurship",
    founderBio: withStartupName(
      "Femi Babs is building Pathwai, a Community System of Record (CSOR) for innovation communities. He is focused on solving the fragmentation that community operators face across member identity, lifecycle tracking, engagement analytics, and follow-up workflows. Pathwai is designed to help accelerators, founder networks, universities, and other structured ecosystems operate from one unified system instead of disconnected tools.",
      options.startupName,
    ),
    founderStrengths: [
      "Systems thinking",
      "Operator empathy",
      "Product strategy",
    ],
    founderGrowthAreas: [
      "Institutional sales",
      "Procurement navigation",
      "Fundraising narrative",
    ],
    startupName: options.startupName,
    companyName: options.companyName,
    startupStage: "MVP",
    stage: "MVP",
    industryAffiliation: [
      "CommunityTech",
      "Operations Software",
      "Professional Networking",
    ],
    companyWebsite: "https://pathwai.com",
    website: "https://pathwai.com",
    companySocialMediaHandles: [
      "https://pathwai.com",
    ],
    demoUrl: "https://pathwai.com",
    incorporated: "yes",
    startupMailingAddress: "230 Innovation Drive, Toronto, ON",
    companyVisionMission: "Become the infrastructure that powers community growth, connection, and measurable ROI.",
    companyBioElevatorPitch: withStartupName(
      "Pathwai is building a Community System of Record, an integrated operating system that helps innovation communities track members, automate lifecycle workflows, and measure engagement and ROI from one unified environment.",
      options.startupName,
    ),
    oneLiner: withStartupName(
      "Pathwai is a Community System of Record for innovation communities that need unified member identity, lifecycle automation, and measurable ROI.",
      options.startupName,
    ),
    overview: withStartupName(
      "Pathwai is building the system layer that innovation communities are missing. Instead of relying on disconnected event tools, spreadsheets, communication platforms, and CRMs, operators get one member profile, one lifecycle engine, one admin dashboard, and one intelligence layer for understanding community health, connection quality, and long-term outcomes.",
      options.startupName,
    ),
    problem: "Innovation communities rely on fragmented tools that split member identity, erase context between programs, and make it difficult to track engagement, automate follow-up, or prove ROI over time.",
    solution: "A unified operating system that centralizes portfolios, lifecycle states, engagement timelines, automations, analytics, and AI-assisted matchmaking for community operators and their members.",
    businessModel: "Tiered SaaS subscriptions, white-label customization fees, data ecosystem add-ons, and premium AI modules for matchmaking, summaries, and reporting.",
    market: "Innovation communities, accelerators, founder networks, universities, and community operations teams.",
    externalFunding: "Currently raising at a $5M-$6M pre-money valuation with a pilot-first commercialization plan.",
    revenueStatus: "Pre-revenue",
    traction: withStartupName(
      "Pathwai has a clear pilot-first commercialization model, a documented product architecture, defined tiered pricing, and target segments across incubators, accelerators, founder communities, and university innovation hubs. The immediate goal is to secure 3-5 anchor pilots and turn operational wins into case studies and institutional proof.",
      options.startupName,
    ),
    metrics: [
      {
        label: "Stage",
        value: "MVP",
        context: "Pilot-ready community OS",
      },
      {
        label: "Pilot Goal",
        value: "3-5 anchors",
        context: "Initial validation target",
      },
      {
        label: "ACV",
        value: "$30K-$60K",
        context: "Core institutional pricing range",
      },
      {
        label: "TAM",
        value: "$8.74B",
        context: "Community software market",
      },
    ],
    topGoals: [
      "Secure 3-5 anchor pilots in structured innovation communities",
      "Prove measurable ROI across lifecycle automation, connection quality, and operator efficiency",
      "Convert pilot outcomes into case studies that shorten institutional sales cycles",
    ],
    milestones: [
      "By Q3 2026: Secure first anchor pilot and define clear success metrics",
      "By Q4 2026: Capture before-and-after engagement and automation outcomes from pilot users",
      "By Q1 2027: Turn pilot evidence into case studies and institutional sales collateral",
    ],
    challenges: "The biggest challenge right now is turning a strong vision for community infrastructure into a budgeted institutional software priority. Pathwai has a compelling product story, but still needs sharper pilot design, procurement-friendly packaging, and proof that it belongs in a real operating budget rather than being treated like a temporary networking tool.",
    supportRanking: [
      "Go-to-Market/Sales Strategy",
      "Financial Planning/Fundraising",
      "Product Development/Tech Strategy",
    ],
    biggestHurdle: withStartupName(
      "Securing 3-5 anchor pilots with measurable before-and-after outcomes that prove Pathwai is infrastructure, not just a networking app.",
      options.startupName,
    ),
    supportQuestions: [
      withStartupName(
        "How should Pathwai structure pilot scopes so buyers see operational ROI quickly without creating heavy implementation overhead?",
        options.startupName,
      ),
      "Which early customer segments are most likely to become strong case studies and reference accounts for institutional sales?",
    ],
    technicalSupportNeeded: "yes",
    legalCounselStatus: "no",
    mentorExpertiseNeeded: [
      "Community SaaS sales",
      "University and accelerator partnerships",
      "Workflow automation product strategy",
    ],
    learningPreference: "Short working sessions with operators who can pressure-test the next GTM or fundraising move.",
    resourceGaps: "Need stronger pilot design playbooks, clearer procurement-friendly ROI framing, and sharper examples of how to package integrations and analytics for institutional buyers.",
    legalSupportType: "Pilot agreements, white-label contracts, privacy review, and institutional procurement terms.",
    expertiseAreas: [
      "Community systems design",
      "Lifecycle modelling",
      "Operator workflow design",
    ],
    peerAdviceTopics: [
      "Pilot design",
      "Ecosystem partnerships",
      "Community analytics",
    ],
    giveHelpStyle: "Best in structured working sessions where strategy can quickly turn into concrete next steps, packaging decisions, or pilot changes.",
    openToSelections: [
      "Investors",
      "Pilot Customers",
      "Strategic Partners",
      "Mentorship",
    ],
    openTo: [
      "Investors",
      "Pilot Customers",
      "Strategic Partners",
      "Mentorship",
    ],
    founderQualitiesSought: [
      "Community operators with scale experience",
      "Institutional buyers who understand program operations",
      "Investors who value infrastructure plays",
    ],
    founderQualitiesDetails: "I'm looking for people who understand that community-building only becomes durable when identity, lifecycle, analytics, and operational workflows all live in the same system.",
    workingStyle: "Direct, systems-oriented, and focused on turning abstract community value into operational proof.",
    personalDevelopmentGoals: [
      "Strengthen institutional sales confidence without over-customizing the product",
      "Build a repeatable fundraising story grounded in community ROI and pilot outcomes",
    ],
    wellbeingSupport: "Protected focus time for product thinking, tighter prioritization, and stronger operating rhythms as sales and fundraising ramp together.",
    feedbackApproach: "Candid feedback that names the risk, then helps prioritize the fix.",
    successfulProgramExperience: "3-5 anchor pilots live, measurable proof of improved connection quality and operational efficiency, and a tighter institutional sales motion with clearer case studies.",
    programExpectations: "Warm intros to accelerators, universities, and founder communities, plus mentors who understand B2B SaaS packaging, ecosystem sales, and infrastructure storytelling.",
    priorAcceleratorPrograms: "No",
    hoursPerWeek: "12-15",
    absences: "No major absences planned.",
    virtualDays: "Tuesday and Thursday",
    virtualTimes: "Afternoons",
    virtualAccessibility: "No current virtual accessibility needs, but concise agendas and clear follow-up notes are appreciated.",
    inPersonDays: "Wednesday",
    inPersonTimes: "Late afternoon",
    inPersonAccessibility: "No current in-person accessibility needs.",
    currentTools: [
      "Slack",
      "Discord",
      "Airtable",
      "Supabase",
    ],
    shirtSize: "L",
    crewneckSize: "M",
    dietaryRestrictions: "No restrictions",
  } satisfies AcceleratorIntakePayload & JsonRecord;
}

async function run() {
  const options = parseCliOptions();
  if (!options) return;

  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Supabase service role not configured.");
  }

  const tenant = await resolveTenantBySlug(options.tenantSlug);
  if (!tenant) {
    throw new Error(`Tenant "${options.tenantSlug}" could not be found.`);
  }

  const tenantId = String(tenant.id);
  const tenantHostname = readString((tenant as Record<string, unknown>).hostname);
  const index = await loadTenantPortfolioIndexFromPublishedPortals({
    db,
    tenantId,
  });

  const exactMatches = (index?.records ?? [])
    .filter((record) => {
      const founderName = String(record.founderName ?? "").trim().toLowerCase();
      const startupName = String(record.startupName ?? "").trim().toLowerCase();
      return founderName === FOUNDER_NAME.toLowerCase() && startupName === options.startupName.toLowerCase();
    })
    .map((record) => ({
      founderName: record.founderName,
      startupName: record.startupName,
      portalSlug: record.portalSlug,
      stage: record.stage,
    }));

  if (exactMatches.length > 0 && !options.allowExisting) {
    throw new Error(
      [
        `A published BFN founder profile already exists for ${FOUNDER_NAME} / ${options.startupName}.`,
        "Use a distinct startup name or email for a fresh test submission, or rerun with --allow-existing.",
        `Example: node --import tsx scripts/seed-bfn-femi-pathwai-intake.ts --startup-name "${options.startupName} Test" --email "femi+pathwai-test@pathwai.com"`,
      ].join("\n"),
    );
  }

  const nearbyFounderMatches = (index?.records ?? [])
    .filter((record) => String(record.founderName ?? "").toLowerCase().includes("femi"))
    .map((record) => ({
      founderName: record.founderName,
      startupName: record.startupName,
      portalSlug: record.portalSlug,
      stage: record.stage,
    }));

  const payload = buildPathwaiIntakePayload(options);
  const result = await submitFounderIntake({
    db,
    payload,
    requestedTenantSlug: options.tenantSlug,
    currentHost: tenantHostname ?? null,
    sourceMetadata: {
      origin: "codex_manual_intake_seed_from_answers",
      founderSeedKey: "femi-babs-pathwai",
      sourceDocument: SOURCE_DOCUMENT,
      notes: "Founder intake answers provided directly by the user; startup-specific content came from the proposal and the manual form draft.",
    },
  });

  console.log(JSON.stringify({
    tenant: {
      id: tenantId,
      slug: readString((tenant as Record<string, unknown>).slug),
      hostname: tenantHostname,
    },
    options,
    nearbyFounderMatches,
    result,
  }, null, 2));
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
