import { readPortalDocumentContextChunkingConfig } from "./config";
import type {
  PortalDocumentContextChunk,
  PortalDocumentContextChunkingConfig,
} from "./types";

export function normalizeExtractedText(value: string) {
  return value
    .replace(/\r/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function trimWords(words: string[]) {
  return words.join(" ").replace(/\s+/g, " ").trim();
}

export function chunkPortalDocumentText(
  text: string,
  config: PortalDocumentContextChunkingConfig = readPortalDocumentContextChunkingConfig(),
): PortalDocumentContextChunk[] {
  const words = normalizeExtractedText(text).split(/\s+/g).filter(Boolean);
  if (words.length === 0) {
    return [];
  }

  const targetWords = Math.max(1, config.targetWords);
  const overlapWords = Math.max(0, Math.min(config.overlapWords, targetWords - 1));
  const stepWords = Math.max(1, targetWords - overlapWords);
  const chunks: PortalDocumentContextChunk[] = [];
  let cursor = 0;

  while (cursor < words.length) {
    const nextWords = words.slice(cursor, cursor + targetWords);
    const content = trimWords(nextWords);
    if (content.length > 0) {
      chunks.push({
        index: chunks.length,
        content,
        tokenCount: nextWords.length,
      });
    }

    if (cursor + targetWords >= words.length) {
      break;
    }

    cursor += stepWords;
  }

  return chunks;
}

