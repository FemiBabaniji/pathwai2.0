// eslint-disable-next-line no-restricted-imports -- Document generation uses Anthropic Files and Code Execution APIs directly.
import Anthropic from "@anthropic-ai/sdk";
import type { DocumentBinary, DocumentBundle, DocumentEngine } from "../types";
import { digestBinary } from "../binary";
import { buildBundleZip } from "./bundle-zip";

const CLAUDE_CODE_EXECUTION_BETA = "code-execution-2025-08-25";
const CLAUDE_FILES_BETA = "files-api-2025-04-14";
const CLAUDE_MESSAGE_BETAS = [CLAUDE_CODE_EXECUTION_BETA, CLAUDE_FILES_BETA] as const;
const CLAUDE_MODEL = process.env.ANTHROPIC_DOCUMENT_GENERATION_MODEL
  || process.env.ANTHROPIC_DEFAULT_MODEL
  || "claude-sonnet-4-20250514";

let anthropicClient: Anthropic | null = null;

export function hasClaudeDocumentEngineConfig() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export function createClaudeDocumentEngine(): DocumentEngine {
  return {
    brief: {
      provider: "claude",
      label: "Claude",
    },
    async bundle(bundle, context) {
      const client = getAnthropicClient();
      const archiveName = `${context.templateId}.zip`;
      const archiveBytes = await buildBundleZip({
        bundle,
        rootFolder: "bundle",
      });
      const archiveBlobPart = archiveBytes.buffer.slice(
        archiveBytes.byteOffset,
        archiveBytes.byteOffset + archiveBytes.byteLength,
      ) as ArrayBuffer;
      const uploadedFile = await client.beta.files.upload({
        betas: [CLAUDE_FILES_BETA],
        file: new File([archiveBlobPart], archiveName, {
          type: "application/zip",
        }),
      });

      try {
        const message = await client.beta.messages.create({
          betas: [...CLAUDE_MESSAGE_BETAS],
          model: CLAUDE_MODEL,
          max_tokens: 8_192,
          tools: [{
            type: "code_execution_20250825",
            name: "code_execution",
          }],
          messages: [{
            role: "user",
            content: buildClaudeBundlePrompt({
              archiveName,
              fileId: uploadedFile.id,
              templateId: context.templateId,
            }),
          }],
        });
        const pdfFileId = await resolveClaudePdfFileId(client, message.content ?? []);
        const response = await client.beta.files.download(pdfFileId, {
          betas: [CLAUDE_FILES_BETA],
        });
        const buffer = new Uint8Array(await response.arrayBuffer());
        return digestBinary(buffer);
      } finally {
        await client.beta.files.delete(uploadedFile.id, {
          betas: [CLAUDE_FILES_BETA],
        }).catch(() => undefined);
      }
    },
  };
}

function getAnthropicClient() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("Anthropic API key is not configured.");
  }

  if (!anthropicClient) {
    anthropicClient = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }

  return anthropicClient;
}

function buildClaudeBundlePrompt(args: {
  archiveName: string;
  fileId: string;
  templateId: string;
}) {
  return [
    {
      type: "text" as const,
      text: [
        `Generate a single PDF for template ${args.templateId}.`,
        `The attached container upload references file ${args.fileId} and is named ${args.archiveName}.`,
        "You must use the code_execution tool in this request.",
        "Unpack the archive, read bundle/prompt.md first, and follow it exactly.",
        "For this bundle, run the renderer command from prompt.md: python bundle/generate_flyer.py.",
        "Use the JSON files in the bundle as the only source material for founder content.",
        "The renderer writes export.pdf. Return export.pdf as the only downloadable artifact.",
        "Do not answer with text only. If export.pdf is not attached as a generated file, the export fails.",
        "Do not rank founders against each other and do not create extra summary pages unless prompt.md explicitly asks for one.",
      ].join(" "),
    },
    {
      type: "container_upload" as const,
      file_id: args.fileId,
    },
  ];
}

async function resolveClaudePdfFileId(
  client: Anthropic,
  blocks: unknown[],
): Promise<string> {
  const fileIds = Array.from(new Set(collectClaudeFileIds(blocks)));
  if (fileIds.length === 0) {
    throw new Error(`Claude did not return any generated files. Response summary: ${summarizeClaudeBlocks(blocks)}`);
  }

  for (const fileId of fileIds) {
    const metadata = await client.beta.files.retrieveMetadata(fileId, {
      betas: [CLAUDE_FILES_BETA],
    }).catch(() => null);
    if (!metadata?.downloadable) continue;
    if (metadata.mime_type === "application/pdf") return fileId;
    if (metadata.filename.toLowerCase().endsWith(".pdf")) return fileId;
  }

  throw new Error(`Claude did not return a PDF artifact. Generated file ids: ${fileIds.join(", ")}`);
}

function collectClaudeFileIds(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((entry) => collectClaudeFileIds(entry));
  }

  if (!value || typeof value !== "object") {
    return [];
  }

  const record = value as Record<string, unknown>;
  const fileId = typeof record.file_id === "string" ? [record.file_id] : [];
  return [
    ...fileId,
    ...Object.values(record).flatMap((entry) => collectClaudeFileIds(entry)),
  ];
}

function summarizeClaudeBlocks(blocks: unknown[]) {
  const summary = blocks.map((block) => {
    if (!block || typeof block !== "object") return typeof block;
    const record = block as Record<string, unknown>;
    const type = typeof record.type === "string" ? record.type : "unknown";
    const text = typeof record.text === "string"
      ? `: ${record.text.slice(0, 180)}`
      : "";
    return `${type}${text}`;
  });
  return summary.length > 0 ? summary.join(" | ") : "empty response";
}

export type ClaudeDocumentEngine = ReturnType<typeof createClaudeDocumentEngine>;
export type ClaudeDocumentBundle = DocumentBundle;
export type ClaudeDocumentBinary = DocumentBinary;
