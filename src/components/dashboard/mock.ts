import "client-only";
import type { WorkspaceUpdateFeed } from "@/types/create-workspace";
import type {
  ClientPortalWidget,
  ClientPortalWidgetPayload,
  Engagement,
  PortalDocumentRender,
  PortalStage,
  PreviewRoom,
  SectionAIGenerationDefinition,
  ServiceType,
  WorkspaceSectionType,
} from "@/lib/dashboard/mock-shared";

export {
  STAGE_DEFINITIONS,
  STAGE_WORKSPACE_DEFINITIONS,
  WIDGET_SECTION_MAP,
  buildPortalWidgets,
  getStageDefinition,
  getStageWorkspaceDefinition,
  isWidgetAllowedInStage,
  portalStages,
  stageTransitionConfig,
  stageWidgetPresets,
} from "@/lib/dashboard/mock-shared";

export type {
  ClientPortalWidget,
  ClientPortalWidgetPayload,
  ClientPortalWidgetType,
  Engagement,
  EngagementStatus,
  EvidenceItem,
  EvidenceState,
  PortalDocumentKind,
  PortalDocumentRender,
  PortalStage,
  PreviewRoom,
  SectionAIGenerationDefinition,
  ServiceType,
  StageDefinition,
  StageWorkspaceDefinition,
  WidgetMode,
  WidgetPlacement,
  WorkspaceSectionDefinition,
  WorkspaceSectionType,
} from "@/lib/dashboard/mock-shared";

export const SECTION_AI_GENERATION_CONTRACT: Partial<Record<WorkspaceSectionType, SectionAIGenerationDefinition>> = {
  overview: {
    label: "Overview draft",
    objective: "Summarize the current room state and orient the buyer quickly.",
    outputs: ["headline", "summary", "room framing"],
  },
  mutual_action_plan: {
    label: "Action plan draft",
    objective: "Turn current stage context into shared next steps with clear ownership and momentum.",
    outputs: ["tasks", "owners", "due framing"],
  },
  recommended_plan: {
    label: "Recommended plan draft",
    objective: "Explain the recommendation, priorities, and rationale in buyer-friendly language.",
    outputs: ["recommendation summary", "priorities", "rationale"],
  },
  proof: {
    label: "Proof pack draft",
    objective: "Surface the strongest supporting references and explain why they matter.",
    outputs: ["proof summary", "reference framing", "supporting assets"],
  },
  pricing: {
    label: "Pricing draft",
    objective: "Frame commercial terms and approval steps clearly without sounding administrative.",
    outputs: ["commercial summary", "approval framing", "next action"],
  },
};

export function buildDocumentRendererPayload(engagement: Engagement): { headline: string; body: string; meta: string[]; documentRenders: PortalDocumentRender[] } {
  const stage = engagement.portalStage;

  if (stage === "payment_pending") {
    return {
      headline: "Generate client-ready documents from this portal context",
      body: "The renderer stays inside approved templates and uses reviewed portal context, payment state, and proposal details to prepare the next document without drifting off-template.",
      meta: ["Template-bound renderer", "Context-aware", "Audit-friendly output"],
      documentRenders: [
        {
          id: `${engagement.id}-contract`,
          kind: "contract",
          title: "Engagement agreement",
          template: "MSA + scope schedule",
          status: engagement.paymentState === "paid" ? "Ready for countersign" : "Ready for signature",
          summary: "Autofills client name, commercial terms, approved scope, and signature steps from the current portal state.",
          actionLabel: "Render contract",
        },
        {
          id: `${engagement.id}-google-doc-onboarding`,
          kind: "google_doc",
          title: "Onboarding brief",
          template: "Client onboarding doc",
          status: "Queued after signature",
          summary: "Packages kickoff expectations, first milestones, and stakeholder requests into a client-facing onboarding document.",
          actionLabel: "Prepare Google Doc",
        },
      ],
    };
  }

  if (stage === "proposal") {
    return {
      headline: "Turn reviewed discovery context into proposal documents",
      body: "This widget recommends the next document format based on the current portal stage and only uses approved proposal and discovery context.",
      meta: ["Proposal stage", "Uses reviewed discovery truth", "Ready to export"],
      documentRenders: [
        {
          id: `${engagement.id}-proposal-deck`,
          kind: "ppt",
          title: "Proposal deck",
          template: "Advisory pitch deck",
          status: "Ready to build",
          summary: "Builds a PPT from discovery summary, priorities, and proposal framing already visible in the portal.",
          actionLabel: "Render PPT",
        },
        {
          id: `${engagement.id}-proposal-doc`,
          kind: "google_doc",
          title: "Proposal narrative",
          template: "Google Doc proposal",
          status: "Draft available",
          summary: "Creates a structured written proposal with approved scope, rationale, and next steps.",
          actionLabel: "Render Google Doc",
        },
      ],
    };
  }

  if (stage === "active_plan" || stage === "ongoing_review") {
    return {
      headline: "Generate live client documents from approved delivery context",
      body: "As the portal updates, the renderer can regenerate presentation, reporting, and handoff documents from current approved progress and communication context.",
      meta: ["Active delivery", "Regenerates from reviewed updates", "Multi-format output"],
      documentRenders: [
        {
          id: `${engagement.id}-status-deck`,
          kind: "ppt",
          title: "Status update deck",
          template: "Client review slides",
          status: "Synced to current progress",
          summary: "Builds a presentation from planning progress, current priorities, and surfaced decisions.",
          actionLabel: "Render PPT",
        },
        {
          id: `${engagement.id}-review-doc`,
          kind: "google_doc",
          title: "Review summary",
          template: "Quarterly review doc",
          status: "Ready to regenerate",
          summary: "Generates a Google Doc review summary from current updates, recommendations, and communication digest.",
          actionLabel: "Render Google Doc",
        },
      ],
    };
  }

  return {
    headline: "Context-aware document renderer",
    body: "As soon as reviewed context is available, this widget can prepare the right client document inside the selected template boundaries.",
    meta: ["Specialized widget", "Template-bound output", "Stage aware"],
    documentRenders: [
      {
        id: `${engagement.id}-discovery-brief`,
        kind: "google_doc",
        title: "Discovery brief",
        template: "Intake to discovery summary",
        status: "Waiting on more approved context",
        summary: "Will turn intake and discovery context into a structured document once enough reviewed context is available.",
        actionLabel: "Prepare doc",
      },
    ],
  };
}

export const stageTriggerConfig: Record<
  PortalStage,
  Array<{
    id: string;
    label: string;
    description: string;
    nextStage?: PortalStage;
    paymentState?: Engagement["paymentState"];
  }>
> = {
  intake: [
    {
      id: "crm_lead_created",
      label: "CRM lead created",
      description: "Creates the portal shell and confirms inquiry receipt.",
    },
    {
      id: "discovery_meeting_booked",
      label: "Discovery meeting booked",
      description: "Moves the portal into Discovery once booking is confirmed.",
      nextStage: "discovery",
    },
  ],
  discovery: [
    {
      id: "meeting_summary_approved",
      label: "Meeting summary approved",
      description: "Refreshes discovery-facing widgets from the approved meeting summary.",
    },
    {
      id: "proposal_issued",
      label: "Proposal issued",
      description: "Moves the portal into Proposal with commercial framing.",
      nextStage: "proposal",
    },
  ],
  proposal: [
    {
      id: "proposal_sent",
      label: "Proposal sent",
      description: "Prepares the portal for payment follow-up.",
      nextStage: "payment_pending",
      paymentState: "pending",
    },
  ],
  payment_pending: [
    {
      id: "payment_received",
      label: "Payment received",
      description: "Transitions into the active planning portal and reveals post-payment resources.",
      nextStage: "active_plan",
      paymentState: "paid",
    },
  ],
  active_plan: [
    {
      id: "followup_meeting_approved",
      label: "Follow-up meeting approved",
      description: "Refreshes planning progress, communication, and next-step widgets.",
    },
    {
      id: "move_to_ongoing_review",
      label: "Move to ongoing review",
      description: "Transitions the portal into continuity mode.",
      nextStage: "ongoing_review",
    },
  ],
  ongoing_review: [
    {
      id: "review_summary_approved",
      label: "Review summary approved",
      description: "Refreshes the continuity portal with the latest review digest.",
    },
  ],
};

export const serviceOrder: Array<ServiceType | "All"> = [
  "All",
  "Client Delivery",
  "Fundraising",
  "Advisory",
  "Reporting",
];

export const engagements: Engagement[] = [
  {
    id: "acme-onboarding",
    title: "Acme onboarding refresh",
    client: "Acme Health",
    service: "Client Delivery",
    advisor: "Maya Patel",
    intakeSummary: "Inquiry received for succession-planning support focused on family governance and ownership transition.",
    narrative: "Client room aligned to latest decisions and weekly summary is ready for review.",
    status: "Live",
    updated: "Updated 2h ago",
    portalStage: "discovery",
    paymentState: "not_requested",
    renderPills: ["Room", "Summary", "Memo"],
    latestChanges: [
      "Weekly summary regenerated from the latest meeting notes.",
      "Decision memo reflects the approved onboarding sequence.",
      "Portal view now shows updated owner assignments.",
    ],
    reviewState: "1 summary pending review",
    publishState: "Room is live",
    evidenceItems: [
      { id: "acme-e1", sourceType: "meeting", label: "Steering review · 14:32", excerpt: "Client confirmed the onboarding sequence and approved the revised owner model.", state: "reviewed", linkedTo: "Decision memo", createdAt: "2026-03-20T14:32:00.000Z" },
      { id: "acme-e2", sourceType: "email", label: "Client reply · launch dependencies", excerpt: "Asked that legal intake appear before implementation planning in the visible summary.", state: "linked", linkedTo: "Weekly summary", createdAt: "2026-03-20T12:05:00.000Z" },
      { id: "acme-e3", sourceType: "document", label: "Implementation notes", excerpt: "Internal prep notes clarified the dependencies between stakeholder approvals and kickoff timing.", state: "new", linkedTo: "Not yet linked", createdAt: "2026-03-20T09:12:00.000Z" },
    ],
  },
  {
    id: "northstar-fundraise",
    title: "Northstar fundraise",
    client: "Northstar Capital",
    service: "Fundraising",
    advisor: "Daniel Reed",
    intakeSummary: "Prospective client exploring transition planning for a founder-led business with investor considerations.",
    narrative: "Series A narrative refining with investor room live and deck notes tightened.",
    status: "Review needed",
    updated: "Updated yesterday",
    portalStage: "proposal",
    paymentState: "pending",
    renderPills: ["Deck", "Memo", "Portal"],
    latestChanges: [
      "Deck preview updated with a tighter market narrative.",
      "Investor memo has one unresolved diligence note.",
      "Portal timeline reflects the next founder review window.",
    ],
    reviewState: "Memo pending review",
    publishState: "Investor room is live",
    evidenceItems: [
      { id: "northstar-e1", sourceType: "document", label: "Narrative draft", excerpt: "Deck opening now leads with category timing and margin quality instead of TAM.", state: "reviewed", linkedTo: "Deck", createdAt: "2026-03-19T15:42:00.000Z" },
      { id: "northstar-e2", sourceType: "meeting", label: "Founder review", excerpt: "Founder requested stronger proof around market timing and customer pull.", state: "linked", linkedTo: "Investor memo", createdAt: "2026-03-19T12:20:00.000Z" },
      { id: "northstar-e3", sourceType: "email", label: "Investor follow-up", excerpt: "Asked for a tighter articulation of the diligence process and data room readiness.", state: "new", linkedTo: "Not yet linked", createdAt: "2026-03-19T10:15:00.000Z" },
    ],
  },
  {
    id: "luma-board",
    title: "Luma board advisory",
    client: "Luma Labs",
    service: "Advisory",
    advisor: "Aisha Coleman",
    intakeSummary: "Board-led succession planning engagement focused on planning continuity and leadership transition timing.",
    narrative: "Board memo pending review after the latest sequencing decision changed the recommendation.",
    status: "Review needed",
    updated: "Updated 4h ago",
    portalStage: "active_plan",
    paymentState: "paid",
    renderPills: ["Summary", "Memo", "Room"],
    latestChanges: [
      "Summary copy reflects revised milestone sequencing.",
      "Memo annotation added for commercial risk.",
      "Review is waiting on partner approval.",
    ],
    reviewState: "Memo awaiting sign-off",
    publishState: "Summary ready after approval",
    evidenceItems: [
      { id: "luma-e1", sourceType: "meeting", label: "Board prep call", excerpt: "Sequencing recommendation changed after the operating lead highlighted staffing constraints.", state: "reviewed", linkedTo: "Board memo", createdAt: "2026-03-20T11:10:00.000Z" },
      { id: "luma-e2", sourceType: "email", label: "Partner annotation", excerpt: "Requested commercial risk framing before the summary goes client-visible.", state: "linked", linkedTo: "Summary", createdAt: "2026-03-20T10:20:00.000Z" },
      { id: "luma-e3", sourceType: "document", label: "Workstream notes", excerpt: "Internal notes capture the revised delivery sequence and unresolved staffing assumption.", state: "new", linkedTo: "Not yet linked", createdAt: "2026-03-20T08:45:00.000Z" },
    ],
  },
];

export function buildRooms(engagement: Engagement): PreviewRoom[] {
  return [
    {
      key: "overview",
      label: "Overview",
      visibility: "client_visible",
      blocks: [{ id: `${engagement.id}-overview`, title: engagement.title, previewText: engagement.narrative, featured: true }],
    },
    {
      key: "decisions",
      label: "Decisions",
      visibility: "client_visible",
      blocks: engagement.latestChanges.slice(0, 2).map((change, index) => ({
        id: `${engagement.id}-decision-${index}`,
        title: `Decision ${index + 1}`,
        previewText: change,
        featured: true,
      })),
    },
    {
      key: "next_steps",
      label: "Next steps",
      visibility: "client_visible",
      blocks: [{ id: `${engagement.id}-next-1`, title: engagement.reviewState, previewText: engagement.publishState, featured: true }],
    },
  ];
}

export function buildFeed(engagement: Engagement): WorkspaceUpdateFeed {
  const outputs: WorkspaceUpdateFeed["outputs"] = [
    {
      key: "client_room",
      label: "Client room",
      intent: "client_portal",
      description: "Client-facing room view.",
      status: engagement.status === "Published" ? "live" : engagement.status === "Draft" ? "draft" : "needs_review",
      renderId: null,
      shareToken: null,
      sharedAt: null,
      staleSince: null,
      changedBlockCount: engagement.latestChanges.length,
      pendingCandidateCount: engagement.evidenceItems.filter((item) => item.state === "new").length,
      clientVisibleCount: engagement.renderPills.length,
    },
  ];

  return {
    summary: {
      pendingCandidates: engagement.evidenceItems.filter((item) => item.state === "new").length,
      readyOutputs: 1,
      publishedOutputs: engagement.status === "Published" ? 1 : 0,
      clientVisibleBlocks: engagement.renderPills.length,
    },
    candidates: [],
    recentTruth: [],
    outputs,
    publishHistory: [],
  };
}

export function deriveTruthRefresh(
  engagement: Engagement,
  widget: ClientPortalWidget,
): ClientPortalWidgetPayload {
  switch (widget.type) {
    case "welcome":
      return {
        headline: `Hello, I'm ${engagement.advisor}`,
        body: `I’m your succession planning advisor. I’ll use this portal to keep your latest progress, planning materials, and next actions organized in one place. Most recent update: ${engagement.latestChanges[0]}`,
        meta: [`Prepared for ${engagement.client}`, "Usually replies within 1 business day"],
        items: ["Review current progress", "Track next actions", "Use planning resources"],
        contact: {
          name: engagement.advisor,
          role: "Succession planning advisor",
          email: "maya@artefact.so",
        },
      };
    case "intake_snapshot":
      return {
        headline: "Family-owned business seeking succession planning support",
        meta: ["Intake refreshed", "Discovery call to be scheduled"],
        items: [
          "Service interest: Succession planning",
          "Primary concern: Ownership transition",
          "Context: Family governance complexity",
          "Source: Intake form and qualification notes",
          "Next: Book discovery call",
        ],
        body: "The client reached out for succession planning support focused on family governance and ownership transition. Intake details have been refreshed from the latest approved qualification context.",
      };
    case "discovery_summary":
      return {
        headline: "What we heard in discovery",
        items: engagement.latestChanges.map((change, index) => `Insight ${index + 1}: ${change}`),
        body: "Discovery summary updated from the latest reviewed meeting inputs.",
      };
    case "priorities":
      return {
        items: engagement.latestChanges.map((change, index) => `Priority ${index + 1}: ${change}`),
      };
    case "proposal_summary":
      return {
        headline: "Recommended planning path",
        body: "Proposal framing updated from reviewed discovery truth and current planning priorities.",
        meta: ["Succession planning package", "Advisory-led process", "Start immediately after payment"],
        items: [
          "Recommended advisory path",
          "Expected planning scope",
          "Onboarding after approval",
        ],
      };
    case "payment_status":
      return {
        headline: engagement.paymentState === "paid" ? "Payment received" : engagement.paymentState === "pending" ? "Payment pending" : "Payment not requested",
        meta: ["$7,500 fixed engagement fee", "Secure checkout", "Invoice ref: SP-2048"],
        body: engagement.paymentState === "paid"
          ? "Payment received. Active planning materials can now be revealed."
          : "Payment state updated from the commercial system.",
      };
    case "agreement_signature":
      return {
        headline: "Review and sign engagement agreement",
        body: "Agreement workflow refreshed from the latest commercial and document state.",
        items: [
          "Master service agreement ready for signature",
          "Scope and fee schedule attached",
          "Audit trail enabled for every review and signature step",
        ],
        meta: ["White-label signing", "Audit trail", "Mobile-friendly review"],
      };
    case "progress_status":
      return {
        headline: "Planning progress",
        items: [
          "Current planning work is underway",
          "Recent updates have been incorporated",
          "Key planning materials are being organized",
        ],
        body: "Progress is refreshed from approved planning updates and current engagement activity.",
      };
    case "next_steps":
      return {
        headline: "What to do next",
        items: [
          "Review the latest planning priorities",
          `Review the latest update from ${engagement.evidenceItems[0]?.label ?? "recent activity"}`,
          "Prepare for the next advisor follow-up",
        ],
        meta: ["Current actions", "Updated as the engagement progresses"],
      };
    case "communication_summary":
      return {
        items: engagement.evidenceItems.map((item) => `${item.label}: ${item.excerpt}`),
        body: "Communication summary refreshed from reviewed emails, meetings, and follow-ups.",
      };
    case "documents":
      return {
        documents: engagement.renderPills.map((pill, index) => ({
          label: `${pill} ${index + 1}`,
          status: index === 0 ? "Current" : "Draft ready",
          kind: index === 0 ? "document" : "slides",
          url: "#",
        })),
      };
    case "document_gallery":
      return {
        headline: "Shared documents and slides",
        body: "Docs and slide decks refreshed from the latest approved engagement outputs.",
        documents: [
          {
            label: `${engagement.client} planning memo`,
            status: "Current",
            kind: "document",
            url: "#",
          },
          {
            label: `${engagement.client} status deck`,
            status: "Slides ready",
            kind: "slides",
            url: "#",
          },
        ],
      };
    case "resource_library":
      return widget.draftPayload;
    case "contact":
      return widget.draftPayload;
    case "site_preview":
      return {
        headline: "Relevant links",
        body: "Live pages refreshed from the latest approved engagement context.",
        sites: [
          {
            label: `${engagement.client} workspace`,
            url: "https://example.com/workspace",
            summary: "Primary live workspace and shared operating view.",
          },
          {
            label: `${engagement.client} review portal`,
            url: "https://example.com/review-portal",
            summary: "Client-facing review surface with current materials and updates.",
          },
        ],
      };
  }
}
