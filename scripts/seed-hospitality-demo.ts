import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { createLiveDealRoom } from "@/lib/live-deal-room/commands/create-room";
import { loadLocalEnvFiles } from "./_load-env";

loadLocalEnvFiles();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://lvh.me:3000";

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

type Persona = "corporate" | "owner" | "investor";

type ParsedArgs = {
  tenantSlug?: string;
  persona: Persona;
};

function parseArgs(argv: string[]): ParsedArgs {
  const result: ParsedArgs = { persona: "corporate" };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--tenant" && argv[i + 1]) {
      result.tenantSlug = argv[i + 1].trim();
      i += 1;
    } else if (argv[i] === "--persona" && argv[i + 1]) {
      const value = argv[i + 1].trim();
      if (value === "corporate" || value === "owner" || value === "investor") {
        result.persona = value;
      } else {
        throw new Error(`--persona must be one of: corporate, owner, investor`);
      }
      i += 1;
    }
  }
  return result;
}

function automation(name: string, triggerType: string, actionType: string) {
  return {
    id: `auto-${Math.random().toString(36).slice(2, 10)}`,
    name,
    enabled: true,
    triggerType,
    triggerParams: {},
    actionType,
    actionParams: {},
    lastStatus: "success" as const,
  };
}

type StageOverride = {
  label: string;
  greeting: string;
  subtitle: string;
  stageLabel: string;
  bannerClass: string;
  accent: string;
  primaryAction: string;
  secondaryAction: string;
  owner: string;
  ownerRole: string;
  ownerNote: string;
  tasks: string[];
  actions: Array<{ type: string; detail: string; cta: string; primary?: boolean }>;
};

type PersonaPayload = {
  engagementName: string;
  description: string;
  clientName: string;
  clientIndustry: string;
  initialPhase: "intake" | "qualification" | "proposal" | "negotiation" | "signed" | "delivery";
  value: number;
  roomName: string;
  stageLabels: { discovery: string; recommendation: string; decision: string; delivery: string };
  currentStage: "discovery" | "recommendation" | "decision" | "delivery";
  stageOverrides: {
    discovery: StageOverride;
    recommendation: StageOverride;
    decision: StageOverride;
    delivery: StageOverride;
  };
  widgets: {
    discovery: Record<string, unknown>[];
    recommendation: Record<string, unknown>[];
    decision: Record<string, unknown>[];
    delivery: Record<string, unknown>[];
  };
};

function buildCorporatePayload(): PersonaPayload {
  return {
    engagementName: "Meridian Labs · Corporate Housing",
    description: "Corporate relocation — 15 employees across Toronto and Miami",
    clientName: "Meridian Labs",
    clientIndustry: "Software",
    initialPhase: "proposal",
    value: 185000,
    roomName: "Meridian Labs · Corporate Housing",
    stageLabels: { discovery: "Intake", recommendation: "Scoping", decision: "Agreement", delivery: "Account Hub" },
    currentStage: "decision",
    stageOverrides: {
      discovery: {
        label: "Intake",
        greeting: "Welcome, Maya",
        subtitle: "We pulled your corporate housing intake together with Meridian Labs context and the markets you flagged. Below is everything our team needs to keep the scoping conversation specific.",
        stageLabel: "Intake workspace",
        bannerClass: "from-sky-100 via-white to-cyan-50",
        accent: "bg-sky-50 text-sky-700 border-sky-200",
        primaryAction: "Review intake brief",
        secondaryAction: "Book scoping call",
        owner: "Horizon Account Team",
        ownerRole: "Corporate housing advisors",
        ownerNote: "We will use this intake to shape unit availability and market notes before our first working session.",
        tasks: ["Confirm procurement contact", "Upload roster", "Flag compliance requirements"],
        actions: [
          { type: "forms", detail: "Review the submitted intake brief", cta: "Open brief", primary: true },
          { type: "missing_info", detail: "Share relocation policy or procurement constraints", cta: "Send context" },
          { type: "files", detail: "Market availability snapshot is attached", cta: "Open files" },
        ],
      },
      recommendation: {
        label: "Scoping",
        greeting: "Welcome back, Maya",
        subtitle: "The scoping call is captured here with the themes shaping the proposal — unit criteria, rollout sequence, and procurement requirements.",
        stageLabel: "Scoping workspace",
        bannerClass: "from-indigo-50 via-white to-sky-50",
        accent: "bg-indigo-50 text-indigo-700 border-indigo-200",
        primaryAction: "Review scoping recap",
        secondaryAction: "Share internal notes",
        owner: "Horizon Account Team",
        ownerRole: "Corporate housing advisors",
        ownerNote: "This stage tightens the problem statement and captures the signals that will become the MSA.",
        tasks: ["Review recap", "Share with procurement", "Confirm assumptions"],
        actions: [
          { type: "meetings", detail: "Scoping call recap is ready", cta: "Open recap", primary: true },
          { type: "files", detail: "Proposed unit portfolio is attached", cta: "Open files" },
          { type: "tasks", detail: "Review the open questions before MSA drafting", cta: "Review checklist" },
        ],
      },
      decision: {
        label: "Agreement",
        greeting: "Your MSA is ready, Maya",
        subtitle: "We translated the scoping work into a tailored 12-month MSA covering 15 units across Toronto and Miami. Below is the agreement, the commercial shape, and what procurement needs to sign.",
        stageLabel: "Agreement workspace",
        bannerClass: "from-amber-50 via-white to-orange-50",
        accent: "bg-amber-50 text-amber-700 border-amber-200",
        primaryAction: "Open MSA",
        secondaryAction: "Send for signature",
        owner: "Horizon Account Team",
        ownerRole: "Corporate housing advisors",
        ownerNote: "Once the MSA is signed, rollout materials generate automatically and the account hub opens without another manual setup pass.",
        tasks: ["Review MSA", "Share with procurement", "Confirm next step"],
        actions: [
          { type: "approvals", detail: "Meridian x Horizon Residences MSA v1.1 is approved and ready for signature", cta: "Open MSA", primary: true },
          { type: "contracts", detail: "Master service agreement and commercial appendix", cta: "Review agreement" },
          { type: "billing", detail: "Consolidated monthly invoicing with volume-tier pricing", cta: "View pricing" },
        ],
      },
      delivery: {
        label: "Account Hub",
        greeting: "Meridian account is live, Maya",
        subtitle: "Your workspace transitions from sales mode to account hub. Track rollout, bookings, and invoicing across your 15 units in one place.",
        stageLabel: "Account Hub",
        bannerClass: "from-emerald-50 via-white to-lime-50",
        accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
        primaryAction: "Open account dashboard",
        secondaryAction: "Review onboarding checklist",
        owner: "Horizon Account Team",
        ownerRole: "Corporate housing advisors",
        ownerNote: "The goal in Account Hub is to remove ambiguity fast — first arrivals with the right unit, welcome kit, and support contact already in place.",
        tasks: ["Upload employee roster", "Confirm arrival dates", "Approve welcome kit"],
        actions: [
          { type: "deliverables", detail: "Kickoff deck and unit pack ready for employee rollout", cta: "Open onboarding pack", primary: true },
          { type: "files", detail: "Upload the employee roster to personalize welcome kits", cta: "Upload roster" },
          { type: "tasks", detail: "Review open items before the first Miami arrival", cta: "Open checklist" },
        ],
      },
    },
    widgets: {
      discovery: [
        {
          id: "widget-intake-summary",
          kind: "summary",
          eyebrow: "Corporate housing request",
          title: "What Meridian Labs is placing",
          body: "Meridian Labs is relocating 15 employees across Toronto and Miami over the next two quarters. This workspace captures their requirements and keeps the scoping work visible to procurement.",
          bullets: [
            "9 engineers to Toronto — Financial District preferred, 4-month average stays",
            "6 PMs to Miami — Brickell or Downtown, staggered Q2/Q3 start dates",
            "Pet-friendly + parking required across the portfolio",
          ],
          tags: ["Corporate client", "Relocation"],
          layout: "full",
          tone: "default",
          customized: true,
        },
        {
          id: "widget-intake-data",
          kind: "data_grid",
          eyebrow: "Placement context",
          title: "What this room already knows",
          body: "Pulled from the intake form and Meridian's HR directory so procurement does not have to re-state the basics.",
          dataFields: [
            { system: "Intake", label: "Total placements", value: "15 employees" },
            { system: "Intake", label: "Primary markets", value: "Toronto, Miami" },
            { system: "Intake", label: "Stay length", value: "3–6 months" },
            { system: "Intake", label: "Budget band", value: "USD 4.2k–6.8k / unit / month" },
          ],
          layout: "half",
          tone: "soft",
        },
        {
          id: "widget-intake-documents",
          kind: "documents",
          eyebrow: "Prep materials",
          title: "Market availability snapshot",
          body: "",
          bullets: [
            "Toronto availability overview · Draft",
            "Miami availability overview · Draft",
            "Service brief for HR · Shared",
          ],
          primaryButton: "Open prep pack",
          layout: "half",
          tone: "soft",
          documentState: {
            status: "uploaded",
            displayMode: "list",
            currentFileName: "Meridian intake prep pack.pdf",
            currentFileFormat: "PDF",
            previewSummary: "Prep pack and scoping checklist ready for the first working session.",
            updatedAtLabel: "Uploaded just now",
          },
        },
        {
          id: "widget-intake-next",
          kind: "next_steps",
          eyebrow: "Before our scoping session",
          title: "How to prepare for the first call",
          body: "Sharing these ahead of time keeps the session specific to Meridian and avoids repeating basics.",
          bullets: [
            "Confirm the procurement contact and approval path",
            "Flag any compliance, relocation-policy, or tax constraints we should design around",
            "Share the employee roster or arrival cadence so we can align inventory",
          ],
          layout: "full",
          tone: "soft",
        },
      ],
      recommendation: [
        {
          id: "widget-scoping-summary",
          kind: "summary",
          eyebrow: "Scoping recap",
          title: "What the scoping call surfaced",
          body: "The buying team is aligned on outcomes; procurement needs a crisp MSA and a clear rollout sequence before any bookings.",
          bullets: [
            "Toronto: 9 units, Financial District preferred, pet-friendly mandatory",
            "Miami: 6 units, Brickell or Downtown, parking required",
            "MSA must precede first booking; procurement will drive contract review",
          ],
          tags: ["Scoping complete", "Ready for proposal"],
          layout: "full",
          tone: "default",
        },
        {
          id: "widget-scoping-data",
          kind: "data_grid",
          eyebrow: "Current priorities",
          title: "What this recommendation is optimizing for",
          body: "These themes are shaping the proposal and the rollout plan for Meridian.",
          dataFields: [
            { system: "Decision", label: "Suggested next step", value: "MSA review" },
            { system: "Commercial", label: "Target ADR band", value: "USD 165 – USD 215" },
            { system: "Ops", label: "First go-live", value: "Week of May 19" },
            { system: "Timeline", label: "Rollout window", value: "Q2 → Q3 2026" },
          ],
          layout: "half",
          tone: "soft",
        },
        {
          id: "widget-scoping-documents",
          kind: "documents",
          eyebrow: "Working materials",
          title: "Scoping files",
          body: "",
          primaryButton: "Open scoping files",
          layout: "half",
          tone: "soft",
          documentState: {
            status: "preview_ready",
            displayMode: "slideshow",
            currentFileName: "Scoping recap memo v1",
            currentFileFormat: "Google Doc",
            previewSummary: "Scoping recap prepared from the first working session and ready for internal review.",
            updatedAtLabel: "Preview ready 12 minutes ago",
            generationTemplate: "meeting_recap",
            outputFormat: "Google Doc",
            contextSelections: ["Scoping call summary", "Intake form", "HR directory extract"],
          },
        },
        {
          id: "widget-scoping-faq",
          kind: "faq",
          eyebrow: "Questions before MSA",
          title: "What procurement usually asks next",
          body: "This section answers the standard questions that come up before MSA review begins.",
          bullets: [
            "How quickly can bookings go live after MSA signature?",
            "What changes mid-stay if an employee extends or relocates?",
            "How is invoicing structured — per stay, monthly, or consolidated?",
          ],
          layout: "full",
          tone: "default",
        },
      ],
      decision: [
        {
          id: "widget-agreement-document",
          kind: "documents",
          eyebrow: "Proposal package",
          title: "Master Service Agreement",
          body: "A tailored MSA, rollout plan, and commercial appendix prepared from the scoping call and intake context.",
          primaryButton: "Open MSA",
          secondaryButton: "Download PDF",
          layout: "full",
          tone: "default",
          documentState: {
            status: "approved",
            displayMode: "spotlight",
            currentFileName: "Meridian x Horizon Residences MSA v1.1",
            currentFileFormat: "PDF",
            previewSummary: "Approved MSA ready for Maya and procurement to e-sign.",
            updatedAtLabel: "Approved 9 minutes ago",
            generationTemplate: "msa_corporate_housing",
            outputFormat: "PDF",
            contextSelections: ["Scoping recap", "Intake form", "Market availability snapshot"],
            thumbnailUrl: "https://picsum.photos/seed/horizon-meridian-msa/960/540",
            previewUrl: "https://picsum.photos/seed/horizon-meridian-msa/1600/900",
          },
          automations: [automation("MSA downloaded -> notify account manager", "widget_interaction", "send_email_to_operator")],
        },
        {
          id: "widget-agreement-summary",
          kind: "summary",
          eyebrow: "Recommended engagement",
          title: "MSA for Meridian Labs",
          body: "A 12-month MSA covering 15 units across Toronto and Miami, with volume-tier pricing and a dedicated account manager.",
          bullets: [
            "Scope: 15 units (9 Toronto, 6 Miami), staggered move-ins over Q2–Q3",
            "Commercial: volume-tier ADR, consolidated monthly invoicing",
            "Service: dedicated account manager, on-site support, tenant concierge",
          ],
          tags: ["MSA", "Ready for signature"],
          layout: "half",
          tone: "default",
        },
        {
          id: "widget-agreement-next",
          kind: "next_steps",
          eyebrow: "Decision checklist",
          title: "What Maya needs to do now",
          body: "Once the MSA is approved, the rollout materials can generate automatically and onboarding can open without another manual setup pass.",
          bullets: [
            "Review the MSA with procurement and flag any redlines",
            "Confirm payment method and deposit preferences",
            "Approve the rollout plan so onboarding can open",
          ],
          layout: "half",
          tone: "soft",
        },
        {
          id: "widget-agreement-timeline",
          kind: "timeline",
          eyebrow: "What happens after approval",
          title: "Rollout timeline at a glance",
          body: "A simple, client-safe sequence for what happens after MSA signature.",
          bullets: [
            "Week 1: kickoff workshop with HR, account manager introductions",
            "Weeks 2–3: first Toronto units go live, employee welcome kits ship",
            "Weeks 4–12: staggered Miami rollout, monthly account review cadence",
          ],
          layout: "full",
          tone: "default",
        },
      ],
      delivery: [
        {
          id: "widget-hub-summary",
          kind: "summary",
          eyebrow: "Account status",
          title: "How the Meridian account stays live",
          body: "This workspace turns approval into an active account hub. Rollout status, upcoming check-ins, and invoicing all stay visible here.",
          bullets: [
            "4 Toronto units live; 5 Toronto + 6 Miami staging for Q3 rollout",
            "First Miami arrival in 8 days — welcome kit pending",
            "Monthly consolidated invoice cadence starts May 31",
          ],
          layout: "full",
          tone: "default",
        },
        {
          id: "widget-hub-kickoff",
          kind: "documents",
          eyebrow: "Onboarding pack",
          title: "Kickoff materials",
          body: "Onboarding deck, unit overviews, and employee welcome kits prepared from the scoping and MSA context.",
          primaryButton: "Open onboarding pack",
          layout: "half",
          tone: "soft",
          documentState: {
            status: "configured",
            displayMode: "slideshow",
            currentFileName: "Meridian kickoff deck (queued)",
            currentFileFormat: "Slides",
            previewSummary: "Onboarding deck is configured and will generate as soon as HR confirms the employee roster.",
            generationTemplate: "kickoff_slides_corporate_housing",
            outputFormat: "Slides",
            autoTrigger: "On employee roster upload",
            approvalRequirement: "Require account-manager review",
            contextSelections: ["Scoping recap", "MSA", "Intake form"],
            updatedAtLabel: "Auto-generate configured",
          },
        },
        {
          id: "widget-hub-updates",
          kind: "updates",
          eyebrow: "Latest updates",
          title: "Recent movement on the account",
          body: "This feed is the client-safe place for Maya to see what's happening day to day.",
          bullets: [
            "MSA signed and onboarding stage queued",
            "Kickoff deck pending HR review",
            "Welcome kit template approved — printing on roster upload",
          ],
          layout: "full",
          tone: "default",
        },
      ],
    },
  };
}

function buildOwnerPayload(): PersonaPayload {
  return {
    engagementName: "Kowalski Condo · Management Prospectus",
    description: "Property owner acquisition — Toronto Financial District one-bedroom",
    clientName: "Aleksandra Kowalski",
    clientIndustry: "Individual property owner",
    initialPhase: "qualification",
    value: 42000,
    roomName: "Kowalski · Toronto Condo",
    stageLabels: { discovery: "Inquiry", recommendation: "Revenue Fit", decision: "Management Agreement", delivery: "Unit Onboarding" },
    currentStage: "recommendation",
    stageOverrides: {
      discovery: {
        label: "Inquiry",
        greeting: "Thanks for reaching out, Aleksandra",
        subtitle: "We pulled together the market context for your King West condo. Below is what Horizon already knows about your unit and what we need before our first call.",
        stageLabel: "Owner inquiry",
        bannerClass: "from-sky-100 via-white to-cyan-50",
        accent: "bg-sky-50 text-sky-700 border-sky-200",
        primaryAction: "Review owner brief",
        secondaryAction: "Book management call",
        owner: "Horizon Owner Relations",
        ownerRole: "Property onboarding advisors",
        ownerNote: "We will use this intake to shape your revenue projection before we talk commercial terms.",
        tasks: ["Confirm strata rules", "Share insurance details", "Flag owner-use dates"],
        actions: [
          { type: "forms", detail: "Review your submitted owner inquiry", cta: "Open brief", primary: true },
          { type: "missing_info", detail: "Share strata bylaws and insurance declarations", cta: "Send details" },
          { type: "files", detail: "Market context snapshot is attached", cta: "Open files" },
        ],
      },
      recommendation: {
        label: "Revenue Fit",
        greeting: "Your revenue projection is ready, Aleksandra",
        subtitle: "Modelled from three comparable Financial District units and our last twelve months of corporate-stay data. Below is what Horizon expects your condo to earn under management.",
        stageLabel: "Revenue projection",
        bannerClass: "from-indigo-50 via-white to-sky-50",
        accent: "bg-indigo-50 text-indigo-700 border-indigo-200",
        primaryAction: "Open pro forma",
        secondaryAction: "Compare to long-term rental",
        owner: "Horizon Owner Relations",
        ownerRole: "Property onboarding advisors",
        ownerNote: "The pro forma stays conservative — corporate-weighted ADR with 87% occupancy and your 22% management fee already netted.",
        tasks: ["Review projection", "Confirm launch window", "Decide on exclusivity"],
        actions: [
          { type: "deliverables", detail: "Revenue pro forma for your unit is ready", cta: "Open pro forma", primary: true },
          { type: "files", detail: "Comparable M5V Horizon-managed units", cta: "Open comps" },
          { type: "tasks", detail: "Open questions before management agreement", cta: "Review checklist" },
        ],
      },
      decision: {
        label: "Management Agreement",
        greeting: "Your management agreement is ready",
        subtitle: "A 24-month exclusive management agreement tailored to your unit, term, and fee structure. Horizon covers launch costs; you keep ownership control of blackouts and capital repairs.",
        stageLabel: "Management agreement",
        bannerClass: "from-amber-50 via-white to-orange-50",
        accent: "bg-amber-50 text-amber-700 border-amber-200",
        primaryAction: "Open agreement",
        secondaryAction: "Sign",
        owner: "Horizon Owner Relations",
        ownerRole: "Property onboarding advisors",
        ownerNote: "Once signed, your unit goes live in 14 days — photography, listing, pricing calibration, and a corporate test stay in the first week.",
        tasks: ["Review agreement", "Confirm launch window", "E-sign"],
        actions: [
          { type: "approvals", detail: "Horizon management agreement v1 is ready for signature", cta: "Open agreement", primary: true },
          { type: "contracts", detail: "24-month exclusive, 22% fee, no listing fees", cta: "Review terms" },
          { type: "billing", detail: "Revenue netted monthly; direct deposit", cta: "Set up payout" },
        ],
      },
      delivery: {
        label: "Unit Onboarding",
        greeting: "Let's get your condo launch-ready",
        subtitle: "Onboarding tracks photography, listing build, pricing calibration, and a soft-launch corporate stay. Your unit is live within 14 days of signature.",
        stageLabel: "Unit onboarding",
        bannerClass: "from-emerald-50 via-white to-lime-50",
        accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
        primaryAction: "Open onboarding checklist",
        secondaryAction: "Schedule photography",
        owner: "Horizon Owner Relations",
        ownerRole: "Property onboarding advisors",
        ownerNote: "Upload the remaining materials and we handle the rest — photography, staging, insurance binder, and first booking.",
        tasks: ["Upload strata rules", "Confirm key handoff", "Approve listing draft"],
        actions: [
          { type: "files", detail: "Upload strata bylaws and insurance declarations", cta: "Upload", primary: true },
          { type: "missing_info", detail: "Confirm preferred key handoff method", cta: "Send details" },
          { type: "meetings", detail: "Photography walkthrough next Tuesday", cta: "Confirm" },
        ],
      },
    },
    widgets: {
      discovery: [
        {
          id: "widget-owner-summary",
          kind: "summary",
          eyebrow: "Owner inquiry",
          title: "What Aleksandra is weighing",
          body: "Toronto-based owner of a Financial District one-bedroom considering Horizon management instead of traditional long-term rental. Priorities: higher yield, less tenant admin, protected unit condition.",
          bullets: [
            "Unit: 1BR + den, 720 sq ft, King West border",
            "Currently vacant; held open for corporate pilot",
            "Owner can commit to a 24-month exclusive if returns clear the threshold",
          ],
          tags: ["Owner acquisition", "Toronto"],
          layout: "full",
          tone: "default",
          customized: true,
        },
        {
          id: "widget-owner-data",
          kind: "data_grid",
          eyebrow: "Property context",
          title: "What this room already knows",
          body: "Pulled from the intake form and MLS enrichment.",
          dataFields: [
            { system: "MLS", label: "Market", value: "Toronto (M5V)" },
            { system: "Intake", label: "Unit size", value: "1BR + den · 720 sqft" },
            { system: "Intake", label: "Furnishings", value: "Fully furnished, move-in ready" },
            { system: "Intake", label: "Owner target", value: "CAD 4.2k+ monthly net" },
          ],
          layout: "half",
          tone: "soft",
        },
        {
          id: "widget-owner-next",
          kind: "next_steps",
          eyebrow: "Before our first call",
          title: "What we need from you",
          body: "Sharing these ahead of our call keeps the conversation focused on decisions rather than basics.",
          bullets: [
            "Current strata fees and insurance terms",
            "Any tenancy or condo rules that affect corporate stays",
            "Your preferred launch window and owner-use blackout dates",
          ],
          layout: "half",
          tone: "soft",
        },
      ],
      recommendation: [
        {
          id: "widget-owner-projection",
          kind: "summary",
          eyebrow: "Revenue projection",
          title: "What Horizon expects your unit to generate",
          body: "Modelled from comparable Financial District inventory, 12-month average occupancy, and current corporate-stay ADR. Numbers are net to owner after Horizon's 22% management fee.",
          bullets: [
            "Projected monthly revenue (owner, net): CAD 4,650 – 5,150",
            "Average length of stay: 42 nights (corporate-weighted)",
            "Projected occupancy: 87% across 12 months",
          ],
          tags: ["Modelled", "Based on M5V comps"],
          layout: "full",
          tone: "default",
        },
        {
          id: "widget-owner-comps",
          kind: "data_grid",
          eyebrow: "Comps + confidence",
          title: "What the projection is built on",
          body: "Three comparable Horizon-managed units in the same submarket over the past 12 months.",
          dataFields: [
            { system: "Comp A", label: "Spadina / King · 1BR", value: "CAD 4,820 avg / mo" },
            { system: "Comp B", label: "Blue Jays Way · 1BR", value: "CAD 5,010 avg / mo" },
            { system: "Comp C", label: "Wellington · 1BR den", value: "CAD 4,700 avg / mo" },
            { system: "Model", label: "Confidence interval", value: "±6.5% · medium-high" },
          ],
          layout: "half",
          tone: "soft",
        },
        {
          id: "widget-owner-document",
          kind: "documents",
          eyebrow: "Owner packet",
          title: "Revenue pro forma",
          body: "A detailed pro forma and comparable analysis prepared for your unit.",
          primaryButton: "Open pro forma",
          layout: "half",
          tone: "default",
          documentState: {
            status: "preview_ready",
            displayMode: "slideshow",
            currentFileName: "Kowalski condo · revenue pro forma v1",
            currentFileFormat: "PDF",
            previewSummary: "Projection, comps, and management-fee breakdown tailored to this unit.",
            updatedAtLabel: "Ready for owner review",
            generationTemplate: "owner_pro_forma",
            outputFormat: "PDF",
            contextSelections: ["Inquiry form", "MLS comps", "Submarket trends"],
          },
        },
      ],
      decision: [
        {
          id: "widget-owner-agreement",
          kind: "documents",
          eyebrow: "Management agreement",
          title: "Exclusive management agreement",
          body: "Standard Horizon management agreement updated with your unit, term, and fee structure.",
          primaryButton: "Open agreement",
          secondaryButton: "Download PDF",
          layout: "full",
          tone: "default",
          documentState: {
            status: "preview_ready",
            displayMode: "spotlight",
            currentFileName: "Kowalski · Horizon Management Agreement v1",
            currentFileFormat: "PDF",
            previewSummary: "Draft agreement ready for your signature — 24-month exclusive, 22% management fee.",
            generationTemplate: "owner_management_agreement",
            outputFormat: "PDF",
            contextSelections: ["Revenue pro forma", "Owner intake", "Submarket comps"],
          },
        },
        {
          id: "widget-owner-terms",
          kind: "summary",
          eyebrow: "Agreement summary",
          title: "Key terms",
          body: "Plain-English summary of the agreement — read before signing.",
          bullets: [
            "Term: 24 months exclusive, 60-day notice thereafter",
            "Fee: 22% of gross booking revenue; zero listing / onboarding fees",
            "Owner blackouts: up to 21 nights per year, 30-day advance notice",
            "Repairs: Horizon covers wear-and-tear up to CAD 250/event; capital repairs owner-approved",
          ],
          layout: "half",
          tone: "default",
        },
        {
          id: "widget-owner-timeline",
          kind: "timeline",
          eyebrow: "From signature to launch",
          title: "Your unit goes live in 14 days",
          body: "A clear sequence so you know what's next.",
          bullets: [
            "Day 1–3: photography, staging walkthrough, Wi-Fi + access handoff",
            "Day 4–7: listing build, pricing calibration, insurance binder",
            "Day 8–14: soft-launch with a corporate test stay, then public listing",
          ],
          layout: "half",
          tone: "soft",
        },
      ],
      delivery: [
        {
          id: "widget-owner-hub",
          kind: "summary",
          eyebrow: "Unit onboarding",
          title: "Getting Kowalski condo ready for its first guest",
          body: "Rollout status tracked in one place — from photography through to first booking.",
          bullets: [
            "Photography booked for next Tuesday",
            "Listing draft pending owner review",
            "First test stay scheduled for May 22",
          ],
          layout: "full",
          tone: "default",
        },
        {
          id: "widget-owner-checklist",
          kind: "action_registry",
          eyebrow: "Launch checklist",
          title: "What Horizon and you each own",
          body: "Upload the remaining materials and confirm the items below before launch.",
          layout: "full",
          tone: "default",
          actionItems: [
            {
              id: "action-strata",
              type: "files",
              mode: "upload_file",
              title: "Upload strata rules",
              detail: "We need the current strata bylaws on file for insurance binder.",
              cta: "Upload",
              targetSection: "Files",
              targetRoomKey: "deliverables",
              requestDescription: "Upload current strata bylaws and insurance declarations.",
            },
            {
              id: "action-keys",
              type: "missing_info",
              mode: "submit_text",
              title: "Confirm key handoff method",
              detail: "Lockbox, smart lock, or concierge pickup?",
              cta: "Send details",
              targetSection: "Scope",
              responsePlaceholder: "Describe preferred key handoff and building access notes.",
            },
          ],
        },
      ],
    },
  };
}

function buildInvestorPayload(): PersonaPayload {
  return {
    engagementName: "Cascade Partners · Bogotá Portfolio",
    description: "Investor acquisition — 12-unit portfolio in Bogotá Chapinero",
    clientName: "Cascade Partners",
    clientIndustry: "Real estate investment",
    initialPhase: "proposal",
    value: 960000,
    roomName: "Cascade · Bogotá 12-Unit Portfolio",
    stageLabels: { discovery: "Deal Intake", recommendation: "Deal Fit", decision: "Term Sheet", delivery: "Building Launch" },
    currentStage: "decision",
    stageOverrides: {
      discovery: {
        label: "Deal Intake",
        greeting: "Welcome to the Cascade × Horizon room",
        subtitle: "Everything Horizon needs to assess Cascade's Chapinero portfolio — deal scope, operator thesis, and the risk thresholds that shape the term sheet.",
        stageLabel: "Deal intake",
        bannerClass: "from-sky-100 via-white to-cyan-50",
        accent: "bg-sky-50 text-sky-700 border-sky-200",
        primaryAction: "Review deal brief",
        secondaryAction: "Book working session",
        owner: "Horizon Deal Desk",
        ownerRole: "Portfolio operator advisors",
        ownerNote: "Share the seller's disclosed operating data and Cascade's thesis so the first working session is a decision conversation.",
        tasks: ["Share seller data", "Confirm yield threshold", "Outline capital stack"],
        actions: [
          { type: "forms", detail: "Review the submitted deal brief", cta: "Open brief", primary: true },
          { type: "missing_info", detail: "Share acquisition terms and risk thresholds", cta: "Send details" },
          { type: "files", detail: "Horizon Bogotá market snapshot attached", cta: "Open files" },
        ],
      },
      recommendation: {
        label: "Deal Fit",
        greeting: "Horizon's operator thesis for Chapinero",
        subtitle: "A corporate-stay-weighted operating plan anchored on Horizon's existing Bogotá pipeline. Below is the pro forma, three comparable Horizon portfolios, and the assumptions that got us there.",
        stageLabel: "Deal fit",
        bannerClass: "from-indigo-50 via-white to-sky-50",
        accent: "bg-indigo-50 text-indigo-700 border-indigo-200",
        primaryAction: "Open pro forma",
        secondaryAction: "Share with deal desk",
        owner: "Horizon Deal Desk",
        ownerRole: "Portfolio operator advisors",
        ownerNote: "Projection is base case with a downside scenario 3 percentage points lower. Operator fee and launch investment are both clearly broken out.",
        tasks: ["Review pro forma", "Validate assumptions", "Align on launch investment"],
        actions: [
          { type: "deliverables", detail: "60-month pro forma and operator thesis", cta: "Open pro forma", primary: true },
          { type: "files", detail: "Comparable Horizon portfolios attached", cta: "Open comps" },
          { type: "meetings", detail: "Working session with Cascade deal desk", cta: "Book session" },
        ],
      },
      decision: {
        label: "Term Sheet",
        greeting: "Your operator term sheet is ready",
        subtitle: "A five-year exclusive operator mandate for the Chapinero portfolio, with shared launch investment and quarterly performance review cadence. Below is the term sheet, the commercial shape, and what's needed to sign.",
        stageLabel: "Term sheet",
        bannerClass: "from-amber-50 via-white to-orange-50",
        accent: "bg-amber-50 text-amber-700 border-amber-200",
        primaryAction: "Open term sheet",
        secondaryAction: "Send for signature",
        owner: "Horizon Deal Desk",
        ownerRole: "Portfolio operator advisors",
        ownerNote: "Once signed, Horizon takes the portfolio operational in 90 days — staged launch with weekly performance review, full inventory live by day 90.",
        tasks: ["Review term sheet", "Confirm capital split", "Align on KPIs"],
        actions: [
          { type: "approvals", detail: "Cascade × Horizon operating term sheet v2 is approved", cta: "Open term sheet", primary: true },
          { type: "contracts", detail: "5-year exclusive mandate, 20% fee, 50/50 launch investment", cta: "Review terms" },
          { type: "billing", detail: "Performance-tied review cadence and KPIs", cta: "View KPIs" },
        ],
      },
      delivery: {
        label: "Building Launch",
        greeting: "Chapinero portfolio is launching",
        subtitle: "Live tracker for the 90-day launch plan — asset audit, staff onboarding, listing build, and the staged launch across the 12 units.",
        stageLabel: "Building launch",
        bannerClass: "from-emerald-50 via-white to-lime-50",
        accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
        primaryAction: "Open launch tracker",
        secondaryAction: "Review performance",
        owner: "Horizon Deal Desk",
        ownerRole: "Portfolio operator advisors",
        ownerNote: "Launch is staged — four units live in the first 30 days, full portfolio by day 90. Weekly performance review against pro forma baseline.",
        tasks: ["Review launch tracker", "Confirm first four units", "Align weekly cadence"],
        actions: [
          { type: "deliverables", detail: "Launch tracker and performance dashboard", cta: "Open tracker", primary: true },
          { type: "files", detail: "Unit-by-unit staging and photography status", cta: "Open files" },
          { type: "meetings", detail: "Weekly performance review cadence", cta: "Confirm schedule" },
        ],
      },
    },
    widgets: {
      discovery: [
        {
          id: "widget-investor-summary",
          kind: "summary",
          eyebrow: "Portfolio inquiry",
          title: "What Cascade is evaluating",
          body: "Cascade Partners is evaluating an acquisition of 12 turnkey units across two Chapinero buildings and is assessing Horizon as the operator for the portfolio.",
          bullets: [
            "Target: 12 units (8 in Cra 13, 4 in Cra 7) — Chapinero, Bogotá",
            "Seller term sheet expected within 6 weeks; operator decision is the gating path",
            "Cascade's thesis assumes 12–15% cash-on-cash yield with corporate-stay operator",
          ],
          tags: ["Investor", "Portfolio deal"],
          layout: "full",
          tone: "default",
          customized: true,
        },
        {
          id: "widget-investor-data",
          kind: "data_grid",
          eyebrow: "Deal context",
          title: "What this room already knows",
          body: "Pulled from Cascade's preliminary deck and Horizon's Bogotá market data.",
          dataFields: [
            { system: "Deal", label: "Unit count", value: "12 (8+4)" },
            { system: "Deal", label: "Target close", value: "Q3 2026" },
            { system: "Intake", label: "Thesis yield", value: "12–15% cash-on-cash" },
            { system: "Market", label: "Chapinero ADR band", value: "USD 95 – USD 145" },
          ],
          layout: "half",
          tone: "soft",
        },
        {
          id: "widget-investor-next",
          kind: "next_steps",
          eyebrow: "Before our first working session",
          title: "What we need from Cascade",
          body: "Share these to make the first session a decision conversation, not an introduction.",
          bullets: [
            "Cascade's target acquisition terms and capital stack",
            "Seller's disclosed operating data (occupancy, ADR, OpEx)",
            "Cascade's risk thresholds — yield floor, hold period, exit assumptions",
          ],
          layout: "half",
          tone: "soft",
        },
      ],
      recommendation: [
        {
          id: "widget-investor-thesis",
          kind: "summary",
          eyebrow: "Operator thesis",
          title: "How Horizon operates this portfolio",
          body: "A corporate-stay-weighted model focused on 30+ night bookings, anchored on Horizon's existing Chapinero corporate pipeline. Minimizes OTA dependency and volatility.",
          bullets: [
            "Weighting: 75% corporate 30+ night stays, 25% leisure flex",
            "Operating model: single on-site coordinator across both buildings",
            "Revenue uplift vs seller's disclosed model: +18% conservative / +27% base",
          ],
          tags: ["Operator thesis", "Ready for deal desk"],
          layout: "full",
          tone: "default",
        },
        {
          id: "widget-investor-comps",
          kind: "data_grid",
          eyebrow: "Portfolio comps",
          title: "Three comparable Horizon portfolios",
          body: "Used to calibrate yield projections and OpEx assumptions.",
          dataFields: [
            { system: "Comp A", label: "Medellín · Poblado · 9 units", value: "14.2% yr 2 yield" },
            { system: "Comp B", label: "Bogotá · Usaquén · 6 units", value: "12.9% yr 2 yield" },
            { system: "Comp C", label: "Miami · Brickell · 14 units", value: "11.4% yr 2 yield" },
            { system: "Model", label: "Cascade projection", value: "13.6% yr 2 yield · base" },
          ],
          layout: "half",
          tone: "soft",
        },
        {
          id: "widget-investor-proforma",
          kind: "documents",
          eyebrow: "Pro forma package",
          title: "Portfolio pro forma",
          body: "Full 60-month pro forma, downside case, and operating assumptions prepared for Cascade's deal desk.",
          primaryButton: "Open pro forma",
          layout: "half",
          tone: "default",
          documentState: {
            status: "preview_ready",
            displayMode: "slideshow",
            currentFileName: "Cascade Chapinero · pro forma v0.4",
            currentFileFormat: "PDF",
            previewSummary: "60-month pro forma with base, downside, and operator-assumption appendix.",
            updatedAtLabel: "Ready for deal desk review",
            generationTemplate: "investor_pro_forma",
            outputFormat: "PDF",
            contextSelections: ["Seller's disclosed operating data", "Chapinero comps", "Horizon corporate pipeline"],
          },
        },
      ],
      decision: [
        {
          id: "widget-investor-termsheet",
          kind: "documents",
          eyebrow: "Operator term sheet",
          title: "Horizon operating term sheet",
          body: "Proposed operating terms for Cascade's Chapinero portfolio — exclusive management, revenue share, launch and ramp milestones.",
          primaryButton: "Open term sheet",
          secondaryButton: "Download PDF",
          layout: "full",
          tone: "default",
          documentState: {
            status: "approved",
            displayMode: "spotlight",
            currentFileName: "Cascade x Horizon · operating term sheet v2",
            currentFileFormat: "PDF",
            previewSummary: "Approved term sheet — exclusive 5-year operator mandate, 20% of net revenue, shared launch investment.",
            updatedAtLabel: "Approved by Cascade deal desk",
            generationTemplate: "investor_term_sheet",
            outputFormat: "PDF",
            contextSelections: ["Pro forma", "Seller disclosed data", "Horizon operator thesis"],
            thumbnailUrl: "https://picsum.photos/seed/cascade-chapinero-termsheet/960/540",
            previewUrl: "https://picsum.photos/seed/cascade-chapinero-termsheet/1600/900",
          },
        },
        {
          id: "widget-investor-terms",
          kind: "summary",
          eyebrow: "Term sheet summary",
          title: "Commercial shape at a glance",
          body: "Plain-English summary of what the operator agreement commits to.",
          bullets: [
            "Term: 5-year exclusive operator mandate, 24-month mutual out after yr 3",
            "Fee: 20% of net booking revenue; launch cost shared 50/50 up to USD 180k",
            "KPIs: 85% occupancy baseline, USD 115 ADR floor, quarterly review cadence",
            "Exit: assignment right if portfolio trades; operator agreement transfers",
          ],
          layout: "half",
          tone: "default",
        },
        {
          id: "widget-investor-timeline",
          kind: "timeline",
          eyebrow: "From term sheet to live portfolio",
          title: "90-day launch plan",
          body: "How Horizon takes the portfolio from acquisition to operating.",
          bullets: [
            "Days 1–30: asset audit, staff onboarding, insurance and compliance stack",
            "Days 31–60: photography, listing build, corporate pipeline alignment",
            "Days 61–90: staged launch — 4 units, then full 12 — with weekly performance review",
          ],
          layout: "half",
          tone: "soft",
        },
      ],
      delivery: [
        {
          id: "widget-investor-launch",
          kind: "summary",
          eyebrow: "Launch tracker",
          title: "Chapinero portfolio launch",
          body: "Live view of the portfolio's launch progress, unit by unit.",
          bullets: [
            "4 of 12 units live · corporate pilot underway",
            "6 units in photography/staging",
            "2 units pending strata approvals",
          ],
          layout: "full",
          tone: "default",
        },
        {
          id: "widget-investor-performance",
          kind: "data_grid",
          eyebrow: "Performance vs thesis",
          title: "Where the portfolio is tracking",
          body: "Live against the pro forma assumptions.",
          dataFields: [
            { system: "Live", label: "ADR (trailing 30)", value: "USD 122 (+6% vs plan)" },
            { system: "Live", label: "Occupancy", value: "79% (ramp phase)" },
            { system: "Live", label: "Corporate share", value: "68%" },
            { system: "Model", label: "Yr 1 projected yield", value: "13.1% base" },
          ],
          layout: "full",
          tone: "soft",
        },
      ],
    },
  };
}

const PAYLOAD_BUILDERS: Record<Persona, () => PersonaPayload> = {
  corporate: buildCorporatePayload,
  owner: buildOwnerPayload,
  investor: buildInvestorPayload,
};

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const db = createClient<Database>(supabaseUrl!, serviceRoleKey!);
  const payload = PAYLOAD_BUILDERS[args.persona]();

  let tenantQuery = db.from("tenants").select("id, slug, owner_user_id").limit(1);
  if (args.tenantSlug) {
    tenantQuery = db.from("tenants").select("id, slug, owner_user_id").eq("slug", args.tenantSlug).limit(1);
  }
  const { data: tenantRows, error: tenantError } = await tenantQuery;
  if (tenantError || !tenantRows || tenantRows.length === 0) {
    throw new Error(tenantError?.message || "No tenant found. Run the app once to create a workspace first.");
  }
  const tenant = tenantRows[0];
  if (!tenant.owner_user_id) throw new Error(`Tenant ${tenant.slug} has no owner_user_id`);

  const { data: ownerUser, error: ownerError } = await db.auth.admin.getUserById(tenant.owner_user_id);
  if (ownerError || !ownerUser?.user) {
    throw new Error(ownerError?.message || "Tenant owner user not found");
  }

  console.log(`✓ persona=${args.persona} · tenant="${tenant.slug}" · owner=${ownerUser.user.email}`);

  const result = await createLiveDealRoom({
    db,
    supabase: db,
    tenantId: tenant.id,
    actorId: tenant.owner_user_id,
    actorEmail: ownerUser.user.email ?? null,
    name: payload.engagementName,
    description: payload.description,
    ownerName: "Horizon Account Team",
    ownerEmail: ownerUser.user.email ?? null,
    source: `hospitality_${args.persona}_seed`,
    initialPhase: payload.initialPhase,
    value: payload.value,
    currency: "USD",
    theme: "light",
    client: {
      name: payload.clientName,
      type: "organization",
      industry: payload.clientIndustry,
    },
    enforceActiveEngagementLimit: false,
  });

  const engagement = (result as { engagement?: { id: string; slug: string } }).engagement;
  if (!engagement?.id) {
    if ((result as { kind?: string }).kind) {
      throw new Error(`createLiveDealRoom failed: ${(result as { kind: string }).kind}`);
    }
    throw new Error("createLiveDealRoom did not return an engagement");
  }

  console.log(`✓ engagement created: ${engagement.slug} (id: ${engagement.id})`);

  const revenueRoomState = {
    currentStage: payload.currentStage,
    stageConfigs: {
      discovery: { widgets: payload.widgets.discovery },
      recommendation: { widgets: payload.widgets.recommendation },
      decision: { widgets: payload.widgets.decision },
      delivery: { widgets: payload.widgets.delivery },
    },
  };

  const revenueRoomPresentation = {
    stageLabels: payload.stageLabels,
    roomName: payload.roomName,
    stageOverrides: payload.stageOverrides,
  };

  const shareToken = crypto.randomBytes(24).toString("hex");
  const now = new Date().toISOString();
  const portalState = {
    revenueRoom: revenueRoomState,
    revenueRoomPresentation,
    publishedRevenueRoom: revenueRoomState,
    publishedRevenueRoomPresentation: revenueRoomPresentation,
    publishedAt: now,
    publishedBy: {
      id: tenant.owner_user_id,
      email: ownerUser.user.email ?? null,
      name: ownerUser.user.user_metadata?.full_name ?? "Seed script",
    },
  };

  // Resolve hospitality fleet row so fleet_id links the engagement into the dashboard counts.
  // If the fleet doesn't exist (e.g. migration 053 hasn't been applied yet), create it on the fly.
  const fleetSlug = args.persona === "owner" ? "owners" : args.persona === "investor" ? "investors" : "corporate";
  const fleetDefaults: Record<string, { name: string; description: string; sortOrder: number; metadata: Record<string, unknown> }> = {
    corporate: {
      name: "Corporate",
      description: "HR, relocation, and procurement teams placing employees through Horizon.",
      sortOrder: 10,
      metadata: { persona: "corporate", section: "Guests", tagline: "HR & procurement clients placing employees" },
    },
    owners: {
      name: "Owners",
      description: "Property owners evaluating Horizon management for their condo or unit inventory.",
      sortOrder: 20,
      metadata: { persona: "owner", section: "Ownership", tagline: "Property owners considering management" },
    },
    investors: {
      name: "Investors",
      description: "Portfolio investors assessing Horizon as operator for building- or portfolio-level deals.",
      sortOrder: 30,
      metadata: { persona: "investor", section: "Ownership", tagline: "Portfolio-level deals and building operators" },
    },
  };

  let fleetId: string | null = null;
  const { data: existingFleet } = await db
    .from("fleets")
    .select("id")
    .eq("tenant_id", tenant.id)
    .eq("slug", fleetSlug)
    .maybeSingle();

  if (existingFleet?.id) {
    fleetId = existingFleet.id;
  } else {
    const spec = fleetDefaults[fleetSlug];
    if (spec) {
      const { data: inserted, error: insertErr } = await db
        .from("fleets")
        .insert({
          tenant_id: tenant.id,
          slug: fleetSlug,
          name: spec.name,
          description: spec.description,
          category: "custom",
          status: "active",
          is_system: false,
          sort_order: spec.sortOrder,
          metadata: spec.metadata,
          created_by: tenant.owner_user_id,
        })
        .select("id")
        .single();
      if (insertErr) {
        console.warn(`⚠ Couldn't create '${fleetSlug}' fleet: ${insertErr.message}. Apply migration 053_hospitality_fleets.sql to fix.`);
      } else {
        fleetId = inserted?.id ?? null;
        console.log(`✓ '${fleetSlug}' fleet created on the fly`);
      }
    }
  }

  const updatePayload: Record<string, unknown> = {
    portal_state: portalState,
    share_token: shareToken,
    share_token_expires_at: null,
    share_token_revoked_at: null,
    fleet_id: fleetId,
  };

  // Try to set persona column if migration 052 has been applied.
  const { error: personaErr } = await db
    .from("engagements")
    .update({ ...updatePayload, persona: args.persona })
    .eq("id", engagement.id);

  if (personaErr) {
    if (/persona/i.test(personaErr.message) && /column/i.test(personaErr.message)) {
      console.warn("⚠ persona column not found — falling back. Apply supabase/migrations/052_engagement_persona.sql in Supabase SQL editor, then re-seed to tag the engagement.");
      const { error: fallbackErr } = await db.from("engagements").update(updatePayload).eq("id", engagement.id);
      if (fallbackErr) throw new Error(`Fallback portal_state update failed: ${fallbackErr.message}`);
    } else {
      throw new Error(`portal_state update failed: ${personaErr.message}`);
    }
  }

  console.log(`✓ portal_state populated (persona=${args.persona}, 4 stages, ${payload.widgets.discovery.length + payload.widgets.recommendation.length + payload.widgets.decision.length + payload.widgets.delivery.length} widgets)`);
  console.log(`✓ share_token generated${fleetId ? " · linked to " + fleetSlug + " fleet" : ""}`);

  const appOrigin = appUrl.replace(/:\d+$/, ":3000");
  const portalUrl = `http://lvh.me:3000/portal/${engagement.slug}?token=${shareToken}`;
  const editorUrl = `${appOrigin}/dashboard/portal-preview/${engagement.id}?editor=1`;

  console.log("");
  console.log(`=== Horizon · ${args.persona} demo ready ===`);
  console.log(`  Client portal (public):   ${portalUrl}`);
  console.log(`  Builder (authenticated):  ${editorUrl}`);
  console.log("");
}

main().catch((error) => {
  console.error("seed-hospitality-demo: failed");
  console.error(error);
  process.exit(1);
});
