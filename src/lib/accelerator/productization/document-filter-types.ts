export type AcceleratorDocumentFilterCapabilityId =
  | "all"
  | "decks"
  | "pdfs"
  | "docs"
  | "links";

export type AcceleratorDocumentsFilterCapabilityPresetKey =
  | "founder_portfolio_default_v1"
  | "immigration_workspace_default_v1";

export type AcceleratorDocumentFilterDefinition = {
  id: string;
  label: string;
  description?: string | null;
  indexTerms?: readonly string[];
  matchAll?: boolean;
  matchAnyOfCapabilityIds?: readonly AcceleratorDocumentFilterCapabilityId[];
  previewKinds?: readonly string[];
  documentClassifications?: readonly string[];
  portalGroups?: readonly string[];
  contentOrigins?: readonly string[];
  extensions?: readonly string[];
  kinds?: readonly string[];
};

export type AcceleratorDocumentsFilterSystem = {
  filters: readonly AcceleratorDocumentFilterDefinition[];
};

type AcceleratorDocumentFilterCapabilityPreset = {
  key: AcceleratorDocumentsFilterCapabilityPresetKey;
  enabledFilterIds: readonly AcceleratorDocumentFilterCapabilityId[];
};

const ALL_FILTER_IDS = [
  "all",
  "decks",
  "pdfs",
  "docs",
  "links",
] as const satisfies readonly AcceleratorDocumentFilterCapabilityId[];

export const DOCUMENT_FILTER_CAPABILITY_PRESETS = {
  founder_portfolio_default_v1: {
    key: "founder_portfolio_default_v1",
    enabledFilterIds: ["all", "decks", "pdfs", "docs", "links"],
  },
  immigration_workspace_default_v1: {
    key: "immigration_workspace_default_v1",
    enabledFilterIds: ["all", "pdfs", "docs"],
  },
} as const satisfies Record<
  AcceleratorDocumentsFilterCapabilityPresetKey,
  AcceleratorDocumentFilterCapabilityPreset
>;

const DEFAULT_FILTER_DEFINITIONS = {
  all: {
    id: "all",
    label: "All",
    description: "Every visible document in the workspace.",
    indexTerms: ["all files", "every document", "everything"],
    matchAll: true,
  },
  decks: {
    id: "decks",
    label: "Decks",
    description: "Pitch decks and presentation-style files.",
    indexTerms: ["pitch deck", "slides", "presentation"],
    matchAnyOfCapabilityIds: ["decks"],
    previewKinds: ["deck"],
    kinds: ["deck"],
  },
  pdfs: {
    id: "pdfs",
    label: "PDFs",
    description: "PDF files, including exported decks.",
    indexTerms: ["pdf", "portable document format"],
    matchAnyOfCapabilityIds: ["pdfs"],
    previewKinds: ["pdf", "deck"],
    extensions: ["pdf"],
  },
  docs: {
    id: "docs",
    label: "Docs",
    description: "Document and spreadsheet-style files.",
    indexTerms: ["doc", "docx", "word", "spreadsheet", "sheet", "text"],
    matchAnyOfCapabilityIds: ["docs"],
    previewKinds: ["doc"],
    extensions: ["doc", "docx", "txt", "xls", "xlsx", "csv", "tsv"],
    kinds: ["document"],
  },
  links: {
    id: "links",
    label: "Links",
    description: "External links and shared resources.",
    indexTerms: ["external link", "shared url", "resource"],
    matchAnyOfCapabilityIds: ["links"],
    previewKinds: ["link"],
    kinds: ["link"],
  },
} as const satisfies Record<AcceleratorDocumentFilterCapabilityId, AcceleratorDocumentFilterDefinition>;

function cloneFilterDefinition(definition: AcceleratorDocumentFilterDefinition): AcceleratorDocumentFilterDefinition {
  return {
    ...definition,
    indexTerms: definition.indexTerms ? Array.from(definition.indexTerms) : undefined,
    matchAnyOfCapabilityIds: definition.matchAnyOfCapabilityIds ? Array.from(definition.matchAnyOfCapabilityIds) : undefined,
    previewKinds: definition.previewKinds ? Array.from(definition.previewKinds) : undefined,
    documentClassifications: definition.documentClassifications ? Array.from(definition.documentClassifications) : undefined,
    portalGroups: definition.portalGroups ? Array.from(definition.portalGroups) : undefined,
    contentOrigins: definition.contentOrigins ? Array.from(definition.contentOrigins) : undefined,
    extensions: definition.extensions ? Array.from(definition.extensions) : undefined,
    kinds: definition.kinds ? Array.from(definition.kinds) : undefined,
  };
}

export function isAcceleratorDocumentFilterCapabilityId(value: string): value is AcceleratorDocumentFilterCapabilityId {
  return (ALL_FILTER_IDS as readonly string[]).includes(value);
}

export function humanizeFilterId(id: string) {
  return id
    .split(/[-_]+/g)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function getAcceleratorDocumentFilterCapabilityPreset(
  key: AcceleratorDocumentsFilterCapabilityPresetKey | null | undefined,
) {
  if (!key) {
    return null;
  }

  return DOCUMENT_FILTER_CAPABILITY_PRESETS[key] ?? null;
}

export function getDefaultAcceleratorDocumentFilterDefinition(
  id: string | null | undefined,
): AcceleratorDocumentFilterDefinition | null {
  if (!id || !isAcceleratorDocumentFilterCapabilityId(id)) {
    return null;
  }

  const definition = DEFAULT_FILTER_DEFINITIONS[id];
  return definition ? cloneFilterDefinition(definition) : null;
}
