import type {
  AcceleratorPortfolioFieldType,
  AcceleratorPortfolioFounderInputKind,
  AcceleratorPortfolioModuleBindingValidation,
} from "./types";

type AcceleratorPortfolioFieldMetadata = {
  description: string;
  inputKind: AcceleratorPortfolioFounderInputKind;
  label: string;
  validation: AcceleratorPortfolioModuleBindingValidation;
  valueType: AcceleratorPortfolioFieldType;
};

const FIELD_METADATA: Record<string, AcceleratorPortfolioFieldMetadata> = {
  "dataPacket:documents.deck": {
    label: "Pitch deck",
    description: "Upload or link the latest deck the operator should use for this founder.",
    inputKind: "upload",
    valueType: "file",
    validation: { required: false },
  },
  "dataPacket:documents.resources": {
    label: "Supporting resources",
    description: "Share additional founder-facing files, links, or public assets.",
    inputKind: "upload",
    valueType: "file",
    validation: { required: false },
  },
  "dataPacket:founder.bio": {
    label: "Founder bio",
    description: "Explain the founder story, credibility, and operator context in a short paragraph.",
    inputKind: "textarea",
    valueType: "long_text",
    validation: { required: false },
  },
  "dataPacket:founder.email": {
    label: "Founder email",
    description: "Provide the best email for warm intros and operator follow-up.",
    inputKind: "email",
    valueType: "email",
    validation: { format: "email", required: false },
  },
  "dataPacket:founder.imageUrl": {
    label: "Founder image",
    description: "Add a profile image the program can safely publish.",
    inputKind: "image",
    valueType: "image",
    validation: { format: "image_url", required: false },
  },
  "dataPacket:founder.link": {
    label: "Primary founder link",
    description: "Share the best public profile or landing page for this founder.",
    inputKind: "url",
    valueType: "url",
    validation: { format: "url", required: false },
  },
  "dataPacket:founder.location": {
    label: "Founder location",
    description: "Tell operators where the founder is based right now.",
    inputKind: "text",
    valueType: "short_text",
    validation: { required: false },
  },
  "dataPacket:founder.name": {
    label: "Founder name",
    description: "Tell the operator who this founder is.",
    inputKind: "text",
    valueType: "short_text",
    validation: { required: true },
  },
  "dataPacket:founder.phone": {
    label: "Founder phone",
    description: "Share a direct phone number only if the founder wants it used for outreach.",
    inputKind: "phone",
    valueType: "phone",
    validation: { format: "phone", required: false },
  },
  "dataPacket:founder.role": {
    label: "Founder role",
    description: "State the founder's current role inside the company.",
    inputKind: "text",
    valueType: "short_text",
    validation: { required: true },
  },
  "dataPacket:networking.growthAreas": {
    label: "Growth areas",
    description: "Call out where the founder wants to level up next.",
    inputKind: "list",
    valueType: "string_list",
    validation: { minItems: 1, required: false },
  },
  "dataPacket:networking.openTo": {
    label: "Open to",
    description: "List the introductions, collaborators, or support categories the founder wants.",
    inputKind: "list",
    valueType: "string_list",
    validation: { minItems: 1, required: false },
  },
  "dataPacket:networking.strengths": {
    label: "Founder strengths",
    description: "List the strengths the founder wants the program to amplify.",
    inputKind: "list",
    valueType: "string_list",
    validation: { minItems: 1, required: false },
  },
  "dataPacket:pitch.summary": {
    label: "Pitch summary",
    description: "Write the short company story investors and operators should repeat back.",
    inputKind: "textarea",
    valueType: "long_text",
    validation: { required: false },
  },
  "dataPacket:program.goals": {
    label: "Program goals",
    description: "List the main outcomes the founder wants from the program.",
    inputKind: "list",
    valueType: "string_list",
    validation: { minItems: 1, required: false },
  },
  "dataPacket:program.milestones": {
    label: "Program milestones",
    description: "Share concrete milestones the founder wants to hit during the program.",
    inputKind: "list",
    valueType: "string_list",
    validation: { minItems: 1, required: false },
  },
  "dataPacket:startup.demoUrl": {
    label: "Demo or scheduling link",
    description: "Add the main demo, walkthrough, or scheduling link.",
    inputKind: "url",
    valueType: "url",
    validation: { format: "url", required: false },
  },
  "dataPacket:startup.industries": {
    label: "Industries",
    description: "Choose the sectors or buyer categories that best describe the startup.",
    inputKind: "list",
    valueType: "string_list",
    validation: { minItems: 1, required: false },
  },
  "dataPacket:startup.name": {
    label: "Startup name",
    description: "Name the company this module is about.",
    inputKind: "text",
    valueType: "short_text",
    validation: { required: true },
  },
  "dataPacket:startup.oneLiner": {
    label: "Startup one-liner",
    description: "Write the concise company description operators and investors should remember.",
    inputKind: "textarea",
    valueType: "long_text",
    validation: { required: false },
  },
  "dataPacket:startup.stage": {
    label: "Startup stage",
    description: "Mark the current company stage in a way the program can compare across founders.",
    inputKind: "text",
    valueType: "short_text",
    validation: { required: false },
  },
  "dataPacket:startup.website": {
    label: "Company website",
    description: "Provide the public site the module should link or embed.",
    inputKind: "url",
    valueType: "url",
    validation: { format: "url", required: false },
  },
  "dataPacket:traction.revenueStatus": {
    label: "Revenue status",
    description: "State whether the startup is pre-revenue, piloting, or earning revenue.",
    inputKind: "text",
    valueType: "short_text",
    validation: { required: false },
  },
  "ledger:latestActivity": {
    label: "Latest activity feed",
    description: "System-generated timeline of recent founder, AI, and operator changes.",
    inputKind: "textarea",
    valueType: "timeline",
    validation: { required: false },
  },
  "ledger:provenance": {
    label: "Field provenance",
    description: "Source and freshness information used to explain where values came from.",
    inputKind: "textarea",
    valueType: "object",
    validation: { required: false },
  },
};

function fallbackLabel(identifier: string) {
  return identifier
    .split(".")
    .at(-1)
    ?.replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    ?? identifier;
}

function fallbackMetadata(identifier: string): AcceleratorPortfolioFieldMetadata {
  return {
    label: fallbackLabel(identifier),
    description: `Shared module binding for ${identifier}.`,
    inputKind: "text",
    valueType: "object",
    validation: { required: false },
  };
}

export function getAcceleratorPortfolioFieldMetadata(source: string, identifier: string) {
  return FIELD_METADATA[`${source}:${identifier}`] ?? fallbackMetadata(identifier);
}
