import type { ComputedRenderBlock, MaskAnnotation, RenderConfig } from "@/types/render";

const CURRENCY_PATTERN = /\$[\d,]+(?:\.\d{2})?|\d+(?:,\d{3})+(?:\.\d{2})?\s*(?:USD|EUR|GBP|dollars?)/gi;
const PERCENTAGE_PATTERN = /\d+(?:\.\d+)?%/g;
const LARGE_NUMBER_PATTERN = /\b\d{1,3}(?:,\d{3})+\b/g;

export type BlockData = {
  id: string;
  block_type: string;
  content?: string;
  caption?: string;
  metadata?: Record<string, unknown>;
  featured?: boolean;
  mask_annotations?: MaskAnnotation[];
};

function applyMaskAnnotation(text: string, annotation: MaskAnnotation): string {
  if (annotation.start < 0 || annotation.end > text.length) {
    return text;
  }
  return text.slice(0, annotation.start) + annotation.placeholder + text.slice(annotation.end);
}

function applyMaskAnnotations(text: string, annotations: MaskAnnotation[]): { text: string; applied: string[] } {
  const sorted = [...annotations].sort((left, right) => right.start - left.start);
  let result = text;
  const applied: string[] = [];

  for (const annotation of sorted) {
    result = applyMaskAnnotation(result, annotation);
    applied.push(annotation.placeholder);
  }

  return { text: result, applied };
}

function applyPatternMasks(text: string, figureMode: "pattern" | "redact" | "none"): { text: string; applied: string[] } {
  if (figureMode === "none") {
    return { text, applied: [] };
  }

  const applied: string[] = [];
  let result = text;

  if (figureMode === "pattern") {
    result = result.replace(CURRENCY_PATTERN, () => {
      applied.push("currency");
      return "$XX,XXX";
    });
    result = result.replace(PERCENTAGE_PATTERN, () => {
      applied.push("percentage");
      return "XX%";
    });
  } else if (figureMode === "redact") {
    result = result.replace(CURRENCY_PATTERN, () => {
      applied.push("currency");
      return "[REDACTED]";
    });
    result = result.replace(PERCENTAGE_PATTERN, () => {
      applied.push("percentage");
      return "[REDACTED]";
    });
    result = result.replace(LARGE_NUMBER_PATTERN, () => {
      applied.push("number");
      return "[REDACTED]";
    });
  }

  return { text: result, applied };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function applyGlobalMasks(
  text: string,
  masks: RenderConfig["masks"],
  engagementData?: { clientName?: string; participantNames?: string[] },
): { text: string; applied: string[] } {
  const applied: string[] = [];
  let result = text;

  if (masks?.clientName && engagementData?.clientName) {
    const regex = new RegExp(escapeRegex(engagementData.clientName), "gi");
    if (regex.test(result)) {
      result = result.replace(regex, masks.clientName);
      applied.push("clientName");
    }
  }

  if (masks?.participantNames && engagementData?.participantNames) {
    engagementData.participantNames.forEach((name, index) => {
      const placeholder = masks.participantNames?.[index] || masks.participantNames?.[0] || "[Participant]";
      const regex = new RegExp(escapeRegex(name), "gi");
      if (regex.test(result)) {
        result = result.replace(regex, placeholder);
        applied.push("participantName");
      }
    });
  }

  return { text: result, applied };
}

export function computeBlock(
  block: BlockData,
  config: RenderConfig,
  engagementData?: { clientName?: string; participantNames?: string[] },
  isOwner: boolean = false,
): ComputedRenderBlock {
  let content = block.content || "";
  const allApplied: string[] = [];

  if (config.masks?.applyManualMasks && block.mask_annotations?.length) {
    const result = applyMaskAnnotations(content, block.mask_annotations);
    content = result.text;
    allApplied.push(...result.applied);
  }

  if (config.masks) {
    const result = applyGlobalMasks(content, config.masks, engagementData);
    content = result.text;
    allApplied.push(...result.applied);
  }

  if (config.masks?.figures && config.masks.figures !== "none") {
    const result = applyPatternMasks(content, config.masks.figures);
    content = result.text;
    allApplied.push(...result.applied);
  }

  return {
    id: block.id,
    blockType: block.block_type,
    content,
    rawContent: isOwner ? block.content : undefined,
    caption: block.caption,
    metadata: block.metadata,
    featured: block.featured || false,
    masksApplied: [...new Set(allApplied)],
  };
}
