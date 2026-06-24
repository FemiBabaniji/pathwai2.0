export type BlockDocumentNodeType = "heading" | "subheading" | "paragraph" | "quote" | "bullet" | "callout" | "image";

export type BlockDocumentNode = {
  id: string;
  type: BlockDocumentNodeType;
  text: string;
  children?: BlockDocumentNode[];
};

export type BlockDocument = {
  type: "doc";
  nodes: BlockDocumentNode[];
};

export type BlockAsset = {
  id: string;
  assetType: "image" | "document" | "file" | "link";
  label: string;
  url?: string | null;
  storagePath?: string | null;
  mimeType?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
  metadata?: Record<string, unknown> | null;
};

export type BlockSourceMode = "manual" | "ingestion" | "mixed";

export function createDefaultBlockDocument(text = ""): BlockDocument {
  const trimmed = text.trim();
  return {
    type: "doc",
    nodes: [
      {
        id: crypto.randomUUID(),
        type: "paragraph",
        text: trimmed,
        children: [],
      },
    ],
  };
}

function normalizeNode(value: unknown): BlockDocumentNode | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<BlockDocumentNode>;
  if (typeof candidate.text !== "string") return null;
  const type = candidate.type === "heading"
    || candidate.type === "subheading"
    || candidate.type === "quote"
    || candidate.type === "bullet"
    || candidate.type === "callout"
    || candidate.type === "image"
    ? candidate.type
    : "paragraph";

  return {
    id: typeof candidate.id === "string" ? candidate.id : crypto.randomUUID(),
    type,
    text: candidate.text,
    children: Array.isArray(candidate.children)
      ? candidate.children.map(normalizeNode).filter((node): node is BlockDocumentNode => Boolean(node))
      : [],
  };
}

export function normalizeBlockDocument(value: unknown, fallbackText = ""): BlockDocument {
  if (
    value &&
    typeof value === "object" &&
    (value as { type?: string }).type === "doc" &&
    Array.isArray((value as { nodes?: unknown[] }).nodes)
  ) {
    const nodes = (value as { nodes: unknown[] }).nodes
      .map((node) => normalizeNode(node))
      .filter((node): node is BlockDocumentNode => Boolean(node));

    if (nodes.length > 0) {
      return { type: "doc", nodes };
    }
  }

  return createDefaultBlockDocument(fallbackText);
}

function flattenNodes(nodes: BlockDocumentNode[]): BlockDocumentNode[] {
  return nodes.flatMap((node) => [node, ...flattenNodes(node.children ?? [])]);
}

export function blockDocumentToText(document: BlockDocument | null | undefined): string {
  if (!document?.nodes?.length) return "";
  return flattenNodes(document.nodes)
    .map((node) => node.text.trim())
    .filter(Boolean)
    .join("\n\n")
    .trim();
}

export function deriveBlockPreviewText(title: string | null | undefined, content: string | null | undefined): string {
  const body = (content || "").replace(/\s+/g, " ").trim();
  const prefix = (title || "").trim();
  const merged = prefix && body ? `${prefix}. ${body}` : prefix || body;
  return merged.slice(0, 180);
}

export function normalizeBlockAssets(value: unknown): BlockAsset[] {
  if (!Array.isArray(value)) return [];

  const assets: BlockAsset[] = [];

  value.forEach((asset) => {
    if (!asset || typeof asset !== "object") return;
    const candidate = asset as Partial<BlockAsset>;
    if (typeof candidate.label !== "string" || typeof candidate.assetType !== "string") return;
    if (!["image", "document", "file", "link"].includes(candidate.assetType)) return;

    assets.push({
      id: typeof candidate.id === "string" ? candidate.id : crypto.randomUUID(),
      assetType: candidate.assetType as BlockAsset["assetType"],
      label: candidate.label,
      url: typeof candidate.url === "string" ? candidate.url : null,
      storagePath: typeof candidate.storagePath === "string" ? candidate.storagePath : null,
      mimeType: typeof candidate.mimeType === "string" ? candidate.mimeType : null,
      fileName: typeof candidate.fileName === "string" ? candidate.fileName : null,
      fileSize: typeof candidate.fileSize === "number" ? candidate.fileSize : null,
      metadata: candidate.metadata && typeof candidate.metadata === "object"
        ? candidate.metadata as Record<string, unknown>
        : null,
    });
  });

  return assets;
}
