import type { BillingStatus } from "@/lib/billing/stripe";

export type WorkspacePortalTemplate =
  | "client_delivery"
  | "advisory"
  | "onboarding"
  | "board_reporting"
  | "investor_update"
  | "project_delivery";

export type WorkspacePortalBlueprint = {
  template: WorkspacePortalTemplate;
  brandName: string;
  accentColor: string;
  headline: string;
  intro: string;
  bookingEmbedUrl: string;
  sections: string[];
};

export const DEFAULT_WORKSPACE_PORTAL_BLUEPRINT: WorkspacePortalBlueprint = {
  template: "client_delivery",
  brandName: "",
  accentColor: "#111111",
  headline: "A current client portal built from reviewed work.",
  intro: "Each engagement inherits a structured client portal that can be adapted once the work is paid and active.",
  bookingEmbedUrl: "",
  sections: ["Overview", "Progress", "Decisions", "Next steps", "Documents"],
};

const VALID_TEMPLATES = new Set<WorkspacePortalTemplate>([
  "client_delivery",
  "advisory",
  "onboarding",
  "board_reporting",
  "investor_update",
  "project_delivery",
]);

function isTemplate(value: unknown): value is WorkspacePortalTemplate {
  return typeof value === "string" && VALID_TEMPLATES.has(value as WorkspacePortalTemplate);
}

function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#(?:[0-9a-fA-F]{6})$/.test(value);
}

function normalizeBookingEmbedUrl(value: unknown) {
  if (typeof value !== "string") {
    return DEFAULT_WORKSPACE_PORTAL_BLUEPRINT.bookingEmbedUrl;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return DEFAULT_WORKSPACE_PORTAL_BLUEPRINT.bookingEmbedUrl;
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol === "https:") {
      return url.toString().slice(0, 400);
    }
    if (url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1")) {
      return url.toString().slice(0, 400);
    }
  } catch {
    return DEFAULT_WORKSPACE_PORTAL_BLUEPRINT.bookingEmbedUrl;
  }

  return DEFAULT_WORKSPACE_PORTAL_BLUEPRINT.bookingEmbedUrl;
}

function normalizeSections(value: unknown) {
  if (!Array.isArray(value)) {
    return DEFAULT_WORKSPACE_PORTAL_BLUEPRINT.sections;
  }

  const sections = value
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter((entry, index, arr) => entry.length > 0 && arr.indexOf(entry) === index)
    .slice(0, 8);

  return sections.length > 0 ? sections : DEFAULT_WORKSPACE_PORTAL_BLUEPRINT.sections;
}

export function normalizeWorkspacePortalBlueprint(value: unknown): WorkspacePortalBlueprint {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return DEFAULT_WORKSPACE_PORTAL_BLUEPRINT;
  }

  const candidate = value as Partial<WorkspacePortalBlueprint>;

  return {
    template: isTemplate(candidate.template) ? candidate.template : DEFAULT_WORKSPACE_PORTAL_BLUEPRINT.template,
    brandName: typeof candidate.brandName === "string" ? candidate.brandName.trim().slice(0, 80) : DEFAULT_WORKSPACE_PORTAL_BLUEPRINT.brandName,
    accentColor: isHexColor(candidate.accentColor) ? candidate.accentColor : DEFAULT_WORKSPACE_PORTAL_BLUEPRINT.accentColor,
    headline: typeof candidate.headline === "string" && candidate.headline.trim().length > 0
      ? candidate.headline.trim().slice(0, 160)
      : DEFAULT_WORKSPACE_PORTAL_BLUEPRINT.headline,
    intro: typeof candidate.intro === "string" && candidate.intro.trim().length > 0
      ? candidate.intro.trim().slice(0, 280)
      : DEFAULT_WORKSPACE_PORTAL_BLUEPRINT.intro,
    bookingEmbedUrl: normalizeBookingEmbedUrl(candidate.bookingEmbedUrl),
    sections: normalizeSections(candidate.sections),
  };
}

export function canProvisionCustomPortal(billingStatus?: BillingStatus | null) {
  return billingStatus === "active" || billingStatus === "trialing";
}

export function formatPortalTemplateLabel(template: WorkspacePortalTemplate) {
  switch (template) {
    case "client_delivery":
      return "Client delivery portal";
    case "advisory":
      return "Advisory portal";
    case "onboarding":
      return "Onboarding portal";
    case "board_reporting":
      return "Board reporting portal";
    case "investor_update":
      return "Investor update portal";
    case "project_delivery":
      return "Project delivery portal";
  }
}
