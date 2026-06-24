import type { AcceleratorIntakePayload } from "@/lib/accelerator/intake/mapping";
import {
  getAcceleratorIntakeMappingProfile,
  listLowSignalFounderIntakeFieldsForProfile,
  listMissingFounderIntakeFieldsForProfile,
} from "@/lib/accelerator/productization/intake-mapping-profiles";

type JsonRecord = Record<string, unknown>;

export const BFN_DEMO_SEED_SOURCE = "bfn_demo_seed_v1";
export const BFN_DEMO_COHORT_LABEL = "BFN Cohort Fall 2026";

type DemoStage =
  | "Idea"
  | "Prototype"
  | "MVP"
  | "Pilot"
  | "Revenue-generating"
  | "Scaling";

type DemoRevenueStatus =
  | "Pre-revenue"
  | "Pilot revenue"
  | "Early recurring revenue"
  | "Growing revenue";

type SectorKey =
  | "health"
  | "climate"
  | "fintech"
  | "edtech"
  | "retail"
  | "mobility"
  | "creator"
  | "ai_ops"
  | "housing"
  | "logistics";

type FounderBlueprint = {
  demoId: string;
  firstName: string;
  lastName: string;
  startupName: string;
  sector: SectorKey;
  city: string;
  uoftAffiliation: string;
  stage: DemoStage;
  revenueStatus: DemoRevenueStatus;
  externalFunding: string;
  incorporated: "yes" | "no";
  founderBackground: string;
  founderStrengths: readonly string[];
  founderGrowthAreas: readonly string[];
  personalGoal: string;
  challengeTheme: string;
};

type SectorProfile = {
  industries: readonly string[];
  customer: string;
  oneLiner: string;
  problem: string;
  solution: string;
  mission: string;
  businessModel: string;
  supportRanking: readonly string[];
  mentorExpertise: readonly string[];
  expertiseAreas: readonly string[];
  peerTopics: readonly string[];
  openTo: readonly string[];
  qualitiesSought: readonly string[];
  currentTools: readonly string[];
  legalSupportType: string;
  supportQuestionA: string;
  supportQuestionB: string;
  resourceGap: string;
  successDefinition: string;
  programExpectations: string;
};

export const BFN_DEMO_FOUNDER_BLUEPRINTS = [
  {
    demoId: "bfn-demo-01",
    firstName: "Amara",
    lastName: "Okafor",
    startupName: "Kina Health",
    sector: "health",
    city: "Toronto, ON",
    uoftAffiliation: "Rotman MBA · Health Systems",
    stage: "Pilot",
    revenueStatus: "Pilot revenue",
    externalFunding: "Pre-seed angel commitments",
    incorporated: "yes",
    founderBackground: "Former hospital operations lead focused on patient navigation and community health programs.",
    founderStrengths: ["Customer discovery", "Healthcare partnerships", "Community building"],
    founderGrowthAreas: ["Financial modelling", "Hiring technical leadership", "Investor updates"],
    personalGoal: "Become stronger at executive communication while scaling a mission-heavy company.",
    challengeTheme: "turning strong pilot feedback into a repeatable care-partner pipeline",
  },
  {
    demoId: "bfn-demo-02",
    firstName: "Jordan",
    lastName: "Mensah",
    startupName: "GridSprout",
    sector: "climate",
    city: "Mississauga, ON",
    uoftAffiliation: "Engineering Science · Energy Systems",
    stage: "MVP",
    revenueStatus: "Pre-revenue",
    externalFunding: "Grant-backed and bootstrapped",
    incorporated: "yes",
    founderBackground: "Electrical engineer with utility analytics experience and a focus on retrofit adoption.",
    founderStrengths: ["Systems thinking", "Technical prototyping", "Partnership outreach"],
    founderGrowthAreas: ["Sales process design", "Pricing confidence", "Board-style reporting"],
    personalGoal: "Operate with more confidence in commercial conversations and longer sales cycles.",
    challengeTheme: "translating climate urgency into a simple commercial buying decision",
  },
  {
    demoId: "bfn-demo-03",
    firstName: "Leah",
    lastName: "Bennett",
    startupName: "Saldo Loop",
    sector: "fintech",
    city: "Scarborough, ON",
    uoftAffiliation: "Computer Science + Economics",
    stage: "MVP",
    revenueStatus: "Pre-revenue",
    externalFunding: "Bootstrapped",
    incorporated: "yes",
    founderBackground: "Former product analyst building better financial planning tools for first-generation earners.",
    founderStrengths: ["User research", "Product framing", "Data fluency"],
    founderGrowthAreas: ["Compliance planning", "Distribution partnerships", "Fundraising process"],
    personalGoal: "Build steadier founder rhythms while managing high-trust financial product decisions.",
    challengeTheme: "earning trust fast enough for users to adopt a new financial workflow",
  },
  {
    demoId: "bfn-demo-04",
    firstName: "Tiana",
    lastName: "Riley",
    startupName: "ClassCurrent",
    sector: "edtech",
    city: "Toronto, ON",
    uoftAffiliation: "OISE MEd · Learning Design",
    stage: "Pilot",
    revenueStatus: "Pilot revenue",
    externalFunding: "Non-dilutive pilot funding",
    incorporated: "yes",
    founderBackground: "Former curriculum designer building support systems for student retention.",
    founderStrengths: ["Program design", "Facilitation", "Customer empathy"],
    founderGrowthAreas: ["Enterprise sales", "Technical scoping", "Pipeline forecasting"],
    personalGoal: "Get better at balancing empathy-led product work with commercial discipline.",
    challengeTheme: "moving from educator enthusiasm to institution-level procurement",
  },
  {
    demoId: "bfn-demo-05",
    firstName: "Nia",
    lastName: "Daley",
    startupName: "ShelfSignal",
    sector: "retail",
    city: "Toronto, ON",
    uoftAffiliation: "Rotman Commerce · Marketing",
    stage: "Revenue-generating",
    revenueStatus: "Early recurring revenue",
    externalFunding: "Angel-backed",
    incorporated: "yes",
    founderBackground: "Retail operator building analytics for independent brands and neighborhood stores.",
    founderStrengths: ["Brand storytelling", "Retail operations", "Relationship selling"],
    founderGrowthAreas: ["Analytics packaging", "Process delegation", "Channel strategy"],
    personalGoal: "Lead a growing team without becoming the bottleneck for every customer decision.",
    challengeTheme: "turning ad hoc customer wins into a clean recurring analytics offer",
  },
  {
    demoId: "bfn-demo-06",
    firstName: "Micah",
    lastName: "Cole",
    startupName: "Rideframe",
    sector: "mobility",
    city: "Etobicoke, ON",
    uoftAffiliation: "Mechanical Engineering",
    stage: "Prototype",
    revenueStatus: "Pre-revenue",
    externalFunding: "Founder-funded",
    incorporated: "no",
    founderBackground: "Transit and hardware enthusiast building more accessible mobility support tools.",
    founderStrengths: ["Hardware prototyping", "Operations planning", "Community listening"],
    founderGrowthAreas: ["Fundraising narrative", "Regulatory mapping", "Software hiring"],
    personalGoal: "Tell a stronger category story around accessibility and practical adoption.",
    challengeTheme: "proving enough urgency and feasibility for a hardware-heavy early product",
  },
  {
    demoId: "bfn-demo-07",
    firstName: "Sade",
    lastName: "McLean",
    startupName: "Vanta Muse",
    sector: "creator",
    city: "Toronto, ON",
    uoftAffiliation: "Arts & Media Studies",
    stage: "MVP",
    revenueStatus: "Pre-revenue",
    externalFunding: "Bootstrapped",
    incorporated: "yes",
    founderBackground: "Creator strategist building monetization workflows that respect audience trust.",
    founderStrengths: ["Audience insight", "Storytelling", "Partnership ideation"],
    founderGrowthAreas: ["Technical architecture", "Pricing tests", "Retention analysis"],
    personalGoal: "Make sharper decisions from data without losing the creative heart of the company.",
    challengeTheme: "converting creator excitement into reliable product retention",
  },
  {
    demoId: "bfn-demo-08",
    firstName: "Elijah",
    lastName: "Grant",
    startupName: "ThreadPilot",
    sector: "ai_ops",
    city: "North York, ON",
    uoftAffiliation: "Computer Engineering",
    stage: "Pilot",
    revenueStatus: "Pilot revenue",
    externalFunding: "Pre-seed raised",
    incorporated: "yes",
    founderBackground: "ML engineer building workflow copilots for overstretched service teams.",
    founderStrengths: ["Technical execution", "Customer problem framing", "Rapid iteration"],
    founderGrowthAreas: ["Enterprise buying process", "Leadership delegation", "Market positioning"],
    personalGoal: "Grow from hands-on builder into a calmer operator for a larger team.",
    challengeTheme: "making AI adoption feel operationally safe instead of experimental",
  },
  {
    demoId: "bfn-demo-09",
    firstName: "Zuri",
    lastName: "Adebayo",
    startupName: "NestLedger",
    sector: "housing",
    city: "Brampton, ON",
    uoftAffiliation: "Urban Studies + Public Policy",
    stage: "MVP",
    revenueStatus: "Pre-revenue",
    externalFunding: "Grant-backed",
    incorporated: "yes",
    founderBackground: "Housing advocate building simpler financial workflows for renters and small landlords.",
    founderStrengths: ["Policy fluency", "Stakeholder mapping", "Research synthesis"],
    founderGrowthAreas: ["B2B sales confidence", "Product analytics", "Pricing clarity"],
    personalGoal: "Communicate more decisively with both community stakeholders and paying customers.",
    challengeTheme: "balancing mission credibility with a product that still has to monetize cleanly",
  },
  {
    demoId: "bfn-demo-10",
    firstName: "Andre",
    lastName: "Walters",
    startupName: "DockSprint",
    sector: "logistics",
    city: "Toronto, ON",
    uoftAffiliation: "Industrial Engineering",
    stage: "Revenue-generating",
    revenueStatus: "Early recurring revenue",
    externalFunding: "Angel-backed",
    incorporated: "yes",
    founderBackground: "Warehouse operator building better workflow visibility for small logistics teams.",
    founderStrengths: ["Operations execution", "Process mapping", "Customer urgency"],
    founderGrowthAreas: ["Team management", "Software roadmap discipline", "Fundraising cadence"],
    personalGoal: "Build a more resilient leadership cadence as customer complexity increases.",
    challengeTheme: "scaling implementation without turning every customer launch into bespoke work",
  },
  {
    demoId: "bfn-demo-11",
    firstName: "Imani",
    lastName: "Sarpong",
    startupName: "Halo Care",
    sector: "health",
    city: "Toronto, ON",
    uoftAffiliation: "Nursing + Entrepreneurship",
    stage: "MVP",
    revenueStatus: "Pre-revenue",
    externalFunding: "Friends and family round",
    incorporated: "yes",
    founderBackground: "Community health practitioner designing simpler recovery support for caregivers.",
    founderStrengths: ["Care design", "Founder resilience", "Interview quality"],
    founderGrowthAreas: ["Go-to-market focus", "Cash planning", "Technical vendor management"],
    personalGoal: "Create better structure around execution so the company does not depend on founder intensity alone.",
    challengeTheme: "showing both empathy and clinical seriousness in an early-stage product",
  },
  {
    demoId: "bfn-demo-12",
    firstName: "Kwame",
    lastName: "Boateng",
    startupName: "TerraFuse",
    sector: "climate",
    city: "Markham, ON",
    uoftAffiliation: "Civil Engineering · Sustainable Cities",
    stage: "Pilot",
    revenueStatus: "Pilot revenue",
    externalFunding: "Grant-backed and customer-funded pilots",
    incorporated: "yes",
    founderBackground: "Built retrofit planning tools after working on municipal infrastructure projects.",
    founderStrengths: ["Technical modelling", "Public-sector empathy", "Long-view planning"],
    founderGrowthAreas: ["Storytelling for investors", "Sales sequencing", "Hiring specialist talent"],
    personalGoal: "Tell a cleaner commercial story without flattening the climate impact mission.",
    challengeTheme: "navigating slow stakeholders while preserving startup speed",
  },
  {
    demoId: "bfn-demo-13",
    firstName: "Rhea",
    lastName: "James",
    startupName: "MintBridge",
    sector: "fintech",
    city: "Toronto, ON",
    uoftAffiliation: "Rotman Commerce + Statistics",
    stage: "Revenue-generating",
    revenueStatus: "Early recurring revenue",
    externalFunding: "Pre-seed raised",
    incorporated: "yes",
    founderBackground: "Former analyst building financial coordination tools for multi-income households.",
    founderStrengths: ["Insight generation", "Customer education", "Structured execution"],
    founderGrowthAreas: ["Partnership strategy", "Hiring ops", "Category marketing"],
    personalGoal: "Lead with more conviction as the startup grows beyond the founding team.",
    challengeTheme: "differentiating in a crowded fintech market without overpromising automation",
  },
  {
    demoId: "bfn-demo-14",
    firstName: "Maya",
    lastName: "Hylton",
    startupName: "Gradeline",
    sector: "edtech",
    city: "Toronto, ON",
    uoftAffiliation: "OISE MEd · Postsecondary Learning",
    stage: "Prototype",
    revenueStatus: "Pre-revenue",
    externalFunding: "Bootstrapped",
    incorporated: "no",
    founderBackground: "Student success lead building better transition support for first-generation learners.",
    founderStrengths: ["Problem definition", "Founder warmth", "Program operations"],
    founderGrowthAreas: ["Pricing experiments", "Technical translation", "Institutional procurement"],
    personalGoal: "Turn strong field insight into sharper product and sales decisions.",
    challengeTheme: "moving from a compelling service concept to a software product institutions can buy",
  },
  {
    demoId: "bfn-demo-15",
    firstName: "Jalen",
    lastName: "Price",
    startupName: "Tally Lane",
    sector: "retail",
    city: "Toronto, ON",
    uoftAffiliation: "Commerce + Data Science",
    stage: "Scaling",
    revenueStatus: "Growing revenue",
    externalFunding: "Seed funded",
    incorporated: "yes",
    founderBackground: "Built retail forecasting tools after watching small merchants struggle with thin margins.",
    founderStrengths: ["Commercial instinct", "Metrics discipline", "Product prioritization"],
    founderGrowthAreas: ["Org design", "Executive hiring", "Long-term planning"],
    personalGoal: "Operate more like a CEO and less like the only person who can close every deal.",
    challengeTheme: "keeping product quality high while accelerating growth and hiring",
  },
  {
    demoId: "bfn-demo-16",
    firstName: "Ayanna",
    lastName: "Brooks",
    startupName: "PulseRoute",
    sector: "mobility",
    city: "Toronto, ON",
    uoftAffiliation: "Public Health + GIS",
    stage: "Pilot",
    revenueStatus: "Pilot revenue",
    externalFunding: "Grant-backed",
    incorporated: "yes",
    founderBackground: "Transit researcher building safer route coordination for vulnerable riders.",
    founderStrengths: ["Field research", "Cross-sector coordination", "Narrative clarity"],
    founderGrowthAreas: ["Fundraising confidence", "Technical hiring", "Pilot expansion"],
    personalGoal: "Learn to sell a systems-change product without getting buried in stakeholder complexity.",
    challengeTheme: "getting adoption from institutions that move slower than the people who need the solution",
  },
  {
    demoId: "bfn-demo-17",
    firstName: "Celine",
    lastName: "Forde",
    startupName: "SceneForge",
    sector: "creator",
    city: "Toronto, ON",
    uoftAffiliation: "Cinema Studies + Entrepreneurship",
    stage: "MVP",
    revenueStatus: "Pre-revenue",
    externalFunding: "Bootstrapped",
    incorporated: "yes",
    founderBackground: "Creative producer building operations tools for independent production teams.",
    founderStrengths: ["Creative direction", "Workflow design", "Relationship trust"],
    founderGrowthAreas: ["Retention metrics", "Pricing discipline", "Technical documentation"],
    personalGoal: "Make more structured product decisions while staying close to creative users.",
    challengeTheme: "building software discipline in a market used to patchwork workflows",
  },
  {
    demoId: "bfn-demo-18",
    firstName: "Theo",
    lastName: "Campbell",
    startupName: "OpsStencil",
    sector: "ai_ops",
    city: "Toronto, ON",
    uoftAffiliation: "Electrical & Computer Engineering",
    stage: "Revenue-generating",
    revenueStatus: "Early recurring revenue",
    externalFunding: "Pre-seed raised",
    incorporated: "yes",
    founderBackground: "Automation engineer building lightweight AI tooling for frontline teams.",
    founderStrengths: ["Execution speed", "Product sense", "Enterprise empathy"],
    founderGrowthAreas: ["Team coaching", "Channel partnerships", "Strategic focus"],
    personalGoal: "Set a higher quality bar for leadership communication as the team grows.",
    challengeTheme: "proving ROI quickly enough for skeptical operations buyers",
  },
  {
    demoId: "bfn-demo-19",
    firstName: "Halima",
    lastName: "Yusuf",
    startupName: "CommonKey",
    sector: "housing",
    city: "Toronto, ON",
    uoftAffiliation: "Architecture + Urban Policy",
    stage: "Pilot",
    revenueStatus: "Pilot revenue",
    externalFunding: "Impact grant + customer pilots",
    incorporated: "yes",
    founderBackground: "Housing designer building smoother coordination between renters, managers, and service providers.",
    founderStrengths: ["Systems design", "Stakeholder empathy", "Mission clarity"],
    founderGrowthAreas: ["Commercial positioning", "Roadmap sequencing", "Fundraising narrative"],
    personalGoal: "Become more decisive when product, mission, and stakeholder demands all compete at once.",
    challengeTheme: "keeping a mission-led housing product commercially focused enough to scale",
  },
  {
    demoId: "bfn-demo-20",
    firstName: "Malik",
    lastName: "Dawson",
    startupName: "FreightKind",
    sector: "logistics",
    city: "Ajax, ON",
    uoftAffiliation: "Supply Chain Management",
    stage: "MVP",
    revenueStatus: "Pre-revenue",
    externalFunding: "Bootstrapped",
    incorporated: "yes",
    founderBackground: "Dispatch and warehouse operator building simple planning tools for busy small fleets.",
    founderStrengths: ["Operator empathy", "Workflow simplification", "Founder grit"],
    founderGrowthAreas: ["Product marketing", "Fundraising materials", "Longer-term roadmap"],
    personalGoal: "Strengthen founder confidence around pricing and strategic partnerships.",
    challengeTheme: "staying focused on one painful workflow in a market full of adjacent requests",
  },
  {
    demoId: "bfn-demo-21",
    firstName: "Brielle",
    lastName: "King",
    startupName: "Sana Loop",
    sector: "health",
    city: "Toronto, ON",
    uoftAffiliation: "Life Sciences + Social Impact",
    stage: "Prototype",
    revenueStatus: "Pre-revenue",
    externalFunding: "Founder-funded",
    incorporated: "no",
    founderBackground: "Health educator building better support tools for chronic care communication.",
    founderStrengths: ["Community insight", "Program design", "Founder authenticity"],
    founderGrowthAreas: ["Distribution strategy", "Technical scope", "Pilot design"],
    personalGoal: "Get more comfortable asking for help and closing the right strategic loops faster.",
    challengeTheme: "proving urgency in a care category where trust has to be earned slowly",
  },
  {
    demoId: "bfn-demo-22",
    firstName: "Kendall",
    lastName: "Abbott",
    startupName: "BrightGrid",
    sector: "climate",
    city: "Toronto, ON",
    uoftAffiliation: "Chemical Engineering",
    stage: "Revenue-generating",
    revenueStatus: "Early recurring revenue",
    externalFunding: "Angel-backed",
    incorporated: "yes",
    founderBackground: "Energy systems builder helping small buildings cut waste with easier retrofit planning.",
    founderStrengths: ["Technical credibility", "Customer teaching", "Operational follow-through"],
    founderGrowthAreas: ["Sales leadership", "Hiring rigor", "Strategic partnerships"],
    personalGoal: "Lead a more scalable sales process without losing technical credibility.",
    challengeTheme: "keeping retrofit decisions simple enough for busy operators to say yes",
  },
  {
    demoId: "bfn-demo-23",
    firstName: "Naia",
    lastName: "Stephens",
    startupName: "PocketRelay",
    sector: "fintech",
    city: "Toronto, ON",
    uoftAffiliation: "Economics + Public Policy",
    stage: "Pilot",
    revenueStatus: "Pilot revenue",
    externalFunding: "Pre-seed raised",
    incorporated: "yes",
    founderBackground: "Community finance advocate building tools for informal savings circles and family planning.",
    founderStrengths: ["Trust building", "Customer insight", "Mission framing"],
    founderGrowthAreas: ["Risk and compliance", "Fundraising cadence", "Product analytics"],
    personalGoal: "Improve decision-making speed in high-trust product areas.",
    challengeTheme: "balancing community trust with the operational rigor of fintech",
  },
  {
    demoId: "bfn-demo-24",
    firstName: "Dominic",
    lastName: "Lewis",
    startupName: "TutorCurrent",
    sector: "edtech",
    city: "Toronto, ON",
    uoftAffiliation: "Computer Science + Education",
    stage: "MVP",
    revenueStatus: "Pre-revenue",
    externalFunding: "Bootstrapped",
    incorporated: "yes",
    founderBackground: "Peer-learning builder focused on keeping tutoring workflows accountable and effective.",
    founderStrengths: ["Product clarity", "User empathy", "Structured learning loops"],
    founderGrowthAreas: ["Procurement navigation", "Sales confidence", "Partner strategy"],
    personalGoal: "Build more conviction around selling into institutions earlier.",
    challengeTheme: "showing measurable learning impact quickly enough to win stakeholders",
  },
  {
    demoId: "bfn-demo-25",
    firstName: "Ariel",
    lastName: "Powell",
    startupName: "Aisle Atlas",
    sector: "retail",
    city: "Oakville, ON",
    uoftAffiliation: "Management + Analytics",
    stage: "Pilot",
    revenueStatus: "Pilot revenue",
    externalFunding: "Bootstrapped",
    incorporated: "yes",
    founderBackground: "Merchandising strategist building practical tools for independent retail operators.",
    founderStrengths: ["Retail empathy", "Category thinking", "Practical experimentation"],
    founderGrowthAreas: ["Hiring early specialists", "Dashboard storytelling", "Operational leverage"],
    personalGoal: "Set clearer priorities as customer needs start to fan out.",
    challengeTheme: "avoiding custom work while still feeling flexible to merchants",
  },
  {
    demoId: "bfn-demo-26",
    firstName: "Nyah",
    lastName: "Forbes",
    startupName: "CivicStride",
    sector: "mobility",
    city: "Toronto, ON",
    uoftAffiliation: "Urban Planning",
    stage: "MVP",
    revenueStatus: "Pre-revenue",
    externalFunding: "Grant-backed",
    incorporated: "yes",
    founderBackground: "Mobility planner building safer coordination tools for community-serving organizations.",
    founderStrengths: ["Systems framing", "Stakeholder facilitation", "Mission clarity"],
    founderGrowthAreas: ["Commercial framing", "Pilot packaging", "Fundraising discipline"],
    personalGoal: "Be more assertive in commercial and partnership conversations.",
    challengeTheme: "making a public-interest mobility product feel immediately actionable to buyers",
  },
  {
    demoId: "bfn-demo-27",
    firstName: "Darius",
    lastName: "Morgan",
    startupName: "Fanwell Studio",
    sector: "creator",
    city: "Toronto, ON",
    uoftAffiliation: "Digital Media + Business",
    stage: "Revenue-generating",
    revenueStatus: "Early recurring revenue",
    externalFunding: "Bootstrapped",
    incorporated: "yes",
    founderBackground: "Audience growth operator building back-office tools for small creator teams.",
    founderStrengths: ["Audience insight", "Execution focus", "Partnership creativity"],
    founderGrowthAreas: ["Hiring managers", "Product analytics", "Long-range planning"],
    personalGoal: "Operate more strategically instead of only responding to immediate customer asks.",
    challengeTheme: "keeping creator software disciplined in a fast-moving trend market",
  },
  {
    demoId: "bfn-demo-28",
    firstName: "Jade",
    lastName: "Turner",
    startupName: "Patchflow",
    sector: "ai_ops",
    city: "Toronto, ON",
    uoftAffiliation: "Information Systems Design",
    stage: "Scaling",
    revenueStatus: "Growing revenue",
    externalFunding: "Seed funded",
    incorporated: "yes",
    founderBackground: "Workflow systems builder helping service teams automate repetitive coordination.",
    founderStrengths: ["Product velocity", "Operator empathy", "Technical leadership"],
    founderGrowthAreas: ["Executive hiring", "Pricing expansion", "Org communication"],
    personalGoal: "Lead a higher-capacity company without sacrificing clarity or pace.",
    challengeTheme: "maintaining trust and clarity while expanding AI-driven automation",
  },
  {
    demoId: "bfn-demo-29",
    firstName: "Rashad",
    lastName: "Ellis",
    startupName: "LeaseKind",
    sector: "housing",
    city: "Toronto, ON",
    uoftAffiliation: "Public Policy + Economics",
    stage: "Revenue-generating",
    revenueStatus: "Early recurring revenue",
    externalFunding: "Angel-backed",
    incorporated: "yes",
    founderBackground: "Former tenant-services advocate building simpler coordination for housing operations.",
    founderStrengths: ["Founder trust", "Policy translation", "Partnership instincts"],
    founderGrowthAreas: ["Sales leadership", "Product prioritization", "Manager development"],
    personalGoal: "Become a more structured leader as the company moves beyond founder-led execution.",
    challengeTheme: "keeping a housing product both humane and operationally scalable",
  },
  {
    demoId: "bfn-demo-30",
    firstName: "Selena",
    lastName: "Ward",
    startupName: "Portline IQ",
    sector: "logistics",
    city: "Toronto, ON",
    uoftAffiliation: "Industrial Engineering + Analytics",
    stage: "Pilot",
    revenueStatus: "Pilot revenue",
    externalFunding: "Bootstrapped with customer design partners",
    incorporated: "yes",
    founderBackground: "Port and warehouse operations analyst building clearer exception management tools.",
    founderStrengths: ["Operational insight", "Structured communication", "Customer urgency"],
    founderGrowthAreas: ["Fundraising readiness", "Category storytelling", "Team scaling"],
    personalGoal: "Tell a bigger market story while still staying grounded in operator pain.",
    challengeTheme: "moving from design-partner excitement into repeatable logistics adoption",
  },
  {
    demoId: "bfn-demo-31",
    firstName: "Femi",
    lastName: "Babs",
    startupName: "Pathwai",
    sector: "ai_ops",
    city: "Toronto, ON",
    uoftAffiliation: "Computer Science + Entrepreneurship",
    stage: "MVP",
    revenueStatus: "Pre-revenue",
    externalFunding: "Currently raising at a $5M-$6M pre-money valuation.",
    incorporated: "yes",
    founderBackground: "Community systems builder designing operating infrastructure for accelerators, universities, and innovation ecosystems.",
    founderStrengths: ["Systems thinking", "Operator empathy", "Product strategy"],
    founderGrowthAreas: ["Institutional sales", "Procurement navigation", "Fundraising narrative"],
    personalGoal: "Turn a strong product vision into a tighter institutional sales motion without over-customizing the platform.",
    challengeTheme: "proving that fragmented community operations deserve real budget and long-term system ownership",
  },
] as const satisfies readonly FounderBlueprint[];

const SECTOR_PROFILES: Record<SectorKey, SectorProfile> = {
  health: {
    industries: ["FemTech", "Health & Wellness", "Care Delivery"],
    customer: "care teams and underserved patients",
    oneLiner: "trusted digital support for care journeys that are usually fragmented or culturally misread",
    problem: "Too many people navigate high-friction care journeys with generic information, inconsistent follow-up, and support systems that do not reflect their lived reality.",
    solution: "A care coordination layer that combines structured guidance, founder-led trust building, and practical tools for staying engaged between appointments or support moments.",
    mission: "Make care support more trustworthy, culturally competent, and easier to act on when people need it most.",
    businessModel: "Subscription and B2B partnership revenue from care programs, community organizations, and curated support products.",
    supportRanking: ["Go-to-Market/Sales Strategy", "Financial Planning/Fundraising", "Marketing/Branding/PR"],
    mentorExpertise: ["Consumer health growth", "Healthcare partnerships", "Trust-building product strategy"],
    expertiseAreas: ["Community building", "Customer interviews", "Founder storytelling"],
    peerTopics: ["Pilot design", "Trust-led acquisition", "Founder resilience"],
    openTo: ["Investors", "Brand Partners", "Mentorship", "Pilot Customers"],
    qualitiesSought: ["Mission-first investors", "Operators with healthcare experience", "Distribution-minded partners"],
    currentTools: ["Notion", "HubSpot", "Figma", "Airtable"],
    legalSupportType: "Commercial agreements, data/privacy review, and healthcare partnership terms.",
    supportQuestionA: "What is the cleanest way to turn early trust into a repeatable acquisition loop?",
    supportQuestionB: "Which partnerships are most likely to accelerate adoption without adding distracting complexity?",
    resourceGap: "Need sharper financial models, stronger pilot-to-revenue playbooks, and examples of trust-heavy GTM execution.",
    successDefinition: "A founder profile with clear traction, a stronger care-partner pipeline, and a repeatable story for the next round of growth conversations.",
    programExpectations: "Practical GTM feedback, warm intros to aligned partners, and mentors who understand how trust changes adoption in care products.",
  },
  climate: {
    industries: ["ClimateTech", "Energy", "Built Environment"],
    customer: "small property operators and retrofit decision-makers",
    oneLiner: "clearer retrofit and energy-planning workflows for teams that want climate action without extra operational chaos",
    problem: "Operators know they need to reduce waste and improve efficiency, but retrofit decisions are fragmented, slow, and hard to compare in plain business terms.",
    solution: "Software and workflow support that package climate upgrades into operationally legible plans with clearer ROI, sequencing, and decision support.",
    mission: "Make climate action easier to adopt by turning complex energy decisions into practical operating choices.",
    businessModel: "Annual software subscriptions, advisory onboarding revenue, and utility or ecosystem partnerships.",
    supportRanking: ["Business Model/Pricing", "Go-to-Market/Sales Strategy", "Financial Planning/Fundraising"],
    mentorExpertise: ["Climate commercialisation", "Utility partnerships", "Built-environment sales"],
    expertiseAreas: ["Technical modelling", "Systems thinking", "Public-sector navigation"],
    peerTopics: ["Long-cycle sales", "Climate storytelling", "Pilot packaging"],
    openTo: ["Investors", "Pilot Customers", "Mentorship", "Strategic Partners"],
    qualitiesSought: ["Commercially sharp operators", "Climate investors with patience", "Partnership-minded experts"],
    currentTools: ["Notion", "ArcGIS", "HubSpot", "Google Sheets"],
    legalSupportType: "Pilot agreements, procurement review, and partnership contract support.",
    supportQuestionA: "How should we package ROI and urgency for buyers with limited climate bandwidth?",
    supportQuestionB: "Which early partnerships are most useful for accelerating trust and adoption?",
    resourceGap: "Need better examples of climate software positioning, investor updates, and longer-cycle sales discipline.",
    successDefinition: "A stronger commercial story, more predictable pilot conversion, and a founder narrative that connects climate impact to business value.",
    programExpectations: "Access to operators who understand the built environment, advice on longer sales cycles, and intros that create real pilot momentum.",
  },
  fintech: {
    industries: ["FinTech", "Financial Wellness", "Consumer Software"],
    customer: "people and families trying to coordinate money decisions with more confidence",
    oneLiner: "trust-heavy financial workflows for people who want clearer planning, not more financial noise",
    problem: "Many users juggle fragmented money tools, inherited financial anxiety, and generic advice that does not fit how they actually make decisions.",
    solution: "A product that simplifies planning, coordination, and follow-through with clearer workflows and culturally aware product framing.",
    mission: "Help users build more confidence and control over important money decisions without needing expert-level financial literacy first.",
    businessModel: "Consumer subscriptions, employer or community distribution partnerships, and premium planning features.",
    supportRanking: ["Financial Planning/Fundraising", "Go-to-Market/Sales Strategy", "Legal"],
    mentorExpertise: ["Compliance-aware product strategy", "Consumer fintech growth", "Partnership distribution"],
    expertiseAreas: ["Customer education", "Insight synthesis", "Product framing"],
    peerTopics: ["Trust design", "Activation loops", "Messaging clarity"],
    openTo: ["Investors", "Mentorship", "Strategic Partners", "Co-founder"],
    qualitiesSought: ["Trustworthy operators", "Compliance-aware mentors", "Investors who understand behavior-heavy fintech"],
    currentTools: ["Figma", "Notion", "Amplitude", "Stripe"],
    legalSupportType: "Regulatory scoping, compliance review, and product terms.",
    supportQuestionA: "How should we build trust faster without overloading users with financial jargon?",
    supportQuestionB: "Which channels can drive early adoption while still preserving high-quality users?",
    resourceGap: "Need sharper compliance planning, stronger partnership frameworks, and better benchmarks for retention in trust-led fintech.",
    successDefinition: "A clearer trust and growth story, stronger user activation, and enough traction to support serious partner and investor conversations.",
    programExpectations: "Direct product feedback, compliance-aware mentors, and introductions to partners who can validate early distribution.",
  },
  edtech: {
    industries: ["EdTech", "Learning", "Workforce Development"],
    customer: "students, educators, and institutions trying to improve persistence and outcomes",
    oneLiner: "practical workflows that help learning communities move from good intentions to consistent student support",
    problem: "Learners often fall through fragmented support systems, while institutions struggle to prove impact and operational consistency.",
    solution: "Products that simplify coordination, communication, and measurable follow-through for programs that want better learner outcomes.",
    mission: "Make support systems around learning more accountable, human, and easier to sustain.",
    businessModel: "Institutional subscriptions, program licensing, and implementation support.",
    supportRanking: ["Go-to-Market/Sales Strategy", "Pitching/Storytelling", "Product Development/Tech Strategy"],
    mentorExpertise: ["Institutional sales", "Learning design", "Edtech product strategy"],
    expertiseAreas: ["Program design", "User empathy", "Facilitation"],
    peerTopics: ["Procurement", "Learning metrics", "Pilot packaging"],
    openTo: ["Mentorship", "Pilot Customers", "Strategic Partners", "Investors"],
    qualitiesSought: ["Education operators", "Mission-aligned mentors", "Partners who understand adoption inside institutions"],
    currentTools: ["Notion", "Figma", "Airtable", "Loom"],
    legalSupportType: "Institutional contracts, privacy review, and procurement support.",
    supportQuestionA: "What is the best way to show measurable impact early enough for institutional buyers?",
    supportQuestionB: "How should we sequence pilots so we learn quickly without creating custom implementation debt?",
    resourceGap: "Need procurement examples, stronger ROI storytelling, and clearer enterprise sales process design.",
    successDefinition: "A more confident institutional sales story, stronger pilot evidence, and a product roadmap grounded in measurable learning value.",
    programExpectations: "Warm intros to education operators, tactical GTM support, and mentors who know how programs buy and renew software.",
  },
  retail: {
    industries: ["RetailTech", "Commerce", "Analytics"],
    customer: "independent retailers and growing brands trying to operate with less guesswork",
    oneLiner: "clearer operating signals for retail teams that need better decisions without enterprise complexity",
    problem: "Independent operators often manage inventory, planning, and merchandising through inconsistent spreadsheets and intuition, which makes growth brittle.",
    solution: "Tools that package forecasting, workflow visibility, and practical recommendations into simple operating routines retailers can actually use.",
    mission: "Give smaller retail teams better operating leverage without asking them to behave like enterprise organizations.",
    businessModel: "Software subscriptions, analytics add-ons, and implementation support for multi-store operators.",
    supportRanking: ["Business Model/Pricing", "Go-to-Market/Sales Strategy", "Operations/Project Management"],
    mentorExpertise: ["Retail operations", "SMB software pricing", "Category management"],
    expertiseAreas: ["Brand storytelling", "Retail empathy", "Customer operations"],
    peerTopics: ["Merchant retention", "Category messaging", "Founder prioritization"],
    openTo: ["Pilot Customers", "Strategic Partners", "Mentorship", "Investors"],
    qualitiesSought: ["Practical operators", "Commerce mentors", "Growth partners who respect SMB realities"],
    currentTools: ["Shopify", "Notion", "HubSpot", "Looker Studio"],
    legalSupportType: "Commercial contracts, reseller terms, and data-sharing agreements.",
    supportQuestionA: "How should we package the product so independent operators see value quickly enough to stay?",
    supportQuestionB: "Which early channels create the best merchant quality instead of just the most leads?",
    resourceGap: "Need sharper pricing experiments, stronger merchant retention playbooks, and better examples of SMB analytics positioning.",
    successDefinition: "More predictable retention, cleaner pricing confidence, and a founder story that ties operational pain directly to product value.",
    programExpectations: "Hands-on retail feedback, pricing advice, and partner introductions that accelerate real merchant learning.",
  },
  mobility: {
    industries: ["Mobility", "Accessibility", "Civic Infrastructure"],
    customer: "community-serving organizations and public-interest mobility teams",
    oneLiner: "safer coordination and better visibility for mobility systems that need to work for people, not just routes",
    problem: "Mobility and accessibility workflows are often fragmented, hard to coordinate, and too slow to respond to the people who need them most.",
    solution: "Products that simplify scheduling, communication, and operational visibility for teams serving riders with specific needs.",
    mission: "Make mobility systems more responsive, inclusive, and easier to coordinate for everyday users and the organizations supporting them.",
    businessModel: "B2B subscriptions, service contracts, and ecosystem partnership revenue.",
    supportRanking: ["Go-to-Market/Sales Strategy", "Legal", "Financial Planning/Fundraising"],
    mentorExpertise: ["Public-sector partnerships", "Accessibility product strategy", "Mission-driven sales"],
    expertiseAreas: ["Stakeholder facilitation", "Field research", "Systems framing"],
    peerTopics: ["Pilot design", "Mission-led procurement", "Partnership sequencing"],
    openTo: ["Strategic Partners", "Pilot Customers", "Mentorship", "Investors"],
    qualitiesSought: ["Patient but sharp operators", "Civic innovators", "Funders who understand mission-heavy adoption"],
    currentTools: ["Notion", "Airtable", "Miro", "Google Maps Platform"],
    legalSupportType: "Municipal contracts, accessibility review, and pilot agreement support.",
    supportQuestionA: "How do we frame urgency for buyers who move slowly but affect a lot of users?",
    supportQuestionB: "Which partnership structure gives us the most learning without locking us into bespoke work?",
    resourceGap: "Need stronger procurement navigation, clearer partnership models, and examples of scaling in mobility-adjacent products.",
    successDefinition: "A sharper pilot expansion strategy, cleaner partnership narrative, and stronger founder confidence in civic or institutional selling.",
    programExpectations: "Operator feedback, mission-aligned mentors, and introductions that create practical pilot movement rather than vague interest.",
  },
  creator: {
    industries: ["Creator Tools", "Media", "Audience Platforms"],
    customer: "independent creators and small media teams trying to scale without losing trust",
    oneLiner: "operational leverage for creator businesses that want sustainability, not just more content chaos",
    problem: "Creators often grow audiences faster than their workflows, monetization systems, or operational habits can handle.",
    solution: "Software and lightweight systems that help teams plan, monetize, and coordinate more reliably while protecting audience trust.",
    mission: "Help creative businesses become more sustainable by improving the invisible workflows behind audience-facing work.",
    businessModel: "Subscriptions, platform partnerships, and premium operational features for small teams.",
    supportRanking: ["Marketing/Branding/PR", "Business Model/Pricing", "Product Development/Tech Strategy"],
    mentorExpertise: ["Creator monetization", "Retention strategy", "Audience growth"],
    expertiseAreas: ["Storytelling", "Audience insight", "Partnership ideation"],
    peerTopics: ["Retention loops", "Monetization design", "Creative ops"],
    openTo: ["Mentorship", "Strategic Partners", "Investors", "Brand Partners"],
    qualitiesSought: ["Creative operators", "Audience-first mentors", "Partners who understand trust-sensitive growth"],
    currentTools: ["Notion", "Figma", "Beehiiv", "Stripe"],
    legalSupportType: "Platform terms, creator contracts, and partnership agreements.",
    supportQuestionA: "Which early features are most likely to drive retention instead of just curiosity?",
    supportQuestionB: "How should we position the product so creators see it as leverage rather than another operational burden?",
    resourceGap: "Need stronger retention benchmarks, clearer monetization experiments, and better examples of creator SaaS positioning.",
    successDefinition: "A tighter retention story, stronger creator activation, and more conviction around the company’s monetization path.",
    programExpectations: "Direct operator advice, introductions to creators or media teams, and practical feedback on product positioning and trust.",
  },
  ai_ops: {
    industries: ["AI", "Workflow Automation", "Operations Software"],
    customer: "service and operations teams trying to automate repetitive work without losing control",
    oneLiner: "AI-assisted workflow support for teams that care more about reliability than hype",
    problem: "Operations teams feel pressure to automate, but many AI tools create new ambiguity, poor handoffs, or adoption anxiety.",
    solution: "Products that narrow the workflow, prove value quickly, and make automation feel accountable enough for real operating teams.",
    mission: "Make workflow automation feel practical, reliable, and safe enough for everyday teams to use with confidence.",
    businessModel: "SaaS subscriptions, usage-based automation volume, and implementation or enablement support.",
    supportRanking: ["Go-to-Market/Sales Strategy", "Product Development/Tech Strategy", "Financial Planning/Fundraising"],
    mentorExpertise: ["AI product strategy", "Operations SaaS sales", "Enterprise adoption"],
    expertiseAreas: ["Technical execution", "Operator empathy", "Rapid iteration"],
    peerTopics: ["AI trust design", "Pilot-to-paid conversion", "Team scaling"],
    openTo: ["Investors", "Pilot Customers", "Mentorship", "Co-founder"],
    qualitiesSought: ["Operators who have deployed AI", "Mentors with enterprise sales experience", "Investors who care about durable adoption"],
    currentTools: ["Linear", "Slack", "Notion", "PostHog"],
    legalSupportType: "Commercial contracts, privacy terms, and AI policy documentation.",
    supportQuestionA: "How should we narrow the product story so buyers see reliability before novelty?",
    supportQuestionB: "What does a credible pilot-to-paid motion look like for cautious operations teams?",
    resourceGap: "Need clearer enterprise sales playbooks, AI governance templates, and examples of strong ROI framing.",
    successDefinition: "More confident enterprise positioning, stronger proof around adoption, and a company story that feels credible to serious operators.",
    programExpectations: "Tactical operator mentorship, GTM advice from SaaS builders, and warm introductions to teams with real workflow pain.",
  },
  housing: {
    industries: ["Housing", "PropTech", "Community Infrastructure"],
    customer: "renters, service providers, and small housing operators trying to coordinate better",
    oneLiner: "simpler coordination for housing systems where the human cost of bad operations is high",
    problem: "Housing workflows are fragmented across stakeholders, which creates friction, confusion, and preventable failure for tenants and providers alike.",
    solution: "Products that improve coordination, visibility, and follow-through across housing relationships without requiring heavyweight enterprise systems.",
    mission: "Make housing operations more humane and more usable by giving the right people clearer coordination tools.",
    businessModel: "Subscriptions, implementation support, and contracts with mission-aligned operators or ecosystem partners.",
    supportRanking: ["Go-to-Market/Sales Strategy", "Pitching/Storytelling", "Business Model/Pricing"],
    mentorExpertise: ["Housing partnerships", "Community product strategy", "Mission-driven sales"],
    expertiseAreas: ["Policy translation", "Stakeholder empathy", "Mission clarity"],
    peerTopics: ["Adoption in complex systems", "Founder prioritization", "Partnership design"],
    openTo: ["Strategic Partners", "Mentorship", "Investors", "Pilot Customers"],
    qualitiesSought: ["Mission-aware operators", "Patient capital", "Partners who understand public-interest adoption"],
    currentTools: ["Notion", "Airtable", "Figma", "HubSpot"],
    legalSupportType: "Service contracts, privacy review, and housing-partner agreement support.",
    supportQuestionA: "How should we talk about housing operations pain in a way that feels both humane and commercially clear?",
    supportQuestionB: "What partnership structure creates the most learning without turning us into a services company?",
    resourceGap: "Need sharper pricing logic, better partner qualification, and examples of scaling mission-heavy housing products.",
    successDefinition: "A founder story that connects mission to adoption, a stronger partnership pipeline, and more confidence around commercial focus.",
    programExpectations: "Tactical feedback, warm intros to aligned operators, and guidance on building commercially disciplined mission-led products.",
  },
  logistics: {
    industries: ["Logistics", "Supply Chain", "Operations Software"],
    customer: "small and mid-sized logistics teams that need more visibility without enterprise overhead",
    oneLiner: "clearer operational workflows for logistics teams that cannot afford another layer of software chaos",
    problem: "Logistics teams often run critical workflows through fragmented tools and manual handoffs, which creates costly exceptions and unreliable visibility.",
    solution: "Workflow products that surface exceptions early, simplify coordination, and help operators act faster without changing everything at once.",
    mission: "Help operational teams respond faster and with more confidence by making the right work visible at the right moment.",
    businessModel: "SaaS subscriptions, onboarding revenue, and premium analytics for multi-site teams.",
    supportRanking: ["Operations/Project Management", "Go-to-Market/Sales Strategy", "Financial Planning/Fundraising"],
    mentorExpertise: ["Supply chain operations", "SMB SaaS sales", "Operational analytics"],
    expertiseAreas: ["Process mapping", "Customer urgency", "Operational communication"],
    peerTopics: ["Pilot-to-rollout motion", "Implementation quality", "Founder prioritization"],
    openTo: ["Pilot Customers", "Mentorship", "Strategic Partners", "Investors"],
    qualitiesSought: ["Operators who understand ops pain", "Practical mentors", "Partners who respect implementation realities"],
    currentTools: ["Notion", "HubSpot", "Metabase", "Slack"],
    legalSupportType: "Commercial terms, customer data review, and implementation agreements.",
    supportQuestionA: "How do we keep implementation simple enough for busy operators to adopt quickly?",
    supportQuestionB: "Which early commercial signals matter most before we invest harder in sales expansion?",
    resourceGap: "Need stronger implementation playbooks, clearer expansion metrics, and sharper pricing confidence for operational buyers.",
    successDefinition: "Better implementation discipline, stronger expansion logic, and a more credible story for customers and investors alike.",
    programExpectations: "Direct feedback from operators, intros to buyers with real workflow pain, and mentorship around practical SaaS growth for ops teams.",
  },
};

const DIETARY_OPTIONS = ["No restrictions", "Vegetarian", "Halal", "Dairy-free", "Nut-aware"] as const;
const SHIRT_SIZES = ["S", "M", "L", "XL"] as const;
const CREWNECK_SIZES = ["M", "L", "XL"] as const;
const LEARNING_PREFERENCES = [
  "Warm introductions, tactical operator sessions, and direct feedback tied to the current bottleneck.",
  "Short working sessions with operators who can pressure-test the next GTM or fundraising move.",
  "Structured mentor feedback with clear follow-up actions and honest commercial perspective.",
] as const;
const FEEDBACK_APPROACHES = [
  "Direct feedback with clear next steps and examples.",
  "Candid feedback that names the risk, then helps prioritize the fix.",
  "Specific operator feedback that ties strategy back to this quarter's execution reality.",
] as const;
const WORKING_STYLES = [
  "Direct, collaborative, and fast-moving once priorities are clear.",
  "Calm, structured, and biasing toward action over over-analysis.",
  "Mission-led but commercially pragmatic, with a preference for quick feedback loops.",
] as const;

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
}

function buildTractionSummary(blueprint: FounderBlueprint, profile: SectorProfile) {
  switch (blueprint.stage) {
    case "Idea":
      return `The team has completed deep user research with ${profile.customer}, validated the urgency around ${profile.problem.toLowerCase()}, and is now converting insight into a sharper first build.`;
    case "Prototype":
      return `The team has a working prototype, active design-partner feedback, and clear evidence that ${profile.customer} are willing to keep engaging if the product shortens painful workflows.`;
    case "MVP":
      return `The product is live in an MVP form, with early usage conversations showing repeat pain around ${blueprint.challengeTheme} and enough signal to tighten the next distribution loop.`;
    case "Pilot":
      return `The company is in active pilot conversations or paid pilot delivery, with enough signal to show demand and enough friction to clarify what has to become repeatable next.`;
    case "Revenue-generating":
      return `The company has paying customers, clearer ROI stories, and growing conviction around the next wedge, but still needs to turn founder-led momentum into a durable system.`;
    case "Scaling":
      return `The company has growing revenue and a stronger category story, and the current challenge is scaling product, team, and customer delivery without losing focus or quality.`;
    default:
      return `The company is building early traction with ${profile.customer} and learning quickly from the first serious users.`;
  }
}

function buildMetrics(blueprint: FounderBlueprint) {
  const stageMetricByStage: Record<DemoStage, string> = {
    Idea: "20+ interviews",
    Prototype: "6 design partners",
    MVP: "120 weekly users",
    Pilot: "4 pilots",
    "Revenue-generating": "$9k MRR",
    Scaling: "$38k MRR",
  };
  const tractionMetricByStage: Record<DemoStage, string> = {
    Idea: "Research complete",
    Prototype: "Prototype live",
    MVP: "Usage trend up",
    Pilot: "Pilot renewal path",
    "Revenue-generating": "Customers renewing",
    Scaling: "Expansion active",
  };

  return [
    { label: "Stage", value: blueprint.stage.toUpperCase(), context: "Current company phase" },
    { label: "Signal", value: stageMetricByStage[blueprint.stage], context: "Current traction marker" },
    { label: "Revenue", value: blueprint.revenueStatus.toUpperCase(), context: tractionMetricByStage[blueprint.stage] },
    { label: "Focus", value: "Q4 2026", context: "Current execution window" },
  ];
}

function buildTopGoals(blueprint: FounderBlueprint, profile: SectorProfile) {
  return [
    `Tighten the ${blueprint.stage.toLowerCase()} growth story for ${profile.customer}.`,
    `Create a repeatable process around ${blueprint.challengeTheme}.`,
    `Leave BFN with a stronger fundraising and partnership narrative.`,
  ];
}

function buildMilestones(stage: DemoStage) {
  const milestonesByStage: Record<DemoStage, string[]> = {
    Idea: ["Oct 2026", "Nov 2026", "Jan 2027"],
    Prototype: ["Oct 2026", "Dec 2026", "Feb 2027"],
    MVP: ["Oct 2026", "Dec 2026", "Mar 2027"],
    Pilot: ["Sep 2026", "Nov 2026", "Jan 2027"],
    "Revenue-generating": ["Sep 2026", "Dec 2026", "Mar 2027"],
    Scaling: ["Sep 2026", "Jan 2027", "Apr 2027"],
  };

  return milestonesByStage[stage];
}

function buildPayload(blueprint: FounderBlueprint, index: number): AcceleratorIntakePayload & JsonRecord {
  const sector = SECTOR_PROFILES[blueprint.sector];
  const founderName = `${blueprint.firstName} ${blueprint.lastName}`;
  const startupSlug = slugify(blueprint.startupName);
  const founderSlug = slugify(founderName);
  const phoneSuffix = String(101 + index).padStart(4, "0");
  const shirtSize = SHIRT_SIZES[index % SHIRT_SIZES.length];
  const crewneckSize = CREWNECK_SIZES[index % CREWNECK_SIZES.length];
  const dietaryRestrictions = DIETARY_OPTIONS[index % DIETARY_OPTIONS.length];

  return {
    tenantSlug: "bfn-uoft",
    firstName: blueprint.firstName,
    lastName: blueprint.lastName,
    founderName,
    email: `${startupSlug}@founders.example`,
    founderEmail: `${startupSlug}@founders.example`,
    contactPhoneNumber: `+1 416 555 ${phoneSuffix}`,
    mailingAddress: `${110 + index} College Street, ${blueprint.city}`,
    personalSocialMediaHandles: [
      `https://founder.example/${founderSlug}`,
      `https://network.example/${founderSlug}`,
    ],
    cohortAcceptedInto: BFN_DEMO_COHORT_LABEL,
    uoftStudentNumberAndAffiliation: `${100245000 + index} · ${blueprint.uoftAffiliation}`,
    founderBio: `${founderName} is building ${blueprint.startupName} after spending years close to the problem. ${blueprint.founderBackground} Their current obsession is ${blueprint.challengeTheme}, and they want a founder profile that makes it easy for the right mentors, operators, and partners to understand both the mission and the commercial reality.`,
    founderStrengths: [...blueprint.founderStrengths],
    founderGrowthAreas: [...blueprint.founderGrowthAreas],
    startupName: blueprint.startupName,
    companyName: blueprint.startupName,
    startupStage: blueprint.stage,
    stage: blueprint.stage,
    industryAffiliation: [...sector.industries],
    companyWebsite: `https://${startupSlug}.example`,
    website: `https://${startupSlug}.example`,
    companySocialMediaHandles: [
      `https://updates.example/${startupSlug}`,
      `https://community.example/${startupSlug}`,
    ],
    demoUrl: `https://demo.${startupSlug}.example`,
    incorporated: blueprint.incorporated,
    startupMailingAddress: `${200 + index} Innovation Drive, ${blueprint.city}`,
    companyVisionMission: sector.mission,
    companyBioElevatorPitch: `${blueprint.startupName} provides ${sector.oneLiner}. The team is focused on helping ${sector.customer} move faster with less confusion and stronger follow-through.`,
    oneLiner: `${blueprint.startupName} provides ${sector.oneLiner}.`,
    overview: `${blueprint.startupName} is building around one central thesis: ${sector.problem.toLowerCase()} ${sector.solution}`,
    problem: sector.problem,
    solution: sector.solution,
    businessModel: sector.businessModel,
    market: sector.industries.join(", "),
    externalFunding: blueprint.externalFunding,
    revenueStatus: blueprint.revenueStatus,
    traction: buildTractionSummary(blueprint, sector),
    metrics: buildMetrics(blueprint),
    topGoals: buildTopGoals(blueprint, sector),
    milestones: buildMilestones(blueprint.stage),
    challenges: `The biggest challenge right now is ${blueprint.challengeTheme}. The team has clear conviction on the customer pain, but still needs sharper repeatability around GTM, partnerships, and founder bandwidth.`,
    supportRanking: [...sector.supportRanking],
    biggestHurdle: `The hardest near-term problem is ${blueprint.challengeTheme}, especially while keeping the company focused on one repeatable wedge.`,
    supportQuestions: [
      sector.supportQuestionA,
      sector.supportQuestionB,
    ],
    technicalSupportNeeded: blueprint.sector === "mobility" || blueprint.sector === "ai_ops" ? "yes" : "no",
    mentorExpertiseNeeded: [...sector.mentorExpertise],
    learningPreference: LEARNING_PREFERENCES[index % LEARNING_PREFERENCES.length],
    resourceGaps: sector.resourceGap,
    legalCounselStatus: blueprint.stage === "Scaling" || blueprint.stage === "Revenue-generating" ? "yes" : "no",
    legalSupportType: sector.legalSupportType,
    expertiseAreas: [...sector.expertiseAreas],
    peerAdviceTopics: [...sector.peerTopics],
    giveHelpStyle: "Best in short working sessions, honest founder conversations, and clear feedback on positioning or execution tradeoffs.",
    openToSelections: [...sector.openTo],
    openTo: [...sector.openTo],
    founderQualitiesSought: [...sector.qualitiesSought],
    founderQualitiesDetails: `Looking for people who can respect the mission, understand the operational realities of ${sector.customer}, and still push the company toward a more durable commercial model.`,
    workingStyle: WORKING_STYLES[index % WORKING_STYLES.length],
    personalDevelopmentGoals: [
      blueprint.personalGoal,
      "Build more confidence in high-stakes fundraising and partnership conversations.",
    ],
    wellbeingSupport: "Protected focus time, realistic pacing, and clearer delegation so growth does not depend on founder overextension.",
    feedbackApproach: FEEDBACK_APPROACHES[index % FEEDBACK_APPROACHES.length],
    successfulProgramExperience: sector.successDefinition,
    programExpectations: sector.programExpectations,
    priorAcceleratorPrograms: index % 4 === 0 ? "Participated in a short campus incubator, but not a founder network this hands-on." : "No prior accelerator experience yet.",
    hoursPerWeek: index % 5 === 0 ? "12-15" : "8-12",
    absences: "No major absences planned. If anything changes, the founder will communicate early.",
    virtualDays: "Tuesday and Thursday",
    virtualTimes: index % 2 === 0 ? "Afternoons" : "Mornings",
    virtualAccessibility: "No virtual accessibility needs at the moment, but appreciates concise agendas and clear follow-up notes.",
    inPersonDays: "Wednesday",
    inPersonTimes: "Late afternoon",
    inPersonAccessibility: "No current in-person accessibility needs, but values predictable scheduling and enough transition time.",
    currentTools: [...sector.currentTools],
    shirtSize,
    crewneckSize,
    dietaryRestrictions,
  };
}

export type BfnDemoFounderPayloadRecord = {
  demoId: string;
  founderName: string;
  startupName: string;
  payload: AcceleratorIntakePayload & JsonRecord;
};

export type BfnDemoFounderPayloadValidation = {
  demoId: string;
  founderName: string;
  startupName: string;
  missing: readonly string[];
  lowSignal: readonly string[];
  isValid: boolean;
};

export function buildBfnDemoFounderPayloadRecords() {
  return BFN_DEMO_FOUNDER_BLUEPRINTS.map((blueprint, index) => ({
    demoId: blueprint.demoId,
    founderName: `${blueprint.firstName} ${blueprint.lastName}`,
    startupName: blueprint.startupName,
    payload: buildPayload(blueprint, index),
  })) satisfies BfnDemoFounderPayloadRecord[];
}

export function validateBfnDemoFounderPayloadRecords(records = buildBfnDemoFounderPayloadRecords()) {
  const profile = getAcceleratorIntakeMappingProfile("bfn_founder_intake_v1");
  if (!profile) {
    throw new Error("BFN founder intake mapping profile could not be loaded.");
  }

  return records.map((record) => {
    const missing = listMissingFounderIntakeFieldsForProfile(record.payload, profile);
    const lowSignal = listLowSignalFounderIntakeFieldsForProfile(record.payload, profile);

    return {
      demoId: record.demoId,
      founderName: record.founderName,
      startupName: record.startupName,
      missing,
      lowSignal,
      isValid: missing.length === 0 && lowSignal.length === 0,
    } satisfies BfnDemoFounderPayloadValidation;
  });
}

export function assertBfnDemoFounderPayloadRecordsValid(records = buildBfnDemoFounderPayloadRecords()) {
  const validation = validateBfnDemoFounderPayloadRecords(records);
  const invalid = validation.filter((entry) => !entry.isValid);
  if (invalid.length > 0) {
    const sample = invalid[0];
    throw new Error(
      `BFN demo founder payload validation failed for ${sample?.demoId ?? "unknown"}: `
      + `missing=[${sample?.missing.join(", ") ?? ""}] `
      + `lowSignal=[${sample?.lowSignal.join(", ") ?? ""}]`,
    );
  }
  return validation;
}
