export type PortalAssistantSourceSummary = {
  title: string;
  kind: "pdf" | "html" | "text" | "unsupported";
  href: string;
};

export type PortalAssistantSourceChunk = PortalAssistantSourceSummary & {
  contextId?: string | null;
  chunkId?: string | null;
  chunkIndex?: number | null;
  uploadedAt?: string | null;
  content: string;
  metadata: Record<string, string | number | null>;
};

export type PortalAssistantSourceContext = {
  summaryText: string;
  sourcesUsed: PortalAssistantSourceSummary[];
  chunks?: PortalAssistantSourceChunk[];
};

type PortalAssistantChunkMatch = {
  label: string;
  fileRef: string;
  sourceKind: PortalAssistantSourceSummary["kind"];
  content: string;
  documentClassification?: string | null;
  contentOrigin?: "upload" | "external" | null;
  uploadedAt?: string | null;
  actorType?: string | null;
};

function formatContentOrigin(value: PortalAssistantChunkMatch["contentOrigin"]) {
  if (value === "upload") {
    return "upload";
  }

  if (value === "external") {
    return "external_url";
  }

  return "unknown";
}

function formatUploadedAt(value: string | null | undefined) {
  const normalized = typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;

  if (!normalized) {
    return "unknown";
  }

  const parsed = Date.parse(normalized);
  return Number.isNaN(parsed)
    ? normalized
    : new Date(parsed).toISOString().slice(0, 10);
}

function buildChunkMetadataLine(match: PortalAssistantChunkMatch, includeClassification: boolean) {
  return [
    includeClassification
      ? `classification=${match.documentClassification ?? "unknown"}`
      : null,
    `source_kind=${match.sourceKind}`,
    `content_origin=${formatContentOrigin(match.contentOrigin ?? null)}`,
    `uploaded_at=${formatUploadedAt(match.uploadedAt)}`,
    `actor_type=${match.actorType ?? "unknown"}`,
  ].filter((part): part is string => Boolean(part)).join(" · ");
}

export function createEmptyPortalAssistantSourceContext(): PortalAssistantSourceContext {
  return {
    summaryText: "",
    sourcesUsed: [],
    chunks: [],
  };
}

export function buildPortalAssistantChunkSourceContext<T extends PortalAssistantChunkMatch>(args: {
  matches: ReadonlyArray<T>;
  sourceLabelPrefix?: string;
  contentLabel?: string | null;
  includeClassification?: boolean;
  maxLength?: number;
}) : PortalAssistantSourceContext {
  if (args.matches.length === 0) {
    return createEmptyPortalAssistantSourceContext();
  }

  const seenSources = new Set<string>();
  const sourcesUsed = args.matches.flatMap((match) => {
    const sourceKey = `${match.sourceKind}:${match.fileRef}`;
    if (seenSources.has(sourceKey)) {
      return [];
    }
    seenSources.add(sourceKey);
    return [{
      title: match.label,
      kind: match.sourceKind,
      href: match.fileRef,
    }] satisfies PortalAssistantSourceSummary[];
  });

  const sourceLabelPrefix = args.sourceLabelPrefix ?? "Source";
  const includeClassification = args.includeClassification ?? true;
  const summaryText = args.matches
    .map((match, index) => ([
      `${sourceLabelPrefix} ${index + 1}: ${match.label}`,
      `Kind: ${match.sourceKind}`,
      `Context: [${buildChunkMetadataLine(match, includeClassification)}]`,
      args.contentLabel
        ? `${args.contentLabel}: ${match.content}`
        : match.content,
    ].filter((line): line is string => Boolean(line)).join("\n")))
    .join("\n\n---\n\n")
    .slice(0, args.maxLength ?? 16000);

  return {
    summaryText,
    sourcesUsed,
    chunks: args.matches.map((match) => ({
      title: match.label,
      kind: match.sourceKind,
      href: match.fileRef,
      contextId: "contextId" in match && typeof match.contextId === "string" ? match.contextId : null,
      chunkId: "chunkId" in match && typeof match.chunkId === "string" ? match.chunkId : null,
      chunkIndex: "chunkIndex" in match && typeof match.chunkIndex === "number" ? match.chunkIndex : null,
      uploadedAt: match.uploadedAt ?? null,
      content: match.content,
      metadata: {
        classification: match.documentClassification ?? null,
        sourceKind: match.sourceKind,
        contentOrigin: formatContentOrigin(match.contentOrigin ?? null),
        actorType: match.actorType ?? null,
      },
    })),
  };
}
