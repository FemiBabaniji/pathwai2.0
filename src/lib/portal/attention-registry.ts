export type PortalAttentionStage = "discovery" | "recommendation" | "decision" | "delivery";
export type PortalAttentionSectionTarget = "Messages" | "Files" | "Forms" | "Contracts" | "Billing";

export type PortalAttentionType =
  | "forms"
  | "messages"
  | "files"
  | "contracts"
  | "billing"
  | "approvals"
  | "meetings"
  | "tasks"
  | "missing_info"
  | "deliverables"
  | "compliance"
  | "onboarding";

export type PortalAttentionCompactRenderer = "list_row";
export type PortalAttentionExpandedRenderer =
  | "forms_panel"
  | "messages_panel"
  | "files_panel"
  | "contracts_panel"
  | "billing_panel"
  | "approvals_panel"
  | "meetings_panel"
  | "tasks_panel"
  | "missing_info_panel"
  | "deliverables_panel"
  | "compliance_panel"
  | "onboarding_panel";

export type PortalAttentionCompactDefinition = {
  renderer: PortalAttentionCompactRenderer;
  iconKey: PortalAttentionType;
  defaultLabel: string;
  defaultCta: string;
  defaultPrimary?: boolean;
  targetSection?: PortalAttentionSectionTarget;
};

export type PortalAttentionExpandedDefinition = {
  renderer: PortalAttentionExpandedRenderer;
  defaultTitle: string;
  defaultBody: string;
  defaultLayout: "full" | "half";
  consumesPortalSpace: true;
};

export type PortalAttentionDefinition = {
  type: PortalAttentionType;
  label: string;
  description: string;
  sourceLabel: string;
  supportedStages: PortalAttentionStage[];
  sortOrder: number;
  compact: PortalAttentionCompactDefinition;
  expanded: PortalAttentionExpandedDefinition;
};

export const portalAttentionRegistryTypes = [
  "forms",
  "messages",
  "files",
  "contracts",
  "billing",
  "approvals",
  "meetings",
  "tasks",
  "missing_info",
  "deliverables",
  "compliance",
  "onboarding",
] as const satisfies readonly PortalAttentionType[];

export const PORTAL_ATTENTION_REGISTRY = {
  forms: {
    type: "forms",
    label: "Forms",
    description: "Structured forms that require client completion, confirmation, or review.",
    sourceLabel: "Client-facing forms and structured intake responses",
    supportedStages: ["discovery", "recommendation", "decision", "delivery"],
    sortOrder: 10,
    compact: {
      renderer: "list_row",
      iconKey: "forms",
      defaultLabel: "Forms",
      defaultCta: "Open forms",
      defaultPrimary: true,
      targetSection: "Forms",
    },
    expanded: {
      renderer: "forms_panel",
      defaultTitle: "Forms that need your input",
      defaultBody: "Review required forms, complete missing answers, and keep the room moving.",
      defaultLayout: "full",
      consumesPortalSpace: true,
    },
  },
  messages: {
    type: "messages",
    label: "Messages",
    description: "Client-visible conversation items that need reading or a reply.",
    sourceLabel: "Room communication threads and unread client-visible messages",
    supportedStages: ["discovery", "recommendation", "decision", "delivery"],
    sortOrder: 20,
    compact: {
      renderer: "list_row",
      iconKey: "messages",
      defaultLabel: "Messages",
      defaultCta: "Open messages",
      targetSection: "Messages",
    },
    expanded: {
      renderer: "messages_panel",
      defaultTitle: "Messages that need attention",
      defaultBody: "Surface unread questions, reply-needed threads, and the latest client-visible conversation context.",
      defaultLayout: "full",
      consumesPortalSpace: true,
    },
  },
  files: {
    type: "files",
    label: "Files",
    description: "Shared materials that require review, upload, or acknowledgement.",
    sourceLabel: "Client-visible uploads, deliverables, and supporting materials",
    supportedStages: ["discovery", "recommendation", "decision", "delivery"],
    sortOrder: 30,
    compact: {
      renderer: "list_row",
      iconKey: "files",
      defaultLabel: "Files",
      defaultCta: "Open files",
      targetSection: "Files",
    },
    expanded: {
      renderer: "files_panel",
      defaultTitle: "Files that need review",
      defaultBody: "Show newly shared files, required uploads, and the materials the client should review next.",
      defaultLayout: "full",
      consumesPortalSpace: true,
    },
  },
  contracts: {
    type: "contracts",
    label: "Contracts",
    description: "Agreements that are ready for review, signature, or countersignature.",
    sourceLabel: "Contract lifecycle, signature state, and approval workflow",
    supportedStages: ["recommendation", "decision", "delivery"],
    sortOrder: 40,
    compact: {
      renderer: "list_row",
      iconKey: "contracts",
      defaultLabel: "Contracts",
      defaultCta: "Open contracts",
      targetSection: "Contracts",
    },
    expanded: {
      renderer: "contracts_panel",
      defaultTitle: "Contracts waiting on review or signature",
      defaultBody: "Keep agreement review, signature status, and contract readiness visible in one portal section.",
      defaultLayout: "full",
      consumesPortalSpace: true,
    },
  },
  billing: {
    type: "billing",
    label: "Billing",
    description: "Commercial items such as invoices, payment requests, or receipts.",
    sourceLabel: "Invoice, payment, and billing events tied to the engagement",
    supportedStages: ["decision", "delivery"],
    sortOrder: 50,
    compact: {
      renderer: "list_row",
      iconKey: "billing",
      defaultLabel: "Billing",
      defaultCta: "Open billing",
      defaultPrimary: true,
      targetSection: "Billing",
    },
    expanded: {
      renderer: "billing_panel",
      defaultTitle: "Billing items that need action",
      defaultBody: "Surface invoices, payment issues, receipts, and any billing step blocking the engagement.",
      defaultLayout: "full",
      consumesPortalSpace: true,
    },
  },
  approvals: {
    type: "approvals",
    label: "Approvals",
    description: "Recommendation, scope, or plan approvals awaiting client confirmation.",
    sourceLabel: "Approval checkpoints and recommendation decisions",
    supportedStages: ["recommendation", "decision"],
    sortOrder: 60,
    compact: {
      renderer: "list_row",
      iconKey: "approvals",
      defaultLabel: "Approvals",
      defaultCta: "Review approval",
      defaultPrimary: true,
    },
    expanded: {
      renderer: "approvals_panel",
      defaultTitle: "Approvals waiting on the client",
      defaultBody: "Make proposal approval, scope confirmation, and recommendation acceptance visible as a first-class portal module.",
      defaultLayout: "full",
      consumesPortalSpace: true,
    },
  },
  meetings: {
    type: "meetings",
    label: "Meetings",
    description: "Calls, checkpoints, or kickoff sessions that need booking or confirmation.",
    sourceLabel: "Meeting scheduling, confirmations, and review checkpoints",
    supportedStages: ["discovery", "recommendation", "delivery"],
    sortOrder: 70,
    compact: {
      renderer: "list_row",
      iconKey: "meetings",
      defaultLabel: "Meetings",
      defaultCta: "View meeting",
    },
    expanded: {
      renderer: "meetings_panel",
      defaultTitle: "Meetings and checkpoints",
      defaultBody: "Show upcoming reviews, booking actions, and schedule changes that need client attention.",
      defaultLayout: "half",
      consumesPortalSpace: true,
    },
  },
  tasks: {
    type: "tasks",
    label: "Tasks",
    description: "General client tasks not already represented by forms, files, or approvals.",
    sourceLabel: "Client task list and pending follow-up actions",
    supportedStages: ["discovery", "recommendation", "decision", "delivery"],
    sortOrder: 80,
    compact: {
      renderer: "list_row",
      iconKey: "tasks",
      defaultLabel: "Tasks",
      defaultCta: "Open tasks",
      defaultPrimary: true,
    },
    expanded: {
      renderer: "tasks_panel",
      defaultTitle: "Tasks waiting on the client",
      defaultBody: "Show actionable follow-up items that do not naturally belong to forms, files, or billing.",
      defaultLayout: "full",
      consumesPortalSpace: true,
    },
  },
  missing_info: {
    type: "missing_info",
    label: "Missing info",
    description: "Requested details or artifacts that are still blocking progress.",
    sourceLabel: "Open requests for client context, uploads, or clarification",
    supportedStages: ["discovery", "recommendation", "delivery"],
    sortOrder: 90,
    compact: {
      renderer: "list_row",
      iconKey: "missing_info",
      defaultLabel: "Missing info",
      defaultCta: "Review requests",
    },
    expanded: {
      renderer: "missing_info_panel",
      defaultTitle: "Information still needed",
      defaultBody: "Collect the exact details, uploads, and clarifications still blocking the next room step.",
      defaultLayout: "full",
      consumesPortalSpace: true,
    },
  },
  deliverables: {
    type: "deliverables",
    label: "Deliverables",
    description: "Drafts, revisions, or final outputs that need review or acknowledgement.",
    sourceLabel: "Draft and final deliverables shared in the portal",
    supportedStages: ["recommendation", "delivery"],
    sortOrder: 100,
    compact: {
      renderer: "list_row",
      iconKey: "deliverables",
      defaultLabel: "Deliverables",
      defaultCta: "Open deliverables",
    },
    expanded: {
      renderer: "deliverables_panel",
      defaultTitle: "Deliverables ready for review",
      defaultBody: "Promote reviewable outputs into their own expanded portal surface when they become the main client task.",
      defaultLayout: "full",
      consumesPortalSpace: true,
    },
  },
  compliance: {
    type: "compliance",
    label: "Compliance",
    description: "Verification or regulated workflow items such as policy acknowledgement or KYC.",
    sourceLabel: "Compliance checks, verification steps, and policy acknowledgements",
    supportedStages: ["decision", "delivery"],
    sortOrder: 110,
    compact: {
      renderer: "list_row",
      iconKey: "compliance",
      defaultLabel: "Compliance",
      defaultCta: "Review compliance",
    },
    expanded: {
      renderer: "compliance_panel",
      defaultTitle: "Compliance items requiring action",
      defaultBody: "Keep regulated verification steps and acknowledgement tasks visible without mixing them into the main content widgets.",
      defaultLayout: "half",
      consumesPortalSpace: true,
    },
  },
  onboarding: {
    type: "onboarding",
    label: "Onboarding",
    description: "Kickoff and setup actions required to start the active engagement cleanly.",
    sourceLabel: "Kickoff checklists, setup tasks, and onboarding confirmations",
    supportedStages: ["decision", "delivery"],
    sortOrder: 120,
    compact: {
      renderer: "list_row",
      iconKey: "onboarding",
      defaultLabel: "Onboarding",
      defaultCta: "Start onboarding",
      defaultPrimary: true,
    },
    expanded: {
      renderer: "onboarding_panel",
      defaultTitle: "Onboarding tasks to start the work",
      defaultBody: "Use a larger portal panel when kickoff and setup become the main client-facing workflow.",
      defaultLayout: "full",
      consumesPortalSpace: true,
    },
  },
} satisfies Record<PortalAttentionType, PortalAttentionDefinition>;

export function isPortalAttentionType(value: unknown): value is PortalAttentionType {
  return typeof value === "string" && portalAttentionRegistryTypes.includes(value as PortalAttentionType);
}

export function getPortalAttentionDefinition(type: PortalAttentionType) {
  return PORTAL_ATTENTION_REGISTRY[type];
}

export function listPortalAttentionDefinitions() {
  return portalAttentionRegistryTypes
    .map((type) => PORTAL_ATTENTION_REGISTRY[type])
    .sort((left, right) => left.sortOrder - right.sortOrder);
}

